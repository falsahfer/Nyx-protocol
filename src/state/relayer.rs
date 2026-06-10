use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Relayer information and statistics
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct RelayerInfo {
    /// The relayer's public key
    pub pubkey: Pubkey,
    
    /// Relayer's stake amount (for reputation/selection)
    pub stake_amount: u64,
    
    /// Number of successful transactions relayed
    pub successful_relays: u64,
    
    /// Number of failed transactions
    pub failed_relays: u64,
    
    /// Total fees earned by this relayer (for tracking only)
    pub total_fees_earned: u64,
    
    /// Whether this relayer is currently active
    pub is_active: bool,
    
    /// Timestamp when relayer was registered
    pub registered_at: i64,
    
    /// Last activity timestamp
    pub last_activity: i64,
    
    /// Relayer's fee rate in basis points (e.g., 10 = 0.1%)
    pub fee_rate_bp: u16,
    
    /// Minimum transaction amount this relayer will handle
    pub min_transaction_amount: u64,
    
    /// Maximum transaction amount this relayer will handle
    pub max_transaction_amount: u64,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 32],
}

impl RelayerInfo {
    /// Calculate relayer's success rate as a percentage (0-10000 basis points)
    pub fn success_rate_bp(&self) -> u16 {
        let total_relays = self.successful_relays + self.failed_relays;
        if total_relays == 0 {
            return 10000; // 100% for new relayers
        }
        
        let success_rate = (self.successful_relays * 10000) / total_relays;
        std::cmp::min(success_rate as u16, 10000)
    }
    
    /// Calculate relayer's reputation score (0-10000)
    pub fn reputation_score(&self) -> u16 {
        let success_rate = self.success_rate_bp();
        let activity_bonus = if self.successful_relays > 100 { 500 } else { 0 };
        let stake_bonus = std::cmp::min((self.stake_amount / 1_000_000_000) as u16 * 10, 1000); // Bonus for staking SOL
        
        std::cmp::min(success_rate + activity_bonus + stake_bonus, 10000)
    }
    
    /// Check if relayer can handle a transaction of given amount
    pub fn can_handle_amount(&self, amount: u64) -> bool {
        self.is_active && 
        amount >= self.min_transaction_amount && 
        amount <= self.max_transaction_amount
    }
}

/// Global relayer registry and configuration
#[account]
pub struct RelayerRegistry {
    /// Authority that can manage relayers
    pub authority: Pubkey,
    
    /// List of registered relayers
    pub relayers: Vec<RelayerInfo>,
    
    /// Maximum number of relayers allowed
    pub max_relayers: u16,
    
    /// Minimum stake required to become a relayer
    pub min_stake_amount: u64,
    
    /// Default fee rate for new relayers (basis points)
    pub default_fee_rate_bp: u16,
    
    /// Whether automatic relayer selection is enabled
    pub auto_selection_enabled: bool,
    
    /// Selection algorithm type (0=random, 1=reputation-based, 2=fee-based)
    pub selection_algorithm: u8,
    
    /// Total number of transactions relayed through the system
    pub total_relayed_transactions: u64,
    
    /// Total fees collected by all relayers
    pub total_fees_collected: u64,
    
    /// Whether to send fees directly to relayers (true) or accumulate (false)
    pub direct_fee_transfer: bool,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 63],
}

impl RelayerRegistry {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        4 + // Vec length
        (32 + 8 + 8 + 8 + 8 + 1 + 8 + 8 + 2 + 8 + 8 + 32) * 50 + // space for up to 50 relayers
        2 + // max_relayers
        8 + // min_stake_amount
        2 + // default_fee_rate_bp
        1 + // auto_selection_enabled
        1 + // selection_algorithm
        8 + // total_relayed_transactions
        8 + // total_fees_collected
        1 + // direct_fee_transfer
        63; // reserved
    
    /// Find a relayer by public key
    pub fn find_relayer(&self, pubkey: &Pubkey) -> Option<&RelayerInfo> {
        self.relayers.iter().find(|r| r.pubkey == *pubkey)
    }
    
    /// Find a mutable relayer by public key
    pub fn find_relayer_mut(&mut self, pubkey: &Pubkey) -> Option<&mut RelayerInfo> {
        self.relayers.iter_mut().find(|r| r.pubkey == *pubkey)
    }
    
