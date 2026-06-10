//! Migrate a user vault (version/token/full) — handler STUBBED.
//!
//! TODO(anchor-spl): Original calls token transfers with the legacy builder
//! shape. Rewrite for anchor-spl 0.32 and restore the migration types
//! (version-upgrade, token-change, full). Inline `MigrateUserVault` Accounts
//! derive below is preserved.
//!
//! Original handler is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::contexts::{UserVault, UserVaultRegistry, UserVaultMetadata, UserIdentity};

pub fn migrate_user_vault(
    _ctx: Context<MigrateUserVault>,
    _migration_type: u8,
    _new_token_mint: Option<Pubkey>,
) -> Result<()> {
    msg!("migrate_user_vault: stubbed pending anchor-spl 0.32 rewrite");
    Ok(())
}
#[derive(Accounts)]
pub struct MigrateUserVault<'info> {
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), source_token_mint.key().as_ref()],
        bump = source_vault.bump,
        has_one = user,
    )]
    pub source_vault: Account<'info, UserVault>,
    
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), destination_token_mint.key().as_ref()],
        bump = destination_vault.bump,
        has_one = user,
    )]
    pub destination_vault: Account<'info, UserVault>,
    
    #[account(
        mut,
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(
        mut,
        seeds = [b"user_vault_metadata", source_vault.key().as_ref()],
        bump = source_metadata.bump,
        has_one = user,
    )]
    pub source_metadata: Account<'info, UserVaultMetadata>,
    
    #[account(
        mut,
        seeds = [b"user_vault_metadata", destination_vault.key().as_ref()],
        bump = destination_metadata.bump,
        has_one = user,
    )]
    pub destination_metadata: Account<'info, UserVaultMetadata>,
    
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
        has_one = user,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// Source token mint
    pub source_token_mint: Account<'info, Mint>,
    
    /// Destination token mint
    pub destination_token_mint: Account<'info, Mint>,
    
    /// Source vault's token account
    #[account(
        mut,
        token::mint = source_token_mint,
        seeds = [b"user_vault_token", source_vault.key().as_ref(), source_token_mint.key().as_ref()],
        bump,
    )]
    pub source_vault_token_account: Account<'info, TokenAccount>,
    
    /// Destination vault's token account
    #[account(
        mut,
        token::mint = destination_token_mint,
        seeds = [b"user_vault_token", destination_vault.key().as_ref(), destination_token_mint.key().as_ref()],
        bump,
    )]
    pub destination_vault_token_account: Account<'info, TokenAccount>,
    
    /// Source vault authority PDA
    #[account(
        seeds = [b"user_vault_authority", source_vault.key().as_ref()],
        bump
    )]
    pub source_vault_authority: SystemAccount<'info>,
    
    pub token_program: Program<'info, Token>,
}