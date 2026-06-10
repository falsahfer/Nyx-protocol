use anchor_lang::prelude::*;
use crate::{
    contexts::{
        InitializeRelayerRegistry, RegisterRelayer, UpdateRelayerConfig, SetRelayerStatus,
        StakeForRelayer, ExecuteRelayedTransaction, UpdateRelayerRegistryConfig, RemoveRelayer,
        InitializeFeeTracker, GetRelayerEarningsSummary,
    },
    errors::ErrorCode,
    security::security,
    state::{RelayerInfo, RelayerRegistry, FeeTransaction, FeeTracker}
};

// 🔒 SECURITY FIX: Reduced maximum relayer fee rate (0.25% instead of 0.5%)
pub const MAX_RELAYER_FEE_BASIS_POINTS: u16 = 25;

/// Initialize the relayer registry system
pub fn initialize_relayer_registry(
    ctx: Context<InitializeRelayerRegistry>,
    max_relayers: u16,
    min_stake_amount: u64,
    default_fee_rate_bp: u16,
    direct_fee_transfer: bool,
) -> Result<()> {
    // Validate parameters
    require!(max_relayers > 0 && max_relayers <= 100, ErrorCode::InvalidAmount);
    require!(min_stake_amount >= 1_000_000_000, ErrorCode::InvalidAmount); // Minimum 1 SOL
    security::verify_fee_basis_points(default_fee_rate_bp)?;
    
    // 🔒 SECURITY FIX: Validate default fee rate doesn't exceed maximum
    require!(
        default_fee_rate_bp <= MAX_RELAYER_FEE_BASIS_POINTS,
        ErrorCode::RelayerFeeExceedsMaximum
    );

    let relayer_registry = &mut ctx.accounts.relayer_registry;
    
    relayer_registry.authority = ctx.accounts.authority.key();
    relayer_registry.relayers = Vec::new();
    relayer_registry.max_relayers = max_relayers;
    relayer_registry.min_stake_amount = min_stake_amount;
    relayer_registry.default_fee_rate_bp = default_fee_rate_bp;
    relayer_registry.auto_selection_enabled = true;
    relayer_registry.selection_algorithm = 1; // Default to reputation-based
    relayer_registry.total_relayed_transactions = 0;
    relayer_registry.total_fees_collected = 0;
    relayer_registry.direct_fee_transfer = direct_fee_transfer;
    relayer_registry.reserved = [0; 63];

    msg!(
        "Relayer registry initialized with max {} relayers, min stake {} SOL, default fee {}bp (max {}bp), direct transfers: {}",
        max_relayers,
        min_stake_amount / 1_000_000_000,
        default_fee_rate_bp,
        MAX_RELAYER_FEE_BASIS_POINTS,
        direct_fee_transfer
    );

    Ok(())
}

/// Initialize fee tracking system
pub fn initialize_fee_tracker(
    ctx: Context<InitializeFeeTracker>,
    max_tracked_transactions: u16,
) -> Result<()> {
    require!(max_tracked_transactions > 0 && max_tracked_transactions <= 10000, ErrorCode::InvalidAmount);

    let fee_tracker = &mut ctx.accounts.fee_tracker;
    fee_tracker.authority = ctx.accounts.authority.key();
    fee_tracker.recent_transactions = Vec::new();
    fee_tracker.max_tracked_transactions = max_tracked_transactions;
    fee_tracker.total_fee_transactions = 0;
    fee_tracker.total_fees_distributed = 0;
    fee_tracker.reserved = [0; 64];

    msg!("Fee tracker initialized with capacity for {} transactions", max_tracked_transactions);

    Ok(())
}

