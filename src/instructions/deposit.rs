//! Wrap SOL into pSOL.
//!
//! Net-of-fee SOL goes to the `PrivacyVaultState` PDA (which holds both state
//! and lamports). The protocol fee goes directly to
//! `privacy_vault.protocol_fee_recipient` (system-owned, typically a multisig
//! vault). pSOL is minted to the user's token account using the
//! `PrivacyVaultState` PDA as the mint authority.
//!
//! Note: this handler mints pSOL to the user's **public** Token-2022 balance.
//! To shield it (move to the confidential balance), the user's wallet then
//! calls Token-2022's `deposit` + `apply_pending_balance` against their own
//! account. The CT extension on the mint is already enabled by `initialize`,
//! so this is a one-time per-wallet setup, not a per-deposit step.

use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token_interface::{self, MintTo};

use crate::contexts::Deposit;
use crate::errors::ErrorCode;
use crate::security::security;

pub fn handler(ctx: Context<Deposit>, amount: u64) -> Result<()> {
    // ---- input validation -----------------------------------------------------
    // verify_amount enforces MIN_TRANSACTION_AMOUNT (0.001 SOL) and MAX (1000 SOL)
    security::verify_amount(amount)?;
    require!(
        !ctx.accounts.privacy_vault.emergency_mode,
        ErrorCode::EmergencyModeActive
    );

    // ---- fee math (0.5% by default; configurable via update_fees) ------------
    let fee_bps = ctx.accounts.privacy_vault.deposit_fee_basis_points as u128;
    let amount_u128 = amount as u128;
    let fee = u64::try_from(
        amount_u128
            .checked_mul(fee_bps)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(10_000)
            .ok_or(ErrorCode::ArithmeticOverflow)?,
    )
    .map_err(|_| ErrorCode::ArithmeticOverflow)?;

    let deposit_amount = amount
        .checked_sub(fee)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    require!(deposit_amount > 0, ErrorCode::InvalidAmount);

    // ---- (1) transfer net SOL: user → privacy_vault PDA ----------------------
    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.user.to_account_info(),
                to: ctx.accounts.privacy_vault.to_account_info(),
            },
        ),
        deposit_amount,
    )?;

    // ---- (2) transfer fee SOL: user → protocol_fee_recipient -----------------
    if fee > 0 {
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.user.to_account_info(),
                    to: ctx.accounts.fee_recipient.to_account_info(),
                },
            ),
            fee,
        )?;
    }

    // ---- (3) mint pSOL to the user (signed by the privacy_vault PDA) ---------
    let vault_bump = ctx.bumps.privacy_vault;
    let vault_signer_seeds: &[&[u8]] =
        &[b"privacy_vault", core::slice::from_ref(&vault_bump)];

    token_interface::mint_to(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            MintTo {
                mint: ctx.accounts.mint.to_account_info(),
                to: ctx.accounts.user_token_account.to_account_info(),
                authority: ctx.accounts.privacy_vault.to_account_info(),
            },
            &[vault_signer_seeds],
        ),
        deposit_amount,
    )?;

    // ---- (4) update vault state ----------------------------------------------
    let privacy_vault = &mut ctx.accounts.privacy_vault;
    privacy_vault.sol_vault_balance = privacy_vault
        .sol_vault_balance
        .checked_add(deposit_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    privacy_vault.last_integrity_check = Clock::get()?.unix_timestamp;

    msg!(
        "deposit: {} lamports in (net {} → vault, fee {} → {}), pSOL minted to {}",
        amount,
        deposit_amount,
        fee,
        privacy_vault.protocol_fee_recipient,
        ctx.accounts.user_token_account.key(),
    );
    Ok(())
}
