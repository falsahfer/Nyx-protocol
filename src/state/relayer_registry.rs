// Enhanced relayer registry with fee enforcement
use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Maximum fee any relayer can charge (0.5% = 50 basis points)
pub const GLOBAL_MAX_RELAYER_FEE_BP: u16 = 50;

/// Relayer registration and fee management
#[account]
pub struct RelayerFeeRegistry {
    /// Program authority that can manage relayers
    pub authority: Pubkey,
    
    /// Maximum number of registered relayers
    pub max_relayers: u16,
    
    /// Current number of registered relayers
    pub relayer_count: u16,
    
    /// Global maximum fee basis points
    pub max_fee_basis_points: u16,
    
    /// Whether fee enforcement is enabled
    pub fee_enforcement_enabled: bool,
    
    /// Minimum stake required to become a relayer
    pub min_stake_amount: u64,
    
    /// Reserved space for future upgrades
    pub reserved: [u8; 64],
}

/// Individual relayer information
#[account]
pub struct RegisteredRelayer {
    /// Relayer's public key
    pub relayer_pubkey: Pubkey,
    
    /// Maximum fee this relayer can charge (basis points)
    pub max_fee_basis_points: u16,
    
    /// Minimum transaction amount this relayer accepts
    pub min_transaction_amount: u64,
    
    /// Maximum transaction amount this relayer accepts
    pub max_transaction_amount: u64,
    
    /// Amount staked by this relayer
    pub stake_amount: u64,
    
    /// Whether this relayer is currently active
    pub is_active: bool,
    
    /// Total transactions processed
    pub total_transactions: u64,
    
    /// Total fees collected
    pub total_fees_collected: u64,
    
    /// Reputation score (0-100)
    pub reputation_score: u8,
    
    /// Registration timestamp
    pub registered_at: i64,
    
    /// Last activity timestamp
    pub last_activity: i64,
    
    /// Reserved space
    pub reserved: [u8; 32],
}

impl RelayerFeeRegistry {
    pub const SPACE: usize = 8 + 32 + 2 + 2 + 2 + 1 + 8 + 64;
    
    /// Initialize relayer registry with fee caps
    pub fn initialize(
        &mut self,
        authority: Pubkey,
        max_relayers: u16,
        max_fee_basis_points: u16,
    ) -> Result<()> {
        // Ensure max fee doesn't exceed global limit
        require!(
            max_fee_basis_points <= GLOBAL_MAX_RELAYER_FEE_BP,
            ErrorCode::FeeExceedsGlobalMaximum
        );
        
        self.authority = authority;
        self.max_relayers = max_relayers;
        self.relayer_count = 0;
        self.max_fee_basis_points = max_fee_basis_points;
        self.fee_enforcement_enabled = true;
        self.min_stake_amount = 100_000_000; // 0.1 SOL minimum stake
        
        msg!("Relayer registry initialized with max fee: {} basis points", max_fee_basis_points);
        Ok(())
    }
    
    /// Validate if a relayer can charge a specific fee
    pub fn validate_relayer_fee(
        &self,
        relayer_pubkey: &Pubkey,
        transaction_amount: u64,
        proposed_fee: u64,
    ) -> Result<()> {
        if !self.fee_enforcement_enabled {
            return Ok(());
        }
        
        // Calculate proposed fee basis points
        let fee_basis_points = if transaction_amount > 0 {
            ((proposed_fee as u128 * 10_000) / transaction_amount as u128) as u16
        } else {
            0
        };
        
        // Check against global maximum
        require!(
            fee_basis_points <= self.max_fee_basis_points,
            ErrorCode::RelayerFeeExceedsMaximum
        );
        
        msg!(
            "Relayer fee validated: {} basis points (max: {})",
            fee_basis_points,
            self.max_fee_basis_points
        );
        
        Ok(())
    }
}

impl RegisteredRelayer {
    pub const SPACE: usize = 8 + 32 + 2 + 8 + 8 + 8 + 1 + 8 + 8 + 1 + 8 + 8 + 32;
    
