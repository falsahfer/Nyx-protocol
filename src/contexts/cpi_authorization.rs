use anchor_lang::prelude::*;
use crate::state::{PrivacyVaultState, AuthorizedCallers};

#[derive(Accounts)]
pub struct InitializeAuthorizedCallers<'info> {
    #[account(
        mut,
        constraint = authority.key() == privacy_vault.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authority: Signer<'info>,

    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,

    #[account(
        init,
        payer = authority,
        space = AuthorizedCallers::SPACE,
        seeds = [b"authorized_callers"],
        bump
    )]
    pub authorized_callers: Account<'info, AuthorizedCallers>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AddAuthorizedCaller<'info> {
    #[account(
        constraint = authority.key() == privacy_vault.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authority: Signer<'info>,
    
    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"authorized_callers"],
        bump,
        constraint = authorized_callers.authority == authority.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authorized_callers: Account<'info, AuthorizedCallers>,
}

#[derive(Accounts)]
pub struct RemoveAuthorizedCaller<'info> {
    #[account(
        constraint = authority.key() == privacy_vault.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authority: Signer<'info>,
    
    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"authorized_callers"],
        bump,
        constraint = authorized_callers.authority == authority.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authorized_callers: Account<'info, AuthorizedCallers>,
}