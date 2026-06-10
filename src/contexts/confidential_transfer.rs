use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
pub struct ConfidentialTransfer<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,
    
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
        constraint = sender_token_account.mint == mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
        constraint = sender_token_account.owner == sender.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub sender_token_account: InterfaceAccount<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = receiver_token_account.mint == mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub receiver_token_account: InterfaceAccount<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token2022>,
}