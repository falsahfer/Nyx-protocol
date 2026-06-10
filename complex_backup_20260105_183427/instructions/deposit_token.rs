use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::{apply_pending_balance, deposit},
    },
    BaseStateWithExtensions,
};
use crate::{accounts::DepositToken, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<DepositToken>,
    token_symbol: String,
    amount: u64,
) -> Result<()> {
    // Validate amount
    security::verify_amount(amount)?;
    
    // Verify program IDs
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;
    security::verify_program_id(
        &ctx.accounts.system_program.key(),
        &system_program::ID,
    )?;
    
    // Check compute budget
    security::check_compute_budget("deposit_token", 0)?;
    
    // Calculate deposit fee
    let deposit_fee = ctx.accounts.token_vault.calculate_deposit_fee(amount)?;
    
    // Calculate deposit amount after fee
    let deposit_amount = amount
        .checked_sub(deposit_fee)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    // Transfer underlying tokens from user to vault (deposit amount only)
    let transfer_to_vault_ix = token_2022::Transfer {
        from: ctx.accounts.user_underlying_account.to_account_info(),
        to: ctx.accounts.vault_underlying_account.to_account_info(),
        authority: ctx.accounts.user.to_account_info(),
    };
    
    let cpi_ctx = CpiContext::new(
        ctx.accounts.token_program.to_account_info(),
        transfer_to_vault_ix,
    );
    
    token_2022::transfer(cpi_ctx, deposit_amount)?;
    
    // Transfer deposit fee to fee recipient
    let transfer_fee_ix = token_2022::Transfer {
        from: ctx.accounts.user_underlying_account.to_account_info(),
        to: ctx.accounts.fee_recipient.to_account_info(),
        authority: ctx.accounts.user.to_account_info(),
    };
    
    let fee_cpi_ctx = CpiContext::new(
        ctx.accounts.token_program.to_account_info(),
        transfer_fee_ix,
    );
    
    token_2022::transfer(fee_cpi_ctx, deposit_fee)?;
    
    // Update vault balance
    ctx.accounts.token_vault.underlying_balance = ctx.accounts.token_vault.underlying_balance
        .checked_add(deposit_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Update privacy token supply
    ctx.accounts.token_vault.privacy_token_supply = ctx.accounts.token_vault.privacy_token_supply
        .checked_add(deposit_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Mint encrypted privacy tokens to user's token account
    // First, we need to deposit to the confidential extension
    let deposit_ix = deposit(
        &ctx.accounts.token_program.key(),
        &ctx.accounts.user_privacy_account.key(),
        &ctx.accounts.user.key(),
        deposit_amount,
        deposit_amount, // Use the same amount for the real and expected amounts
    ).map_err(|_| ErrorCode::MintFailed)?;
    
    // Execute the deposit instruction
    solana_program::program::invoke(
        &deposit_ix,
        &[
            ctx.accounts.token_program.to_account_info(),
            ctx.accounts.user_privacy_account.to_account_info(),
            ctx.accounts.user.to_account_info(),
        ],
    ).map_err(|_| ErrorCode::MintFailed)?;
    
    // Apply the pending balance
    let apply_pending_balance_ix = apply_pending_balance(
        &ctx.accounts.token_program.key(),
        &ctx.accounts.user_privacy_account.key(),
        &ctx.accounts.user.key(),
        None, // No proof needed for deposits
    ).map_err(|_| ErrorCode::ApplyPendingBalanceFailed)?;
    
    // Execute the apply pending balance instruction
    solana_program::program::invoke(
        &apply_pending_balance_ix,
        &[
            ctx.accounts.token_program.to_account_info(),
            ctx.accounts.user_privacy_account.to_account_info(),
            ctx.accounts.user.to_account_info(),
        ],
    ).map_err(|_| ErrorCode::ApplyPendingBalanceFailed)?;
    
    // Get token symbol for logging
    let symbol_str = token_symbol.as_str();
    
    msg!("Deposited {} {} (deposit fee: {} {} sent directly to recipient) for encrypted p{}", 
        deposit_amount as f64 / 10_f64.powi(ctx.accounts.token_vault.decimals as i32),
        symbol_str,
        deposit_fee as f64 / 10_f64.powi(ctx.accounts.token_vault.decimals as i32),
        symbol_str,
        symbol_str
    );
    
    Ok(())
}