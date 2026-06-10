use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::withdraw,
        ConfidentialTransferAccount,
    },
    StateWithExtensions,
};
use crate::{accounts::Withdraw, errors::ErrorCode, security::security};

pub fn handler(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
    // 🔒 SECURITY FIX: Verify vault integrity FIRST
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    // Validate amount
    security::verify_amount(amount)?;
    
    // 🔒 SECURITY FIX: Enhanced timestamp validation
    let current_timestamp = Clock::get()?.unix_timestamp;
    ctx.accounts.privacy_vault.verify_timestamp_integrity(current_timestamp)?;
    
    // Verify program IDs
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;
    
    // 🔒 SECURITY FIX: Verify confidential transfer account
    verify_confidential_transfer_account(&ctx.accounts.user_token_account)?;
    
    // Check compute budget
    security::check_compute_budget("withdraw", 0)?;

    // 🔒 SECURITY FIX: Enhanced balance validation
    require!(
        ctx.accounts.privacy_vault.sol_vault_balance >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // 🔒 SECURITY FIX: Validate withdrawal amount is reasonable
    require!(amount >= 1_000_000, ErrorCode::InvalidAmount); // Minimum 0.001 SOL
    
    // 🔒 SECURITY FIX: Pre-calculate new balance to prevent underflow
    let new_vault_balance = ctx.accounts.privacy_vault.sol_vault_balance
        .checked_sub(amount)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    // 🔒 SECURITY FIX: Enhanced confidential withdrawal with validation
    withdraw_from_confidential_account(
        &ctx.accounts.token_program,
        &ctx.accounts.user_token_account,
        &ctx.accounts.user,
        amount,
    )?;
    
    // 🔒 SECURITY FIX: Safe lamport transfer with validation
    transfer_lamports_safely(
        &ctx.accounts.privacy_vault.to_account_info(),
        &ctx.accounts.user.to_account_info(),
        amount,
    )?;
    
    // 🔒 SECURITY FIX: Use safe vault balance update method
    ctx.accounts.privacy_vault.decrease_vault_balance(
        &ctx.accounts.privacy_vault.to_account_info(),
        amount
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;

    msg!("Withdrew {} SOL (no withdrawal fee)", amount as f64 / 1_000_000_000.0);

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
    user: &AccountInfo,
    amount: u64,
) -> Result<()> {
    // Create withdraw instruction with proper validation
    let withdraw_ix = withdraw(
        &token_program.key(),
        &user_token_account.key(),
        &user.key(),
        amount,
        amount, // Use the same amount for real and expected
        None, // No proof needed for withdrawals in this implementation
    ).map_err(|_| ErrorCode::ConfidentialTransferValidationFailed)?;
    
    // Execute the withdraw instruction
    solana_program::program::invoke(
        &withdraw_ix,
        &[
            token_program.clone(),
            user_token_account.clone(),
            user.clone(),
        ],
    ).map_err(|_| ErrorCode::WithdrawFailed)?;
    
    Ok(())
}

/// 🔒 SECURITY FIX: Safe lamport transfer with validation
fn transfer_lamports_safely(
    from_account: &AccountInfo,
    to_account: &AccountInfo,
    amount: u64,
) -> Result<()> {
    // Validate accounts before transfer
    require!(
        from_account.lamports() >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // Check for overflow in destination account
    let new_to_balance = to_account.lamports()
        .checked_add(amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Perform the transfer with checked arithmetic
    **from_account.try_borrow_mut_lamports()? = from_account.lamports()
        .checked_sub(amount)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    **to_account.try_borrow_mut_lamports()? = new_to_balance;
    
    Ok(())
}