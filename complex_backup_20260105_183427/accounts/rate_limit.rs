use anchor_lang::prelude::*;
use crate::state::{PrivacyVaultState, UserRateLimit, RateLimitConfig};

/// Initialize or get user rate limit account
#[derive(Accounts)]
pub struct InitializeUserRateLimit<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    
    #[account(
        init_if_needed,
        payer = user,
        space = UserRateLimit::SPACE,
        seeds = [b"user_rate_limit", user.key().as_ref()],
        bump
    )]
    pub user_rate_limit: Account<'info, UserRateLimit>,
    
    pub system_program: Program<'info, System>,
}

/// Update rate limiting configuration (admin only)
#[derive(Accounts)]
pub struct UpdateRateLimitConfig<'info> {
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