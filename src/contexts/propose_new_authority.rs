use anchor_lang::prelude::*;
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
pub struct ProposeNewAuthority<'info> {
    #[account(
        constraint = authority.key() == privacy_vault.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
}