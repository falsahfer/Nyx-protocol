use anchor_lang::prelude::*;
use anchor_spl::token_2022::{Mint, Token2022, TokenAccount};
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
pub struct Withdraw<'info> {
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
    pub mint: Account<'info, Mint>,
    
    #[account(
        mut,
        constraint = user_token_account.mint == mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
        constraint = user_token_account.owner == user.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}