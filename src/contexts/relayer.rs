use anchor_lang::prelude::*;
use crate::state::{PrivacyVaultState, RelayerRegistry, RelayerAccount, RelayerInfo, FeeTracker};

/// Initialize the relayer registry
#[derive(Accounts)]
pub struct InitializeRelayerRegistry<'info> {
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
        space = RelayerRegistry::SPACE,
        seeds = [b"relayer_registry"],
        bump
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    pub system_program: Program<'info, System>,
}

/// Initialize fee tracking system
#[derive(Accounts)]
pub struct InitializeFeeTracker<'info> {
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
        space = FeeTracker::SPACE,
        seeds = [b"fee_tracker"],
        bump
    )]
    pub fee_tracker: Account<'info, FeeTracker>,
    
    pub system_program: Program<'info, System>,
}

/// Register a new relayer
#[derive(Accounts)]
pub struct RegisterRelayer<'info> {
    #[account(mut)]
    pub relayer_authority: Signer<'info>,
    
    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    #[account(
        init,
        payer = relayer_authority,
        space = RelayerAccount::SPACE,
        seeds = [b"relayer_account", relayer_authority.key().as_ref()],
        bump
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
    
    pub system_program: Program<'info, System>,
}

/// Update relayer configuration
#[derive(Accounts)]
pub struct UpdateRelayerConfig<'info> {
    #[account(
        constraint = relayer_authority.key() == relayer_account.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub relayer_authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    #[account(
        mut,
        seeds = [b"relayer_account", relayer_authority.key().as_ref()],
        bump,
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
}

/// Deactivate/activate a relayer
#[derive(Accounts)]
pub struct SetRelayerStatus<'info> {
    #[account(
        constraint = relayer_authority.key() == relayer_account.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub relayer_authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    #[account(
        mut,
        seeds = [b"relayer_account", relayer_authority.key().as_ref()],
        bump,
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
}

/// Stake SOL to become a relayer or increase reputation
#[derive(Accounts)]
pub struct StakeForRelayer<'info> {
    #[account(
        mut,
        constraint = relayer_authority.key() == relayer_account.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub relayer_authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"relayer_account", relayer_authority.key().as_ref()],
        bump,
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
    
    #[account(
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    pub system_program: Program<'info, System>,
}

/// Select a relayer for a transaction (automatic selection)
#[derive(Accounts)]
pub struct SelectRelayer<'info> {
    pub user: Signer<'info>,
    
    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
}

/// Execute a transaction through a relayer with direct fee transfer
#[derive(Accounts)]
pub struct ExecuteRelayedTransaction<'info> {
    #[account(mut)]
    pub relayer: Signer<'info>,
    
    #[account(
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    #[account(
        mut,
        seeds = [b"relayer_account", relayer.key().as_ref()],
        bump,
        constraint = relayer_account.is_active @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
    
    /// CHECK: The user account on whose behalf the transaction is being executed
    #[account(mut)]
    pub user: AccountInfo<'info>,
    
    pub system_program: Program<'info, System>,
    
    // Optional fee tracker account can be passed in remaining_accounts
}

/// Get relayer earnings summary
#[derive(Accounts)]
pub struct GetRelayerEarningsSummary<'info> {
    #[account(
        constraint = relayer_authority.key() == relayer_account.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub relayer_authority: Signer<'info>,
    
    #[account(
        seeds = [b"relayer_account", relayer_authority.key().as_ref()],
        bump,
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
    
    #[account(
        seeds = [b"fee_tracker"],
        bump,
    )]
    pub fee_tracker: Account<'info, FeeTracker>,
}

/// Update relayer registry configuration (admin only)
#[derive(Accounts)]
pub struct UpdateRelayerRegistryConfig<'info> {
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
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
}

/// Remove a relayer (admin only, for misbehavior)
#[derive(Accounts)]
pub struct RemoveRelayer<'info> {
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
        mut,
        seeds = [b"relayer_registry"],
        bump,
    )]
    pub relayer_registry: Account<'info, RelayerRegistry>,
    
    #[account(
        mut,
        seeds = [b"relayer_account", relayer_to_remove.key().as_ref()],
        bump,
        close = authority, // Close the account and return rent to authority
    )]
    pub relayer_account: Account<'info, RelayerAccount>,
    
    /// CHECK: The relayer pubkey to remove
    pub relayer_to_remove: AccountInfo<'info>,
    
    pub system_program: Program<'info, System>,
}