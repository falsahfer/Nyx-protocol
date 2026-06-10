use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint, Transfer, transfer};
use crate::accounts::{UserVault, UserVaultRegistry, UserVaultMetadata, UserIdentity};
use crate::state::{UserVaultPDA, PDAValidator};
use crate::errors::ErrorCode;

/// Initialize a new user-specific vault PDA
/// This creates a private vault for a specific user and token combination
pub fn initialize_user_vault(
    ctx: Context<InitializeUserVault>,
    name: String,
    description: String,
) -> Result<()> {
    let user_vault = &mut ctx.accounts.user_vault;
    let registry = &mut ctx.accounts.registry;
    let metadata = &mut ctx.accounts.metadata;
    let identity = &mut ctx.accounts.identity;
    let user = &ctx.accounts.user;
    let token_mint = &ctx.accounts.token_mint;
    let system_program = &ctx.accounts.system_program;
    let token_program = &ctx.accounts.token_program;
    let rent = &ctx.accounts.rent;

    // Validate inputs
    require!(name.len() <= 50, ErrorCode::NameTooLong);
    require!(description.len() <= 200, ErrorCode::DescriptionTooLong);

    // Check if user already has a vault for this token
    require!(
        !registry.has_user_vault_for_token(user.key, token_mint.key),
        ErrorCode::VaultAlreadyExists
    );

    // Validate PDAs
    let user_vault_bump = PDAValidator::validate_user_vault(
        &ctx.program_id(),
        &user_vault.key(),
        user.key,
        token_mint.key,
    )?;
    
    let registry_bump = PDAValidator::validate_user_vault_registry(
        &ctx.program_id(),
        &registry.key(),
    )?;
    
    let metadata_bump = PDAValidator::validate_user_vault_metadata(
        &ctx.program_id(),
        &metadata.key(),
        &user_vault.key(),
    )?;
    
    let identity_bump = PDAValidator::validate_user_identity(
        &ctx.program_id(),
        &identity.key(),
        user.key,
    )?;

    // Initialize user vault
    user_vault.initialize(
        user.key(),
        token_mint.key(),
        user_vault_bump,
    )?;

    // Register vault in registry
    let vault_id = registry.register_vault(
        user.key(),
        token_mint.key(),
        user_vault.key(),
    )?;

    // Initialize metadata
    metadata.initialize(
        user_vault.key(),
        user.key(),
        name,
        description,
        metadata_bump,
    )?;

    // Update user identity
    identity.increment_vault_count()?;

    // Set metadata reference in vault
    user_vault.set_metadata_pda(metadata.key())?;

    // Create vault token account if it doesn't exist
    let vault_authority = UserVaultPDA::derive_user_vault_authority(
        &ctx.program_id(),
        &user_vault.key(),
    ).0;

    let (vault_token_account, vault_token_bump) = UserVaultPDA::derive_user_vault_token_account(
        &ctx.program_id(),
        &user_vault.key(),
        token_mint.key(),
    );

    // Initialize vault token account
    let cpi_accounts = anchor_spl::token::InitializeAccount {
        token_program: token_program.to_account_info(),
        token: token_mint.to_account_info(),
        account: ctx.accounts.vault_token_account.to_account_info(),
        mint: token_mint.to_account_info(),
        authority: ctx.accounts.vault_authority.to_account_info(),
        rent: rent.to_account_info(),
        system_program: system_program.to_account_info(),
    };

    let cpi_ctx = CpiContext::new(
        token_program.to_account_info(),
        cpi_accounts,
    );

    anchor_spl::token::initialize_account(cpi_ctx)?;

    msg!("User vault initialized successfully");
    msg!("Vault ID: {}", vault_id);
    msg!("User: {}", user.key());
    msg!("Token: {}", token_mint.key());
    msg!("Vault PDA: {}", user_vault.key());

    Ok(())
}

/// Context for initializing a user vault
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
pub fn initialize_user_vault_registry(
    ctx: Context<InitializeUserVaultRegistry>,
    max_vaults: u64,
) -> Result<()> {
    let registry = &mut ctx.accounts.registry;
    let authority = &ctx.accounts.authority;

    // Validate inputs
    require!(max_vaults > 0 && max_vaults <= 100000, ErrorCode::InvalidMaxVaults);

    // Initialize registry
    registry.initialize(
        authority.key(),
        ctx.bumps.registry,
        max_vaults,
    )?;

    msg!("User vault registry initialized");
    msg!("Authority: {}", authority.key());
    msg!("Max vaults: {}", max_vaults);

    Ok(())
}

/// Context for initializing user vault registry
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
pub fn initialize_user_identity(
    ctx: Context<InitializeUserIdentity>,
    additional_data: Option<Vec<u8>>,
) -> Result<()> {
    let identity = &mut ctx.accounts.identity;
    let user = &ctx.accounts.user;

    // Generate identity hash
    let clock = Clock::get()?;
    let identity_hash = UserIdentity::generate_identity_hash(
        user.key,
        clock.unix_timestamp,
        additional_data.as_deref(),
    );

    // Initialize identity
    identity.initialize(
        user.key(),
        identity_hash,
        ctx.bumps.identity,
    )?;

    msg!("User identity initialized");
    msg!("User: {}", user.key());
    msg!("Identity hash: {:?}", identity_hash);

    Ok(())
}

/// Context for initializing user identity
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