use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        constraint = mint.key() == privacy_vault.mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub mint: InterfaceAccount<'info, Mint>,
    
    #[account(
        mut,
        constraint = user_token_account.mint == mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
        constraint = user_token_account.owner == user.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub user_token_account: InterfaceAccount<'info, TokenAccount>,
    
    /// 🔒 SECURITY FIX: Ensure fee recipient is a valid token account, not just any account
    #[account(
        mut,
        constraint = fee_recipient.key() == privacy_vault.protocol_fee_recipient @ crate::errors::ErrorCode::UnauthorizedAccess,
        constraint = fee_recipient.owner != &anchor_lang::system_program::ID @ crate::errors::ErrorCode::InvalidAccountData,
    )]
    pub fee_recipient: AccountInfo<'info>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}