    /// Add a new relayer
    pub fn add_relayer(&mut self, relayer_info: RelayerInfo) -> Result<()> {
        require!(
            self.relayers.len() < self.max_relayers as usize,
            ErrorCode::RelayerRegistryFull
        );
        
        require!(
            !self.relayers.iter().any(|r| r.pubkey == relayer_info.pubkey),
            ErrorCode::RelayerAlreadyExists
        );
        
        self.relayers.push(relayer_info);
        Ok(())
    }
    
    /// Remove a relayer
    pub fn remove_relayer(&mut self, pubkey: &Pubkey) -> Result<()> {
        if let Some(pos) = self.relayers.iter().position(|r| r.pubkey == *pubkey) {
            self.relayers.remove(pos);
            Ok(())
        } else {
            Err(ErrorCode::RelayerNotRegistered.into())
        }
    }
    
    /// Get active relayers that can handle a specific amount
    pub fn get_eligible_relayers(&self, amount: u64) -> Vec<&RelayerInfo> {
        self.relayers
            .iter()
            .filter(|r| r.can_handle_amount(amount))
            .collect()
    }
    
    /// 🔒 SECURITY FIX: Enhanced relayer selection with better randomness
    pub fn select_relayer(&self, amount: u64, user_preference: Option<u8>) -> Option<&RelayerInfo> {
        let eligible = self.get_eligible_relayers(amount);
        if eligible.is_empty() {
            return None;
        }
        
        let algorithm = user_preference.unwrap_or(self.selection_algorithm);
        
        match algorithm {
            0 => self.select_random_relayer(&eligible),
            1 => self.select_by_reputation(&eligible),
            2 => self.select_by_fee(&eligible),
            _ => self.select_by_reputation(&eligible), // Default to reputation-based
        }
    }
    
    /// 🔒 SECURITY FIX: Improved random selection using multiple entropy sources
    pub(crate) fn select_random_relayer<'a>(&self, eligible: &[&'a RelayerInfo]) -> Option<&'a RelayerInfo> {
        if eligible.is_empty() {
            return None;
        }
        
        // Use multiple entropy sources for better randomness
        let clock = Clock::get().ok()?;
        let slot = clock.slot;
        let timestamp = clock.unix_timestamp;
        
        // Combine multiple sources of entropy
        let entropy = (slot as u64)
            .wrapping_mul(timestamp as u64)
            .wrapping_add(self.total_relayed_transactions);
            
        let index = (entropy as usize) % eligible.len();
        Some(eligible[index])
    }
    
    /// Select relayer with highest reputation
    pub(crate) fn select_by_reputation<'a>(&self, eligible: &[&'a RelayerInfo]) -> Option<&'a RelayerInfo> {
        eligible
            .iter()
            .max_by_key(|r| r.reputation_score())
            .copied()
    }
    
    /// Select relayer with lowest fee
    pub(crate) fn select_by_fee<'a>(&self, eligible: &[&'a RelayerInfo]) -> Option<&'a RelayerInfo> {
        eligible
            .iter()
            .min_by_key(|r| r.fee_rate_bp)
            .copied()
    }
    
    /// 🔒 SECURITY FIX: Safe relayer statistics update with overflow protection
    pub fn update_relayer_stats(&mut self, relayer_pubkey: &Pubkey, success: bool, fee_earned: u64) -> Result<()> {
        // Update aggregate fields outside the per-relayer borrow scope.
        if success {
            self.total_fees_collected = self.total_fees_collected
                .checked_add(fee_earned)
                .ok_or(ErrorCode::ArithmeticOverflow)?;
        }
        if let Some(relayer) = self.find_relayer_mut(relayer_pubkey) {
            if success {
                // 🔒 SECURITY FIX: Use checked arithmetic instead of saturating
                relayer.successful_relays = relayer.successful_relays
                    .checked_add(1)
                    .ok_or(ErrorCode::ArithmeticOverflow)?;

                relayer.total_fees_earned = relayer.total_fees_earned
                    .checked_add(fee_earned)
                    .ok_or(ErrorCode::ArithmeticOverflow)?;
            } else {
                relayer.failed_relays = relayer.failed_relays
                    .checked_add(1)
                    .ok_or(ErrorCode::ArithmeticOverflow)?;
            }
            
            relayer.last_activity = Clock::get()?.unix_timestamp;
            
            self.total_relayed_transactions = self.total_relayed_transactions
                .checked_add(1)
                .ok_or(ErrorCode::ArithmeticOverflow)?;
            
            Ok(())
        } else {
            Err(ErrorCode::RelayerNotRegistered.into())
        }
    }
}

