//! Unwrap pSOL back into SOL.
//!
//! Burns pSOL from the user's **public** Token-2022 balance and returns the
//! same amount of SOL by debiting the `PrivacyVaultState` PDA (program-owned,
//! so we manipulate lamports directly — `system_program::transfer` only works
//! for system-owned source accounts).
//!
//! No protocol fee is charged on withdrawal — fees are charged on deposit only.
//!
//! Caveat: if the user's pSOL is in the confidential balance, they must first
//! un-shield it back to the public balance using Token-2022's `withdraw`
//! instruction (with the appropriate ZK proof). That proof generation lives
//! in the user's wallet, not in this program.

use anchor_lang::prelude::*;
use anchor_spl::token_interface::{self, Burn};

use crate::contexts::Withdraw;
use crate::errors::ErrorCode;
use crate::security::security;

pub fn handler(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
    // ---- input validation -----------------------------------------------------
    security::verify_amount(amount)?;
    require!(
        !ctx.accounts.privacy_vault.emergency_mode,
        ErrorCode::EmergencyModeActive
    );
    require!(
        ctx.accounts.privacy_vault.sol_vault_balance >= amount,
        ErrorCode::InsufficientBalance
    );

    // ---- (1) burn pSOL from the user's public balance ------------------------
    token_interface::burn(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Burn {
                mint: ctx.accounts.mint.to_account_info(),
                from: ctx.accounts.user_token_account.to_account_info(),
                authority: ctx.accounts.user.to_account_info(),
            },
        ),
        amount,
    )?;

    // ---- (2) return SOL: privacy_vault → user (direct lamport edit) ----------
    // The vault PDA is program-owned, so we adjust lamport balances directly
    // (system_program::transfer rejects program-owned sources). Both accounts
    // are declared `mut` in the Accounts struct.
    {
        let vault_info = ctx.accounts.privacy_vault.to_account_info();
        let user_info = ctx.accounts.user.to_account_info();
        let mut vault_lamports = vault_info.try_borrow_mut_lamports()?;
        let mut user_lamports = user_info.try_borrow_mut_lamports()?;
        **vault_lamports = vault_lamports
            .checked_sub(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        **user_lamports = user_lamports
            .checked_add(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
    }

    // ---- (3) update vault state ----------------------------------------------
    let privacy_vault = &mut ctx.accounts.privacy_vault;
    privacy_vault.sol_vault_balance = privacy_vault
        .sol_vault_balance
        .checked_sub(amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    privacy_vault.last_integrity_check = Clock::get()?.unix_timestamp;

    msg!(
        "withdraw: burned {} pSOL from {}, returned {} lamports to {}",
        amount,
        ctx.accounts.user_token_account.key(),
        amount,
        ctx.accounts.user.key(),
    );
    Ok(())
}