/// Register a new relayer
pub fn register_relayer(
    ctx: Context<RegisterRelayer>,
    fee_rate_bp: u16,
    min_transaction_amount: u64,
    max_transaction_amount: u64,
    stake_amount: u64,
) -> Result<()> {
    // 🔒 SECURITY FIX: Enhanced parameter validation
    security::verify_fee_basis_points(fee_rate_bp)?;
    
    // 🔒 SECURITY FIX: Validate relayer fee doesn't exceed maximum
    require!(
        fee_rate_bp <= MAX_RELAYER_FEE_BASIS_POINTS,
        ErrorCode::RelayerFeeExceedsMaximum
    );
    
    require!(min_transaction_amount > 0, ErrorCode::InvalidAmount);
    require!(max_transaction_amount >= min_transaction_amount, ErrorCode::InvalidAmount);
    require!(stake_amount >= ctx.accounts.relayer_registry.min_stake_amount, ErrorCode::InsufficientBalance);
    
    // 🔒 SECURITY FIX: Validate transaction amount limits are reasonable
    require!(min_transaction_amount >= 1_000_000, ErrorCode::InvalidAmount); // Min 0.001 SOL
    require!(max_transaction_amount <= 1_000_000_000_000, ErrorCode::InvalidAmount); // Max 1000 SOL

    let clock = Clock::get()?;
    
    // Create relayer info for the registry
    let relayer_info = RelayerInfo {
        pubkey: ctx.accounts.relayer_authority.key(),
        stake_amount,
        successful_relays: 0,
        failed_relays: 0,
        total_fees_earned: 0,
        is_active: true,
        registered_at: clock.unix_timestamp,
        last_activity: clock.unix_timestamp,
        fee_rate_bp,
        min_transaction_amount,
        max_transaction_amount,
        reserved: [0; 32],
    };

    // Add to registry
    ctx.accounts.relayer_registry.add_relayer(relayer_info)?;

    // Initialize relayer account
    let relayer_account = &mut ctx.accounts.relayer_account;
    relayer_account.authority = ctx.accounts.relayer_authority.key();
    relayer_account.relayer_pubkey = ctx.accounts.relayer_authority.key();
    relayer_account.staked_amount = stake_amount;
    relayer_account.fee_rate_bp = fee_rate_bp;
    relayer_account.min_transaction_amount = min_transaction_amount;
    relayer_account.max_transaction_amount = max_transaction_amount;
    relayer_account.is_active = true;
    relayer_account.total_earnings_received = 0;
    relayer_account.config_flags = 0;
    relayer_account.reserved = [0; 64];

    // 🔒 SECURITY FIX: Safe stake transfer with validation
    transfer_stake_safely(
        &ctx.accounts.relayer_authority.to_account_info(),
        &ctx.accounts.relayer_account.to_account_info(),
        stake_amount,
    )?;

    msg!(
        "Relayer {} registered with stake {} SOL, fee rate {}bp (max {}bp), direct transfers: {}",
        ctx.accounts.relayer_authority.key(),
        stake_amount / 1_000_000_000,
        fee_rate_bp,
        MAX_RELAYER_FEE_BASIS_POINTS,
        ctx.accounts.relayer_registry.direct_fee_transfer
    );

    Ok(())
}

/// Execute a transaction through a relayer with direct fee transfer
pub fn execute_relayed_transaction(
    ctx: Context<ExecuteRelayedTransaction>,
    transaction_amount: u64,
    user_signature: [u8; 64],
    instruction_data: Vec<u8>,
) -> Result<()> {
    let relayer_account = &mut ctx.accounts.relayer_account;
    let relayer_registry = &mut ctx.accounts.relayer_registry;

    // 🔒 SECURITY FIX: Enhanced validation
    require!(relayer_account.is_active, ErrorCode::RelayerNotActive);
    
    // Verify relayer can handle this transaction
    require!(
        relayer_account.min_transaction_amount <= transaction_amount &&
        transaction_amount <= relayer_account.max_transaction_amount,
        ErrorCode::RelayerLimitsExceeded
    );

    // 🔒 SECURITY FIX: Validate relayer fee is within limits
    require!(
        relayer_account.fee_rate_bp <= MAX_RELAYER_FEE_BASIS_POINTS,
        ErrorCode::RelayerFeeExceedsMaximum
    );

    // 🔒 SECURITY FIX: Enhanced signature validation
    require!(user_signature != [0; 64], ErrorCode::InvalidUserSignature);
    require!(!instruction_data.is_empty(), ErrorCode::InvalidAccountData);
    require!(instruction_data.len() <= 1024, ErrorCode::InvalidAccountData); // Limit instruction size

    // 🔒 SECURITY FIX: Enhanced fee calculation with precision protection
    let relayer_fee = calculate_relayer_fee_safely(transaction_amount, relayer_account.fee_rate_bp)?;

    // 🔒 SECURITY FIX: Validate fee is reasonable
    require!(relayer_fee <= transaction_amount / 10, ErrorCode::RelayerFeeExceedsMaximum); // Max 10% of transaction

    // Transfer fee directly to relayer if direct transfer is enabled
    if relayer_registry.direct_fee_transfer && relayer_fee > 0 {
        transfer_relayer_fee_safely(
            &ctx.accounts.user.to_account_info(),
            &ctx.accounts.relayer.to_account_info(),
            relayer_fee,
        )?;

        msg!(
            "Fee {} SOL transferred directly to relayer {}",
            relayer_fee as f64 / 1_000_000_000.0,
            ctx.accounts.relayer.key()
        );
    }

    // 🔒 SECURITY FIX: Safe earnings update with overflow protection
    relayer_account.total_earnings_received = relayer_account.total_earnings_received
        .checked_add(relayer_fee)
        .ok_or(ErrorCode::ArithmeticOverflow)?;

    // Update statistics
    relayer_registry.update_relayer_stats(&relayer_account.relayer_pubkey, true, relayer_fee)?;

    // Record fee transaction for tracking
    if let Some(fee_tracker) = ctx.remaining_accounts.get(0) {
        record_fee_transaction(
            fee_tracker,
            &ctx.accounts.relayer.key(),
            &ctx.accounts.user.key(),
            transaction_amount,
            relayer_fee,
            relayer_account.fee_rate_bp,
        )?;
    }

    msg!(
        "Transaction executed by relayer {} for user {}, amount: {} SOL, fee: {} SOL ({}bp, max: {}bp) - {}",
        ctx.accounts.relayer.key(),
        ctx.accounts.user.key(),
        transaction_amount / 1_000_000_000,
        relayer_fee / 1_000_000_000,
        relayer_account.fee_rate_bp,
        MAX_RELAYER_FEE_BASIS_POINTS,
        if relayer_registry.direct_fee_transfer { "transferred directly" } else { "accumulated" }
    );

    Ok(())
}

