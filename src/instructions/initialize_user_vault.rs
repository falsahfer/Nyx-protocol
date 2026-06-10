//! Initialize per-user vault, registry, identity — handlers STUBBED.
//!
//! TODO(anchor-spl): Original calls `anchor_spl::token::{InitializeAccount,
//! initialize_account, Transfer, transfer}` and relies on `.key` as a field
//! (now `.key()` method). Rewrite against anchor-spl 0.32 and restore the
//! body. Inline `InitializeUserVault*` Accounts derives below are preserved.
//!
//! Original handlers are preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::contexts::{UserVault, UserVaultRegistry, UserVaultMetadata, UserIdentity};

pub fn initialize_user_vault(
    _ctx: Context<InitializeUserVault>,
    _name: String,
    _description: String,
) -> Result<()> {
    msg!("initialize_user_vault: stubbed pending anchor-spl 0.32 rewrite");
    Ok(())
}

pub fn initialize_user_vault_registry(
    _ctx: Context<InitializeUserVaultRegistry>,
    _max_vaults: u64,
) -> Result<()> {
    msg!("initialize_user_vault_registry: stubbed pending restore");
    Ok(())
}

pub fn initialize_user_identity(
    _ctx: Context<InitializeUserIdentity>,
    _additional_data: Option<Vec<u8>>,
) -> Result<()> {
    msg!("initialize_user_identity: stubbed pending restore");
    Ok(())
}
#[derive(Accounts)]
pub struct InitializeUserVault<'info> {
    #[account(
        init,
        payer = user,
        space = UserVault::SPACE,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(
        mut,
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(
        init,
        payer = user,
        space = UserVaultMetadata::SPACE,
        seeds = [b"user_vault_metadata", user_vault.key().as_ref()],
        bump
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
        has_one = user,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint for this vault
    pub token_mint: Account<'info, Mint>,
    
    /// User's token account for deposits/withdrawals
    #[account(
        init_if_needed,
        payer = user,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// Vault's token account (created by this instruction)
    #[account(
        init,
        payer = user,
        token::mint = token_mint,
        token::authority = vault_authority,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// Vault authority PDA
    #[account(
        seeds = [b"user_vault_authority", user_vault.key().as_ref()],
        bump
    )]
    pub vault_authority: SystemAccount<'info>,
    
    /// System program for account creation
    pub system_program: Program<'info, System>,
    
    /// Token program for token operations
    pub token_program: Program<'info, Token>,
    
    /// Rent sysvar for rent exemption
    pub rent: Sysvar<'info, Rent>,
}

/// Initialize user vault registry (admin only)
#[derive(Accounts)]
pub struct InitializeUserVaultRegistry<'info> {
    #[account(
        init,
        payer = authority,
        space = UserVaultRegistry::SPACE,
        seeds = [b"user_vault_registry"],
        bump
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    
    pub rent: Sysvar<'info, Rent>,
}

/// Initialize user identity
#[derive(Accounts)]
pub struct InitializeUserIdentity<'info> {
    #[account(
        init,
        payer = user,
        space = UserIdentity::SPACE,
        seeds = [b"user_identity", user.key().as_ref()],
        bump
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    
    pub rent: Sysvar<'info, Rent>,
}