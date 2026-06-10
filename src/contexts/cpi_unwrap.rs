use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::state::{PrivacyVaultState, AuthorizedCallers};

#[derive(Accounts)]
pub struct CPIUnwrap<'info> {
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        seeds = [b"authorized_callers"],
        bump,
    )]
    pub authorized_callers: Account<'info, AuthorizedCallers>,
    
    #[account(
        constraint = mint.key() == privacy_vault.mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub mint: InterfaceAccount<'info, Mint>,
    
    #[account(
        mut,
        constraint = user_token_account.mint == mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub user_token_account: InterfaceAccount<'info, TokenAccount>,
    
    /// CHECK: User authority for the token account
    pub user_authority: AccountInfo<'info>,
    
    /// CHECK: Recipient account for SOL transfer - validated in instruction
    #[account(mut)]
    pub recipient: AccountInfo<'info>,
    
    /// CHECK: The actual calling program - will be validated in instruction using ctx.program_id
    pub calling_program: AccountInfo<'info>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}