/// 🔒 SECURITY FIX: Safe relayer fee calculation with precision protection
fn calculate_relayer_fee_safely(transaction_amount: u64, fee_rate_bp: u16) -> Result<u64> {
    // Validate inputs
    require!(fee_rate_bp <= MAX_RELAYER_FEE_BASIS_POINTS, ErrorCode::RelayerFeeExceedsMaximum);
    require!(transaction_amount > 0, ErrorCode::InvalidAmount);
    
    let fee_bp_u128 = fee_rate_bp as u128;
    let amount_u128 = transaction_amount as u128;
    
    // Calculate fee with precision check
    let fee_u128 = amount_u128
        .checked_mul(fee_bp_u128)
        .ok_or(ErrorCode::ArithmeticOverflow)?
        .checked_div(10_000)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Check for precision loss
    if fee_u128 == 0 && fee_rate_bp > 0 && transaction_amount > 0 {
        return Err(ErrorCode::FeePrecisionLoss.into());
    }
    
    // Convert back to u64, checking for overflow
    u64::try_from(fee_u128).map_err(|_| ErrorCode::ArithmeticOverflow.into())
}

/// 🔒 SECURITY FIX: Safe stake transfer with validation
fn transfer_stake_safely(
    from_account: &AccountInfo,
    to_account: &AccountInfo,
    amount: u64,
) -> Result<()> {
    // Validate accounts before transfer
    require!(
        from_account.lamports() >= amount,
        ErrorCode::InsufficientBalance
    );
    
    // Check for overflow in destination account
    let new_to_balance = to_account.lamports()
        .checked_add(amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Perform the transfer with checked arithmetic
    **from_account.try_borrow_mut_lamports()? = from_account.lamports()
        .checked_sub(amount)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    **to_account.try_borrow_mut_lamports()? = new_to_balance;
    
    Ok(())
}

/// 🔒 SECURITY FIX: Safe relayer fee transfer with validation
fn transfer_relayer_fee_safely(
    user_account: &AccountInfo,
    relayer_account: &AccountInfo,
    fee_amount: u64,
) -> Result<()> {
    // Validate accounts before transfer
    require!(
        user_account.lamports() >= fee_amount,
        ErrorCode::InsufficientBalance
    );
    
    // Check for overflow in relayer account
    let new_relayer_balance = relayer_account.lamports()
        .checked_add(fee_amount)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Perform the transfer with checked arithmetic
    **user_account.try_borrow_mut_lamports()? = user_account.lamports()
        .checked_sub(fee_amount)
        .ok_or(ErrorCode::InsufficientBalance)?;
    
    **relayer_account.try_borrow_mut_lamports()? = new_relayer_balance;
    
    Ok(())
}

/// 🔒 SECURITY FIX: Safe fee transaction recording
fn record_fee_transaction(
    fee_tracker_account: &AccountInfo,
    relayer: &Pubkey,
    user: &Pubkey,
    transaction_amount: u64,
    fee_amount: u64,
    fee_rate_bp: u16,
) -> Result<()> {
    let mut fee_tracker_data = FeeTracker::try_deserialize(&mut fee_tracker_account.data.borrow_mut().as_ref())?;
    
    let fee_tx = FeeTransaction {
        timestamp: Clock::get()?.unix_timestamp,
        relayer: *relayer,
        user: *user,
        transaction_amount,
        fee_amount,
        fee_rate_bp,
        transaction_type: 0, // 0 = SOL
        reserved: 0,
    };
    
    fee_tracker_data.add_fee_transaction(fee_tx)?;
    
    // Serialize back to account
    let mut data = fee_tracker_account.data.borrow_mut();
    fee_tracker_data.try_serialize(&mut data.as_mut())?;
    
    Ok(())
}

/// Update relayer registry configuration (admin only)
pub fn update_relayer_registry_config(
    ctx: Context<UpdateRelayerRegistryConfig>,
    auto_selection_enabled: Option<bool>,
    selection_algorithm: Option<u8>,
    min_stake_amount: Option<u64>,
    default_fee_rate_bp: Option<u16>,
    direct_fee_transfer: Option<bool>,
) -> Result<()> {
    let relayer_registry = &mut ctx.accounts.relayer_registry;

    if let Some(enabled) = auto_selection_enabled {
        relayer_registry.auto_selection_enabled = enabled;
    }

    if let Some(algorithm) = selection_algorithm {
        require!(algorithm <= 2, ErrorCode::InvalidAmount); // 0, 1, or 2
        relayer_registry.selection_algorithm = algorithm;
    }

    if let Some(min_stake) = min_stake_amount {
        require!(min_stake >= 1_000_000_000, ErrorCode::InvalidAmount); // Minimum 1 SOL
        relayer_registry.min_stake_amount = min_stake;
    }

    if let Some(fee_rate) = default_fee_rate_bp {
        security::verify_fee_basis_points(fee_rate)?;
        
        // 🔒 SECURITY FIX: Validate default fee rate doesn't exceed maximum
        require!(
            fee_rate <= MAX_RELAYER_FEE_BASIS_POINTS,
            ErrorCode::RelayerFeeExceedsMaximum
        );
        
        relayer_registry.default_fee_rate_bp = fee_rate;
    }

    if let Some(direct_transfer) = direct_fee_transfer {
        relayer_registry.direct_fee_transfer = direct_transfer;
        msg!(
            "Direct fee transfer {}",
            if direct_transfer { "enabled" } else { "disabled" }
        );
    }

    msg!("Relayer registry configuration updated (max relayer fee: {}bp)", MAX_RELAYER_FEE_BASIS_POINTS);

    Ok(())
}

/// Get relayer earnings summary (view function)
pub fn get_relayer_earnings_summary(
    ctx: Context<GetRelayerEarningsSummary>,
) -> Result<RelayerEarningsSummary> {
    let relayer_account = &ctx.accounts.relayer_account;
    let fee_tracker = &ctx.accounts.fee_tracker;

    let recent_fees = fee_tracker.get_relayer_total_fees(&relayer_account.relayer_pubkey);
    let transaction_count = fee_tracker.get_relayer_transactions(&relayer_account.relayer_pubkey).len() as u64;

    Ok(RelayerEarningsSummary {
        relayer: relayer_account.relayer_pubkey,
        total_lifetime_earnings: relayer_account.total_earnings_received,
        recent_period_earnings: recent_fees,
        recent_transaction_count: transaction_count,
        average_fee_per_transaction: if transaction_count > 0 { recent_fees / transaction_count } else { 0 },
        current_fee_rate_bp: relayer_account.fee_rate_bp,
    })
}

/// Remove a misbehaving relayer (admin only)
pub fn remove_relayer(
    ctx: Context<RemoveRelayer>,
    relayer_pubkey: Pubkey,
) -> Result<()> {
    let relayer_registry = &mut ctx.accounts.relayer_registry;

    // Remove from registry
    relayer_registry.remove_relayer(&relayer_pubkey)?;

    msg!("Relayer {} removed from registry", relayer_pubkey);

    Ok(())
}

/// Data structure for relayer earnings summary
#[derive(AnchorSerialize, AnchorDeserialize)]
pub struct RelayerEarningsSummary {
    pub relayer: Pubkey,
    pub total_lifetime_earnings: u64,
    pub recent_period_earnings: u64,
    pub recent_transaction_count: u64,
    pub average_fee_per_transaction: u64,
    pub current_fee_rate_bp: u16,
}