    /// Register a new relayer with fee limits
    pub fn register(
        &mut self,
        relayer_pubkey: Pubkey,
        max_fee_basis_points: u16,
        min_transaction_amount: u64,
        max_transaction_amount: u64,
        stake_amount: u64,
    ) -> Result<()> {
        // Ensure fee doesn't exceed global limit
        require!(
            max_fee_basis_points <= GLOBAL_MAX_RELAYER_FEE_BP,
            ErrorCode::FeeExceedsGlobalMaximum
        );
        
        self.relayer_pubkey = relayer_pubkey;
        self.max_fee_basis_points = max_fee_basis_points;
        self.min_transaction_amount = min_transaction_amount;
        self.max_transaction_amount = max_transaction_amount;
        self.stake_amount = stake_amount;
        self.is_active = true;
        self.total_transactions = 0;
        self.total_fees_collected = 0;
        self.reputation_score = 50; // Start with neutral reputation
        self.registered_at = Clock::get()?.unix_timestamp;
        self.last_activity = Clock::get()?.unix_timestamp;
        
        msg!(
            "Relayer {} registered with max fee: {} basis points",
            relayer_pubkey,
            max_fee_basis_points
        );
        
        Ok(())
    }
    
    /// Validate if this relayer can charge a specific fee
    pub fn validate_fee(&self, transaction_amount: u64, proposed_fee: u64) -> Result<()> {
        require!(self.is_active, ErrorCode::RelayerNotActive);
        
        // Check transaction amount limits
        require!(
            transaction_amount >= self.min_transaction_amount,
            ErrorCode::TransactionBelowMinimum
        );
        require!(
            transaction_amount <= self.max_transaction_amount,
            ErrorCode::TransactionAboveMaximum
        );
        
        // Calculate and validate fee
        let fee_basis_points = if transaction_amount > 0 {
            ((proposed_fee as u128 * 10_000) / transaction_amount as u128) as u16
        } else {
            0
        };
        
        require!(
            fee_basis_points <= self.max_fee_basis_points,
            ErrorCode::RelayerFeeExceedsMaximum
        );
        
        Ok(())
    }
    
    /// Update relayer statistics after successful transaction
    pub fn update_stats(&mut self, fee_collected: u64) -> Result<()> {
        self.total_transactions = self.total_transactions
            .checked_add(1)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
        self.total_fees_collected = self.total_fees_collected
            .checked_add(fee_collected)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
        self.last_activity = Clock::get()?.unix_timestamp;
        
        // Update reputation based on activity
        if self.total_transactions % 100 == 0 {
            self.reputation_score = std::cmp::min(100, self.reputation_score + 1);
        }
        
        Ok(())
    }
}

/// Instructions for relayer management
pub fn register_relayer(
    ctx: Context<RegisterRelayerAccounts>,
    max_fee_basis_points: u16,
    min_transaction_amount: u64,
    max_transaction_amount: u64,
    stake_amount: u64,
) -> Result<()> {
    let registry = &mut ctx.accounts.relayer_registry;
    let relayer = &mut ctx.accounts.relayer_account;
    
    // Validate registration
    require!(
        registry.relayer_count < registry.max_relayers,
        ErrorCode::MaxRelayersReached
    );
    
    require!(
        stake_amount >= registry.min_stake_amount,
        ErrorCode::InsufficientStake
    );
    
    // Register the relayer
    relayer.register(
        ctx.accounts.relayer_authority.key(),
        max_fee_basis_points,
        min_transaction_amount,
        max_transaction_amount,
        stake_amount,
    )?;
    
    // Update registry count
    registry.relayer_count = registry.relayer_count
        .checked_add(1)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    // Transfer stake to registry (implementation depends on your staking mechanism)
    
    Ok(())
}

/// Validate relayer fee before processing transaction
pub fn validate_relayer_transaction(
    ctx: Context<ValidateRelayerTransaction>,
    transaction_amount: u64,
    relayer_fee: u64,
) -> Result<()> {
    let registry = &ctx.accounts.relayer_registry;
    let relayer = &ctx.accounts.relayer_account;
    
    // Validate at registry level
    registry.validate_relayer_fee(
        &relayer.relayer_pubkey,
        transaction_amount,
        relayer_fee,
    )?;
    
    // Validate at relayer level
    relayer.validate_fee(transaction_amount, relayer_fee)?;
    
    msg!(
        "Relayer fee validation passed: {} lamports on {} lamports transaction",
        relayer_fee,
        transaction_amount
    );
    
    Ok(())
}

#[derive(Accounts)]
pub struct RegisterRelayerAccounts<'info> {
    #[account(mut)]
    pub relayer_registry: Account<'info, RelayerFeeRegistry>,
    
    #[account(
        init,
        payer = relayer_authority,
        space = RegisteredRelayer::SPACE
    )]
    pub relayer_account: Account<'info, RegisteredRelayer>,
    
    #[account(mut)]
    pub relayer_authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ValidateRelayerTransaction<'info> {
    pub relayer_registry: Account<'info, RelayerFeeRegistry>,
    pub relayer_account: Account<'info, RegisteredRelayer>,
}