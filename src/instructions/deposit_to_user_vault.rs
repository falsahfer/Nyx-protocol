//! Deposit to per-user vault — handler STUBBED.
//!
//! TODO(anchor-spl): Original calls `anchor_spl::token::{Transfer, transfer}`
//! whose builder shapes changed in anchor-spl 0.32. Rewrite against current API
//! and restore the deposit logic. Inline `#[derive(Accounts)] DepositToUserVault`
//! below is preserved as the canonical contexts definition.
//!
//! Original handler is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::contexts::{UserVault, UserVaultRegistry, UserIdentity};

pub fn deposit_to_user_vault(
    _ctx: Context<DepositToUserVault>,
    _amount: u64,
) -> Result<()> {
    msg!("deposit_to_user_vault: stubbed pending anchor-spl 0.32 rewrite");
    Ok(())
}
#[derive(Accounts)]
pub struct DepositToUserVault<'info> {
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
        has_one = token_mint,
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(
        mut,
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
        has_one = user,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint
    pub token_mint: Account<'info, Mint>,
    
    /// User's token account (source)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// Vault's token account (destination)
    #[account(
        mut,
        token::mint = token_mint,
        seeds = [b"user_vault_token", user_vault.key().as_ref(), token_mint.key().as_ref()],
        bump,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
}