use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        instruction::{transfer, apply_pending_balance},
        ConfidentialTransferAccount,
    },
    BaseStateWithExtensions,
    StateWithExtensions,
};
use crate::{accounts::ConfidentialTransfer, errors::ErrorCode, security::security};

pub fn handler(ctx: Context<ConfidentialTransfer>, proof_data: Vec<u8>) -> Result<()> {
    // 🔒 SECURITY FIX: Verify vault integrity FIRST
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    // 🔒 SECURITY FIX: Enhanced timestamp validation
    let current_timestamp = Clock::get()?.unix_timestamp;
    ctx.accounts.privacy_vault.verify_timestamp_integrity(current_timestamp)?;
    
    // 🔒 SECURITY FIX: Enhanced proof data validation
    security::verify_proof_data(&proof_data, 64, 1024)?;
    
    // Verify program IDs
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;
    
    // 🔒 SECURITY FIX: Verify both accounts are properly configured for confidential transfers
    verify_confidential_transfer_account(&ctx.accounts.sender_token_account)?;
    verify_confidential_transfer_account(&ctx.accounts.receiver_token_account)?;
    
    // Check compute budget
    security::check_compute_budget("zk_proof", proof_data.len())?;
    
    // Verify token accounts have the same mint
    require!(
        ctx.accounts.sender_token_account.mint == ctx.accounts.receiver_token_account.mint,
        ErrorCode::InvalidAccountData
    );
    
    // 🔒 SECURITY FIX: Verify accounts are not the same (prevent self-transfer exploits)
    require!(
        ctx.accounts.sender_token_account.key() != ctx.accounts.receiver_token_account.key(),
        ErrorCode::InvalidAccountData
    );
    
    // 🔒 SECURITY FIX: Verify sender authority
    require!(
        ctx.accounts.sender.key() == ctx.accounts.sender_token_account.owner,
        ErrorCode::UnauthorizedAccess
    );
    
    // 🔒 SECURITY FIX: Enhanced confidential transfer with validation
    execute_confidential_transfer(
        &ctx.accounts.token_program,
        &ctx.accounts.sender_token_account,
        &ctx.accounts.receiver_token_account,
        &ctx.accounts.sender,
        &proof_data,
    )?;
    
    // 🔒 SECURITY FIX: Final integrity check
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    msg!("Confidential transfer completed successfully (no transfer fee)");
    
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

/// 🔒 SECURITY FIX: Enhanced confidential transfer execution with validation
fn execute_confidential_transfer(
    token_program: &AccountInfo,
    sender_token_account: &AccountInfo,
    receiver_token_account: &AccountInfo,
    sender: &AccountInfo,
    proof_data: &[u8],
) -> Result<()> {
    // 🔒 SECURITY FIX: Additional proof validation
    require!(proof_data.len() >= 64, ErrorCode::MalformedProof);
    require!(proof_data.len() <= 1024, ErrorCode::MalformedProof);
    
    // Execute the confidential transfer
    let transfer_ix = transfer(
        &token_program.key(),
        &sender_token_account.key(),
        &receiver_token_account.key(),
        &sender.key(),
        &[],
        proof_data,
    ).map_err(|_| ErrorCode::ConfidentialTransferValidationFailed)?;
    
    // Execute the transfer instruction
    solana_program::program::invoke(
        &transfer_ix,
        &[
            token_program.clone(),
            sender_token_account.clone(),
            receiver_token_account.clone(),
            sender.clone(),
        ],
    ).map_err(|_| ErrorCode::TransferFailed)?;
    
    Ok(())
}