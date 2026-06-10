//! Withdraw from per-user vault — handler STUBBED.
//!
//! TODO(anchor-spl): Original calls `anchor_spl::token::{Transfer, transfer}` and
//! relies on CPI signer-seeds shape that's drifted in anchor-spl 0.32. Rewrite
//! and restore. Inline `WithdrawFromUserVault` Accounts derive below is preserved.
//!
//! Original handler is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::contexts::{UserVault, UserVaultRegistry, UserIdentity};

pub fn withdraw_from_user_vault(
    _ctx: Context<WithdrawFromUserVault>,
    _amount: u64,
) -> Result<()> {
    msg!("withdraw_from_user_vault: stubbed pending anchor-spl 0.32 rewrite");
    Ok(())
}
#[derive(Accounts)]
pub struct WithdrawFromUserVault<'info> {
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
    
    /// Vault's token account (source)
    #[account(
        mut,
        token::mint = token_mint,
        seeds = [b"user_vault_token", user_vault.key().as_ref(), token_mint.key().as_ref()],
        bump,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// User's token account (destination)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// Vault authority PDA
    #[account(
        seeds = [b"user_vault_authority", user_vault.key().as_ref()],
        bump
    )]
    pub vault_authority: SystemAccount<'info>,
    
    pub token_program: Program<'info, Token>,
}