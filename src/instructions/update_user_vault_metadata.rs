//! Update per-user vault metadata — handlers STUBBED.
//!
//! TODO: Original handlers manipulate the `UserVaultMetadata` PDA. They don't
//! depend on anchor-spl drift specifically, but were truncated alongside the
//! anchor-spl-drift cluster while we restore canonical inline contexts.
//! Restore the bodies once the lib builds and tests are in place.
//!
//! Original handlers are preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::contexts::{UserVault, UserVaultMetadata, NotificationPreferences};

pub fn update_user_vault_metadata(
    _ctx: Context<UpdateUserVaultMetadata>,
    _name: Option<String>,
    _description: Option<String>,
    _category: Option<String>,
    _is_visible: Option<bool>,
    _is_pinned: Option<bool>,
    _color_code: Option<String>,
    _icon_id: Option<String>,
    _privacy_level: Option<u8>,
    _auto_deposit_enabled: Option<bool>,
    _auto_withdraw_enabled: Option<bool>,
    _max_balance_limit: Option<u64>,
    _min_balance_threshold: Option<u64>,
    _notification_preferences: Option<NotificationPreferences>,
) -> Result<()> {
    msg!("update_user_vault_metadata: stubbed pending restore");
    Ok(())
}

pub fn add_vault_tag(_ctx: Context<UpdateUserVaultMetadata>, _tag: String) -> Result<()> {
    msg!("add_vault_tag: stubbed pending restore");
    Ok(())
}

pub fn remove_vault_tag(_ctx: Context<UpdateUserVaultMetadata>, _tag: String) -> Result<()> {
    msg!("remove_vault_tag: stubbed pending restore");
    Ok(())
}
#[derive(Accounts)]
pub struct UpdateUserVaultMetadata<'info> {
    #[account(
        mut,
        seeds = [b"user_vault_metadata", user_vault.key().as_ref()],
        bump = metadata.bump,
        has_one = user,
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
    #[account(
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
    )]
    pub user_vault: Account<'info, UserVault>,

    /// CHECK: token mint used only for PDA derivation
    pub token_mint: UncheckedAccount<'info>,

    #[account(mut)]
    pub user: Signer<'info>,
}