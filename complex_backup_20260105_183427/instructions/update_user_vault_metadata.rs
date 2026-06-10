use anchor_lang::prelude::*;
use crate::accounts::{UserVault, UserVaultMetadata, NotificationPreferences};
use crate::state::PDAValidator;
use crate::errors::ErrorCode;

/// Update user vault metadata
pub fn update_user_vault_metadata(
    ctx: Context<UpdateUserVaultMetadata>,
    name: Option<String>,
    description: Option<String>,
    category: Option<String>,
    is_visible: Option<bool>,
    is_pinned: Option<bool>,
    color_code: Option<String>,
    icon_id: Option<String>,
    privacy_level: Option<u8>,
    auto_deposit_enabled: Option<bool>,
    auto_withdraw_enabled: Option<bool>,
    max_balance_limit: Option<u64>,
    min_balance_threshold: Option<u64>,
    notification_preferences: Option<NotificationPreferences>,
) -> Result<()> {
    let metadata = &mut ctx.accounts.metadata;
    let user_vault = &ctx.accounts.user_vault;
    let user = &ctx.accounts.user;

    // Validate ownership
    require!(metadata.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(user_vault.is_owned_by(user.key), ErrorCode::Unauthorized);

    // Validate PDAs
    PDAValidator::validate_user_vault_metadata(
        &ctx.program_id(),
        &metadata.key(),
        &user_vault.key(),
    )?;

    // Update basic info if provided
    if name.is_some() || description.is_some() || category.is_some() {
        metadata.update_basic_info(name, description, category)?;
    }

    // Update display preferences if provided
    if is_visible.is_some() || is_pinned.is_some() || color_code.is_some() || icon_id.is_some() {
        metadata.update_display_preferences(is_visible, is_pinned, color_code, icon_id)?;
    }

    // Update privacy settings if provided
    if let Some(privacy_level) = privacy_level {
        metadata.update_privacy_settings(Some(privacy_level))?;
    }

    // Update automation settings if provided
    if auto_deposit_enabled.is_some() || auto_withdraw_enabled.is_some() || 
       max_balance_limit.is_some() || min_balance_threshold.is_some() {
        metadata.update_automation_settings(
            auto_deposit_enabled,
            auto_withdraw_enabled,
            max_balance_limit,
            min_balance_threshold,
        )?;
    }

    // Update notification preferences if provided
    if let Some(preferences) = notification_preferences {
        metadata.update_notification_preferences(preferences)?;
    }

    msg!("User vault metadata updated successfully");
    msg!("Vault: {}", user_vault.key());
    msg!("User: {}", user.key());

    Ok(())
}

/// Add a tag to user vault metadata
pub fn add_vault_tag(
    ctx: Context<UpdateUserVaultMetadata>,
    tag: String,
) -> Result<()> {
    let metadata = &mut ctx.accounts.metadata;
    let user_vault = &ctx.accounts.user_vault;
    let user = &ctx.accounts.user;

    // Validate ownership
    require!(metadata.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(user_vault.is_owned_by(user.key), ErrorCode::Unauthorized);

    // Add tag
    metadata.add_tag(tag.clone())?;

    msg!("Tag '{}' added to vault metadata", tag);

    Ok(())
}

/// Remove a tag from user vault metadata
pub fn remove_vault_tag(
    ctx: Context<UpdateUserVaultMetadata>,
    tag: String,
) -> Result<()> {
    let metadata = &mut ctx.accounts.metadata;
    let user_vault = &ctx.accounts.user_vault;
    let user = &ctx.accounts.user;

    // Validate ownership
    require!(metadata.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(user_vault.is_owned_by(user.key), ErrorCode::Unauthorized);

    // Remove tag
    metadata.remove_tag(&tag)?;

    msg!("Tag '{}' removed from vault metadata", tag);

    Ok(())
}

/// Context for updating user vault metadata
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
    
    /// The token mint for PDA derivation
    pub token_mint: Pubkey,
    
    #[account(mut)]
    pub user: Signer<'info>,
}