use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::{apply_pending_balance, deposit},
        ConfidentialTransferAccount,
    },
    BaseStateWithExtensions,
    StateWithExtensions,
};
use crate::{accounts::Deposit, errors::ErrorCode, security::security};

pub fn handler(ctx: Context<Deposit>, amount: u64) -> Result<()> {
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
    security::verify_program_id(
        &ctx.accounts.system_program.key(),
        &system_program::ID,
    )?;
    
    // 🔒 SECURITY FIX: Verify confidential transfer account is properly configured
    verify_confidential_transfer_account(&ctx.accounts.user_token_account)?;
    
    // Check compute budget
    security::check_compute_budget("deposit", 0)?;

    // 🔒 SECURITY FIX: Enhanced fee calculation with validation
    let deposit_fee = ctx.accounts.privacy_vault.calculate_fee_with_validation(
        amount, 
        ctx.accounts.privacy_vault.deposit_fee_basis_points
    )?;
    
    // Calculate deposit amount after fee
    let deposit_amount = amount
        .checked_sub(deposit_fee)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    // 🔒 SECURITY FIX: Validate deposit amount is reasonable
    require!(deposit_amount > 0, ErrorCode::InvalidAmount);
    require!(deposit_amount >= 1_000_000, ErrorCode::InvalidAmount); // Minimum 0.001 SOL
    
    // 🔒 SECURITY FIX: Check for vault balance overflow before transfer
    let new_vault_balance = ctx.accounts.privacy_vault.sol_vault_balance
        .checked_add(deposit_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Transfer SOL from user to vault (deposit amount only)
    let transfer_to_vault_ix = system_program::transfer(
        ctx.accounts.user.key,
        ctx.accounts.privacy_vault.to_account_info().key,
        deposit_amount,
    );
    
    anchor_lang::solana_program::program::invoke(
        &transfer_to_vault_ix,
        &[
            ctx.accounts.user.to_account_info(),
            ctx.accounts.privacy_vault.to_account_info(),
            ctx.accounts.system_program.to_account_info(),
        ],
    )?;
    
    // Transfer deposit fee directly to fee recipient
    if deposit_fee > 0 {
        let transfer_fee_ix = system_program::transfer(
            ctx.accounts.user.key,
            &ctx.accounts.privacy_vault.protocol_fee_recipient,
            deposit_fee,
        );
        
        anchor_lang::solana_program::program::invoke(
            &transfer_fee_ix,
            &[
                ctx.accounts.user.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;
    }
    
    // 🔒 SECURITY FIX: Use safe vault balance update method
    ctx.accounts.privacy_vault.increase_vault_balance(
        &ctx.accounts.privacy_vault.to_account_info(),
        deposit_amount
    )?;
    
    // 🔒 SECURITY FIX: Enhanced confidential transfer with proper validation
    deposit_to_confidential_account(
        &ctx.accounts.token_program,
        &ctx.accounts.user_token_account,
        &ctx.accounts.user,
        deposit_amount,
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    msg!("Deposited {} SOL (deposit fee: {} sent directly to recipient) for encrypted pSOL", 
        deposit_amount as f64 / 1_000_000_000.0,
        deposit_fee as f64 / 1_000_000_000.0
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

/// 🔒 SECURITY FIX: Enhanced confidential deposit with validation
fn deposit_to_confidential_account(
    token_program: &AccountInfo,
    user_token_account: &AccountInfo,
    user: &AccountInfo,
    amount: u64,
) -> Result<()> {
    // Create deposit instruction with proper validation
    let deposit_ix = deposit(
        &token_program.key(),
        &user_token_account.key(),
        &user.key(),
        amount,
        amount, // Use the same amount for the real and expected amounts
    ).map_err(|_| ErrorCode::ConfidentialTransferValidationFailed)?;
    
    // Execute the deposit instruction
    solana_program::program::invoke(
        &deposit_ix,
        &[
            token_program.clone(),
            user_token_account.clone(),
            user.clone(),
        ],
    ).map_err(|_| ErrorCode::MintFailed)?;
    
    // Apply the pending balance with validation
    let apply_pending_balance_ix = apply_pending_balance(
        &token_program.key(),
        &user_token_account.key(),
        &user.key(),
        None, // No proof needed for deposits
    ).map_err(|_| ErrorCode::ConfidentialTransferValidationFailed)?;
    
    // Execute the apply pending balance instruction
    solana_program::program::invoke(
        &apply_pending_balance_ix,
        &[
            token_program.clone(),
            user_token_account.clone(),
            user.clone(),
        ],
    ).map_err(|_| ErrorCode::ApplyPendingBalanceFailed)?;
    
    Ok(())
}