/// Individual relayer configuration and state
#[account]
pub struct RelayerAccount {
    /// The relayer's authority (owner)
    pub authority: Pubkey,
    
    /// Relayer's public key (for identification)
    pub relayer_pubkey: Pubkey,
    
    /// Staked amount for reputation
    pub staked_amount: u64,
    
    /// Relayer's fee rate in basis points
    pub fee_rate_bp: u16,
    
    /// Minimum transaction amount
    pub min_transaction_amount: u64,
    
    /// Maximum transaction amount
    pub max_transaction_amount: u64,
    
    /// Whether this relayer is active
    pub is_active: bool,
    
    /// Total earnings received (for tracking only - not withdrawable balance)
    pub total_earnings_received: u64,
    
    /// Configuration flags
    pub config_flags: u32,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 64],
}

impl RelayerAccount {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        32 + // relayer_pubkey
        8 + // staked_amount
        2 + // fee_rate_bp
        8 + // min_transaction_amount
        8 + // max_transaction_amount
        1 + // is_active
        8 + // total_earnings_received
        4 + // config_flags
        64; // reserved
}

/// Fee transaction record for tracking
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct FeeTransaction {
    /// Transaction timestamp
    pub timestamp: i64,
    
    /// Relayer who received the fee
    pub relayer: Pubkey,
    
    /// User who paid the fee
    pub user: Pubkey,
    
    /// Transaction amount
    pub transaction_amount: u64,
    
    /// Fee amount paid
    pub fee_amount: u64,
    
    /// Fee rate used (basis points)
    pub fee_rate_bp: u16,
    
    /// Transaction type (0=SOL, 1=Token)
    pub transaction_type: u8,
    
    /// Reserved for future use
    pub reserved: u8,
}

/// Fee tracking account for audit trail
#[account]
pub struct FeeTracker {
    /// Authority that can manage this tracker
    pub authority: Pubkey,
    
    /// Recent fee transactions (circular buffer)
    pub recent_transactions: Vec<FeeTransaction>,
    
    /// Maximum number of transactions to track
    pub max_tracked_transactions: u16,
    
    /// Total number of fee transactions processed
    pub total_fee_transactions: u64,
    
    /// Total fees distributed to relayers
    pub total_fees_distributed: u64,
    
    /// Reserved space
    pub reserved: [u8; 64],
}

impl FeeTracker {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        4 + // Vec length
        (8 + 32 + 32 + 8 + 8 + 2 + 1 + 1) * 1000 + // space for 1000 recent transactions
        2 + // max_tracked_transactions
        8 + // total_fee_transactions
        8 + // total_fees_distributed
        64; // reserved
    
    /// 🔒 SECURITY FIX: Safe fee transaction addition with overflow protection
    pub fn add_fee_transaction(&mut self, fee_tx: FeeTransaction) -> Result<()> {
        // If we've reached the maximum, remove the oldest transaction
        if self.recent_transactions.len() >= self.max_tracked_transactions as usize {
            self.recent_transactions.remove(0);
        }
        
        self.recent_transactions.push(fee_tx);
        
        // 🔒 SECURITY FIX: Use checked arithmetic
        self.total_fee_transactions = self.total_fee_transactions
            .checked_add(1)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
        self.total_fees_distributed = self.total_fees_distributed
            .checked_add(fee_tx.fee_amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        Ok(())
    }
    
    /// Get fee transactions for a specific relayer
    pub fn get_relayer_transactions(&self, relayer: &Pubkey) -> Vec<&FeeTransaction> {
        self.recent_transactions
            .iter()
            .filter(|tx| tx.relayer == *relayer)
            .collect()
    }
    
    /// Get total fees earned by a relayer in the tracked period
    pub fn get_relayer_total_fees(&self, relayer: &Pubkey) -> u64 {
        self.recent_transactions
            .iter()
            .filter(|tx| tx.relayer == *relayer)
            .map(|tx| tx.fee_amount)
            .sum()
    }
}