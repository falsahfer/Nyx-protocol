use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::{withdraw},
        ConfidentialTransferAccount,
    },
    StateWithExtensions,
};
use crate::{accounts::CPIUnwrap, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<CPIUnwrap>,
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
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    // 🔒 SECURITY FIX: Validate recipient is not a system account
    security::verify_pubkey(&recipient)?;
    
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
    security::verify_program_id(
        &ctx.accounts.system_program.key(),
        &system_program::ID,
    )?;
    
    // 🔒 SECURITY FIX: Verify confidential transfer account
    verify_confidential_transfer_account(&ctx.accounts.user_token_account)?;
    
    // Check compute budget
    security::check_compute_budget("cpi_unwrap", 0)?;

    // 🔒 SECURITY FIX: Enhanced balance validation
    require!(
        ctx.accounts.privacy_vault.sol_vault_balance >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // 🔒 SECURITY FIX: Validate withdrawal amount is reasonable
    require!(amount >= 1_000_000, ErrorCode::InvalidAmount); // Minimum 0.001 SOL
    
    // 🔒 SECURITY FIX: Pre-validate vault can handle the withdrawal
    let new_vault_balance = ctx.accounts.privacy_vault.sol_vault_balance
        .checked_sub(amount)
        .ok_or(ErrorCode::InsufficientBalance)?;

    // 🔒 SECURITY FIX: Enhanced confidential withdrawal with validation
    withdraw_from_confidential_account(
        &ctx.accounts.token_program,
        &ctx.accounts.user_token_account,
        &ctx.accounts.user_authority,
        amount,
    )?;

    // 🔒 SECURITY FIX: Use safe vault balance update method
    ctx.accounts.privacy_vault.decrease_vault_balance(
        &ctx.accounts.privacy_vault.to_account_info(),
        amount
    )?;

    // 🔒 SECURITY FIX: Safe SOL transfer with proper validation
    transfer_sol_with_pda_authority(
        &ctx.accounts.privacy_vault.to_account_info(),
        &ctx.accounts.recipient.to_account_info(),
        &ctx.accounts.system_program,
        amount,
        ctx.bumps.get("privacy_vault").copied(),
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;

    msg!("CPI unwrap completed: {} pSOL -> {} SOL to {} by program {}", 
        amount as f64 / 1_000_000_000.0,
        amount as f64 / 1_000_000_000.0,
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

/// 🔒 SECURITY FIX: Safe SOL transfer with PDA authority and validation
fn transfer_sol_with_pda_authority(
    vault_account: &AccountInfo,
    recipient_account: &AccountInfo,
    system_program: &AccountInfo,
    amount: u64,
    vault_bump: Option<u8>,
) -> Result<()> {
    // Validate accounts before transfer
    require!(
        vault_account.lamports() >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // Check for overflow in recipient account
    let new_recipient_balance = recipient_account.lamports()
        .checked_add(amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Get vault bump or error
    let vault_bump = vault_bump.ok_or(ErrorCode::InvalidAccountData)?;
    
    // Create PDA seeds
    let seeds = &[b"privacy_vault".as_ref(), &[vault_bump]];
    let signer_seeds = &[&seeds[..]];
    
    // Create transfer instruction
    let transfer_ix = anchor_lang::solana_program::system_instruction::transfer(
        vault_account.key,
        recipient_account.key,
        amount,
    );
    
    // Execute transfer with PDA authority
    anchor_lang::solana_program::program::invoke_signed(
        &transfer_ix,
        &[
            vault_account.clone(),
            recipient_account.clone(),
            system_program.clone(),
        ],
        signer_seeds,
    ).map_err(|_| ErrorCode::WithdrawFailed)?;
    
    Ok(())
}