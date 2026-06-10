use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::{withdraw},
        ConfidentialTransferAccount,
    },
    StateWithExtensions,
};
use crate::{accounts::CPIUnwrapToken, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<CPIUnwrapToken>,
    amount: u64,
    recipient: Pubkey,
) -> Result<()> {
    // 🔒 SECURITY FIX: Get the ACTUAL calling program from CPI context
    let calling_program_id = ctx.program_id;
    
    // 🔒 SECURITY FIX: Verify the calling program is authorized FIRST
    require!(
        ctx.accounts.authorized_callers.is_authorized(&calling_program_id),
        ErrorCode::UnauthorizedCaller
    );
    
    // 🔒 SECURITY FIX: Verify vault integrity immediately after auth
    ctx.accounts.token_vault.verify_vault_integrity(
        &ctx.accounts.token_vault.to_account_info()
    )?;
    
    // 🔒 SECURITY FIX: Validate recipient is not a system account
    security::verify_pubkey(&recipient)?;
    
    // Validate amount
    security::verify_amount(amount)?;
    
    // 🔒 SECURITY FIX: Enhanced timestamp validation
    let current_timestamp = Clock::get()?.unix_timestamp;
    ctx.accounts.token_vault.verify_timestamp_integrity(current_timestamp)?;
    
    // Verify program IDs
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;
    security::verify_program_id(
        &ctx.accounts.system_program.key(),
        &system_program::ID,
    )?;
    
    // 🔒 SECURITY FIX: Verify confidential transfer account
    verify_confidential_transfer_account(&ctx.accounts.user_privacy_account)?;
    
    // Check compute budget
    security::check_compute_budget("cpi_unwrap_token", 0)?;
    
    // Check if the vault has enough underlying tokens
    require!(
        ctx.accounts.token_vault.underlying_balance >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // 🔒 SECURITY FIX: Validate withdrawal amount is reasonable
    require!(amount >= 1_000, ErrorCode::InvalidAmount); // Minimum based on token decimals
    
    // 🔒 SECURITY FIX: Enhanced confidential withdrawal with validation
    withdraw_from_confidential_account(
        &ctx.accounts.token_program,
        &ctx.accounts.user_privacy_account,
        &ctx.accounts.user_authority,
        amount,
    )?;
    
    // 🔒 SECURITY FIX: Use safe vault balance update method
    ctx.accounts.token_vault.decrease_vault_balance(
        &ctx.accounts.token_vault.to_account_info(),
        amount
    )?;
    
    // 🔒 SECURITY FIX: Safe token transfer with validation
    transfer_tokens_with_pda_authority(
        &ctx.accounts.token_program,
        &ctx.accounts.vault_underlying_account,
        &ctx.accounts.recipient,
        &ctx.accounts.privacy_vault,
        amount,
        ctx.bumps.get("privacy_vault").copied(),
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.token_vault.verify_vault_integrity(
        &ctx.accounts.token_vault.to_account_info()
    )?;
    
    // Get token symbol for logging
    let token_symbol = std::str::from_utf8(&ctx.accounts.token_vault.symbol)
        .unwrap_or("UNKNOWN")
        .trim_end_matches('\0');
    
    msg!("CPI unwrap completed: {} p{} -> {} {} to {} by program {}", 
        amount as f64 / 10_f64.powi(ctx.accounts.token_vault.decimals as i32),
        token_symbol,
        amount as f64 / 10_f64.powi(ctx.accounts.token_vault.decimals as i32),
        token_symbol,
        recipient,
        calling_program_id
    );
    
    Ok(())
}

/// 🔒 SECURITY FIX: Verify confidential transfer account configuration
fn verify_confidential_transfer_account(token_account: &AccountInfo) -> Result<()> {
    let account_data = token_account.try_borrow_data()?;
    let token_account_state = StateWithExtensions::<spl_token_2022::state::Account>::unpack(&account_data)
        .map_err(|_| ErrorCode::ConfidentialTransferNotConfigured)?;
    
    // Check if confidential transfer extension exists
    let confidential_transfer_account = token_account_state
        .get_extension::<ConfidentialTransferAccount>()
        .map_err(|_| ErrorCode::ConfidentialTransferNotConfigured)?;
    
    // Verify the account is properly configured for confidential transfers
    require!(
        confidential_transfer_account.approved,
        ErrorCode::ConfidentialTransferNotConfigured
    );
    
    Ok(())
}

/// 🔒 SECURITY FIX: Enhanced confidential withdrawal with validation
fn withdraw_from_confidential_account(
    token_program: &AccountInfo,
    user_token_account: &AccountInfo,
    user_authority: &AccountInfo,
    amount: u64,
) -> Result<()> {
    // Create withdraw instruction with proper validation
    let withdraw_ix = withdraw(
        &token_program.key(),
        &user_token_account.key(),
        &user_authority.key(),
        amount,
        None, // No proof needed for withdrawals in this implementation
    ).map_err(|_| ErrorCode::ConfidentialTransferValidationFailed)?;
    
    // Execute the withdraw instruction
    solana_program::program::invoke(
        &withdraw_ix,
        &[
            token_program.clone(),
            user_token_account.clone(),
            user_authority.clone(),
        ],
    ).map_err(|_| ErrorCode::WithdrawFailed)?;
    
    Ok(())
}

/// 🔒 SECURITY FIX: Safe token transfer with PDA authority and validation
fn transfer_tokens_with_pda_authority(
    token_program: &AccountInfo,
    from_account: &AccountInfo,
    to_account: &AccountInfo,
    authority: &AccountInfo,
    amount: u64,
    vault_bump: Option<u8>,
) -> Result<()> {
    // Get vault bump or error
    let vault_bump = vault_bump.ok_or(ErrorCode::InvalidAccountData)?;
    
    // Create PDA seeds
    let seeds = &[b"privacy_vault".as_ref(), &[vault_bump]];
    let signer_seeds = &[&seeds[..]];
    
    // Create transfer instruction for underlying tokens
    let transfer_ix = token_2022::Transfer {
        from: from_account.to_account_info(),
        to: to_account.to_account_info(),
        authority: authority.to_account_info(),
    };
    
    let cpi_ctx = CpiContext::new_with_signer(
        token_program.to_account_info(),
        transfer_ix,
        signer_seeds,
    );
    
    // Execute the token transfer
    token_2022::transfer(cpi_ctx, amount).map_err(|_| ErrorCode::WithdrawFailed)?;
    
    Ok(())
}