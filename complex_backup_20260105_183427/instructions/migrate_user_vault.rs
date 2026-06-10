use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint, Transfer, transfer};
use crate::accounts::{UserVault, UserVaultRegistry, UserVaultMetadata, UserIdentity};
use crate::state::{UserVaultPDA, PDAValidator};
use crate::errors::ErrorCode;

/// Migrate user vault to a new version or different configuration
pub fn migrate_user_vault(
    ctx: Context<MigrateUserVault>,
    migration_type: u8, // 0=version upgrade, 1=token change, 2=full migration
    new_token_mint: Option<Pubkey>,
) -> Result<()> {
    let source_vault = &mut ctx.accounts.source_vault;
    let destination_vault = &mut ctx.accounts.destination_vault;
    let registry = &mut ctx.accounts.registry;
    let source_metadata = &mut ctx.accounts.source_metadata;
    let destination_metadata = &mut ctx.accounts.destination_metadata;
    let identity = &mut ctx.accounts.identity;
    let user = &ctx.accounts.user;
    let source_token_mint = &ctx.accounts.source_token_mint;
    let destination_token_mint = &ctx.accounts.destination_token_mint;
    let source_vault_token_account = &ctx.accounts.source_vault_token_account;
    let destination_vault_token_account = &ctx.accounts.destination_vault_token_account;
    let source_vault_authority = &ctx.accounts.source_vault_authority;
    let token_program = &ctx.accounts.token_program;

    // Validate migration parameters
    require!(migration_type <= 2, ErrorCode::InvalidMigrationParameters);
    require!(source_vault.is_active, ErrorCode::VaultInactive);
    require!(destination_vault.is_active, ErrorCode::VaultInactive);
    require!(source_vault.balance > 0, ErrorCode::VaultNotEmpty);

    // Validate ownership
    require!(source_vault.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(destination_vault.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(identity.is_owned_by(user.key), ErrorCode::Unauthorized);

    // Prevent migration to same vault
    require!(
        source_vault.key() != destination_vault.key(),
        ErrorCode::CannotMigrateToSameVault
    );

    // Validate PDAs
    PDAValidator::validate_user_vault(
        &ctx.program_id(),
        &source_vault.key(),
        user.key,
        &source_token_mint.key(),
    )?;

    PDAValidator::validate_user_vault(
        &ctx.program_id(),
        &destination_vault.key(),
        user.key,
        &destination_token_mint.key(),
    )?;

    PDAValidator::validate_user_vault_authority(
        &ctx.program_id(),
        &source_vault_authority.key(),
        &source_vault.key(),
    )?;

    // Handle different migration types
    match migration_type {
        0 => {
            // Version upgrade - same token, new vault structure
            require!(
                source_token_mint.key() == destination_token_mint.key(),
                ErrorCode::InvalidMigrationParameters
            );
            
            migrate_vault_version(
                source_vault,
                destination_vault,
                source_vault_token_account,
                destination_vault_token_account,
                source_vault_authority,
                token_program,
                &ctx.bumps,
            )?;
        },
        1 => {
            // Token change - different token mint
            require!(
                new_token_mint.is_some(),
                ErrorCode::InvalidMigrationParameters
            );
            require!(
                new_token_mint.unwrap() == destination_token_mint.key(),
                ErrorCode::InvalidMigrationParameters
            );
            
            // For token migration, we need external conversion logic
            // This is a placeholder for token conversion
            return Err(ErrorCode::MigrationNotAllowed.into());
        },
        2 => {
            // Full migration - complete vault transfer
            migrate_vault_full(
                source_vault,
                destination_vault,
                source_vault_token_account,
                destination_vault_token_account,
                source_vault_authority,
                token_program,
                &ctx.bumps,
            )?;
        },
        _ => return Err(ErrorCode::InvalidMigrationParameters.into()),
    }

    // Update registry for both vaults
    registry.update_vault_activity(
        &source_vault.key(),
        source_vault.balance,
        source_vault.is_active,
    )?;

    registry.update_vault_activity(
        &destination_vault.key(),
        destination_vault.balance,
        destination_vault.is_active,
    )?;

    // Copy metadata if needed
    if migration_type == 0 || migration_type == 2 {
        copy_vault_metadata(source_metadata, destination_metadata)?;
    }

    msg!("Vault migration completed successfully");
    msg!("Migration type: {}", migration_type);
    msg!("Source vault: {}", source_vault.key());
    msg!("Destination vault: {}", destination_vault.key());

    Ok(())
}

/// Migrate vault version (same token, new structure)
fn migrate_vault_version(
    source_vault: &mut UserVault,
    destination_vault: &mut UserVault,
    source_token_account: &Account<TokenAccount>,
    destination_token_account: &Account<TokenAccount>,
    source_vault_authority: &SystemAccount,
    token_program: &Program<Token>,
    bumps: &MigrateUserVaultBumps,
) -> Result<()> {
    let amount = source_vault.balance;

    // Generate vault authority seeds for CPI
    let vault_authority_seeds = &[
        b"user_vault_authority",
        source_vault.key().as_ref(),
        &[bumps.source_vault_authority],
    ];
    let signer_seeds = &[&vault_authority_seeds[..]];

    // Transfer all tokens from source to destination
    let cpi_accounts = Transfer {
        from: source_token_account.to_account_info(),
        to: destination_token_account.to_account_info(),
        authority: source_vault_authority.to_account_info(),
    };

    let cpi_ctx = CpiContext::new_with_signer(
        token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );

    transfer(cpi_ctx, amount)?;

    // Update vault balances
    source_vault.withdraw(amount)?;
    destination_vault.deposit(amount)?;

    // Update vault versions
    destination_vault.version = source_vault.version + 1;

    // Deactivate source vault
    source_vault.deactivate()?;

    Ok(())
}

/// Migrate vault completely (full transfer)
fn migrate_vault_full(
    source_vault: &mut UserVault,
    destination_vault: &mut UserVault,
    source_token_account: &Account<TokenAccount>,
    destination_token_account: &Account<TokenAccount>,
    source_vault_authority: &SystemAccount,
    token_program: &Program<Token>,
    bumps: &MigrateUserVaultBumps,
) -> Result<()> {
    let amount = source_vault.balance;

    // Generate vault authority seeds for CPI
    let vault_authority_seeds = &[
        b"user_vault_authority",
        source_vault.key().as_ref(),
        &[bumps.source_vault_authority],
    ];
    let signer_seeds = &[&vault_authority_seeds[..]];

    // Transfer all tokens from source to destination
    let cpi_accounts = Transfer {
        from: source_token_account.to_account_info(),
        to: destination_token_account.to_account_info(),
        authority: source_vault_authority.to_account_info(),
    };

    let cpi_ctx = CpiContext::new_with_signer(
        token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );

    transfer(cpi_ctx, amount)?;

    // Update vault balances
    source_vault.withdraw(amount)?;
    destination_vault.deposit(amount)?;

    // Transfer statistics
    destination_vault.total_deposits = destination_vault.total_deposits
        .checked_add(source_vault.total_deposits)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    destination_vault.total_withdrawals = destination_vault.total_withdrawals
        .checked_add(source_vault.total_withdrawals)
        .ok_or(ErrorCode::ArithmeticOverflow)?;

    // Deactivate source vault
    source_vault.deactivate()?;

    Ok(())
}

/// Copy metadata from source to destination vault
fn copy_vault_metadata(
    source_metadata: &UserVaultMetadata,
    destination_metadata: &mut UserVaultMetadata,
) -> Result<()> {
    // Copy basic info
    destination_metadata.update_basic_info(
        Some(source_metadata.name.clone()),
        Some(source_metadata.description.clone()),
        Some(source_metadata.category.clone()),
    )?;

    // Copy display preferences
    destination_metadata.update_display_preferences(
        Some(source_metadata.is_visible),
        Some(source_metadata.is_pinned),
        Some(source_metadata.color_code.clone()),
        Some(source_metadata.icon_id.clone()),
    )?;

    // Copy privacy settings
    destination_metadata.update_privacy_settings(
        Some(source_metadata.privacy_level),
    )?;

    // Copy automation settings
    destination_metadata.update_automation_settings(
        Some(source_metadata.auto_deposit_enabled),
        Some(source_metadata.auto_withdraw_enabled),
        Some(source_metadata.max_balance_limit),
        Some(source_metadata.min_balance_threshold),
    )?;

    // Copy notification preferences
    destination_metadata.update_notification_preferences(
        source_metadata.notification_preferences.clone(),
    )?;

    // Copy tags
    for tag in &source_metadata.tags {
        destination_metadata.add_tag(tag.clone())?;
    }

    Ok(())
}

/// Context for migrating user vault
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