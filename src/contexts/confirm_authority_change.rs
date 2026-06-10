use anchor_lang::prelude::*;
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
pub struct ConfirmAuthorityChange<'info> {
    #[account(mut)]
    pub new_authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
        constraint = privacy_vault.pending_authority.is_some() @ crate::errors::ErrorCode::InvalidAuthorityChange,
        constraint = privacy_vault.pending_authority.unwrap().new_authority == new_authority.key() @ crate::errors::ErrorCode::InvalidAuthorityChange,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
}