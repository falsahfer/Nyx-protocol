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
use crate::{accounts::DepositFixedDenomination, errors::ErrorCode, security::security};

// Define fixed denominations
const DENOMINATIONS: [u64; 5] = [
    100_000_000,    // 0.1 SOL
    500_000_000,    // 0.5 SOL
    1_000_000_000,  // 1 SOL
    5_000_000_000,  // 5 SOL
    10_000_000_000, // 10 SOL
];

// 🔒 SECURITY FIX: Use consistent fee rate (0.5% like regular deposits)
const FEES: [u64; 5] = [
    500_000,        // 0.0005 SOL (0.5% of 0.1 SOL)
    2_500_000,      // 0.0025 SOL (0.5% of 0.5 SOL)
    5_000_000,      // 0.005 SOL (0.5% of 1 SOL)
    25_000_000,     // 0.025 SOL (0.5% of 5 SOL)
    50_000_000,     // 0.05 SOL (0.5% of 10 SOL)
];

pub fn handle_deposit_fixed_denomination(
    ctx: Context<DepositFixedDenomination>,
    denomination_index: u8,
) -> Result<()> {
    // 🔒 SECURITY FIX: Verify vault integrity FIRST
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    // 🔒 SECURITY FIX: Enhanced timestamp validation
    let current_timestamp = Clock::get()?.unix_timestamp;
    ctx.accounts.privacy_vault.verify_timestamp_integrity(current_timestamp)?;
    
    // Validate denomination index
    security::verify_denomination_index(denomination_index, DENOMINATIONS.len() as u8)?;
    
    // Get the deposit amount and fee
    let deposit_amount = DENOMINATIONS[denomination_index as usize];
    let fee_amount = FEES[denomination_index as usize];
    let net_amount = deposit_amount
        .checked_sub(fee_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // 🔒 SECURITY FIX: Validate amounts
    security::verify_amount(deposit_amount)?;
    require!(net_amount > 0, ErrorCode::InvalidAmount);
    
    // 🔒 SECURITY FIX: Verify confidential transfer account
    verify_confidential_transfer_account(&ctx.accounts.user_token_account)?;
    
    // Transfer SOL from user to vault (net amount)
    let transfer_to_vault_ix = system_program::transfer(
        ctx.accounts.user.key,
        ctx.accounts.privacy_vault.to_account_info().key,
        net_amount,
    );
    
    anchor_lang::solana_program::program::invoke(
        &transfer_to_vault_ix,
        &[
            ctx.accounts.user.to_account_info(),
            ctx.accounts.privacy_vault.to_account_info(),
            ctx.accounts.system_program.to_account_info(),
        ],
    )?;
    
    // Transfer fee directly to fee recipient
    if fee_amount > 0 {
        let transfer_fee_ix = system_program::transfer(
            ctx.accounts.user.key,
            ctx.accounts.fee_recipient.key,
            fee_amount,
        );
        
        anchor_lang::solana_program::program::invoke(
            &transfer_fee_ix,
            &[
                ctx.accounts.user.to_account_info(),
                ctx.accounts.fee_recipient.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
            ],
        )?;
    }
    
    // 🔒 SECURITY FIX: Use safe vault balance update method
    ctx.accounts.privacy_vault.increase_vault_balance(
        &ctx.accounts.privacy_vault.to_account_info(),
        net_amount
    )?;
    
    // 🔒 SECURITY FIX: Enhanced confidential transfer with validation
    deposit_to_confidential_account(
        &ctx.accounts.token_program,
        &ctx.accounts.user_token_account,
        &ctx.accounts.user,
        net_amount,
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    msg!("Fixed denomination deposit completed successfully with 0.5% deposit fee");
    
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