use anchor_lang::prelude::*;
use std::convert::TryFrom;
use crate::errors::ErrorCode;

pub mod authorized_callers;
pub mod rate_limit;
pub mod relayer;
pub mod relayer_helpers;
pub mod relayer_registry;
pub mod token_vault;
pub mod user_vault_pda;

pub use authorized_callers::*;
pub use rate_limit::*;
pub use relayer::*;
pub use relayer_helpers::*;
pub use relayer_registry::*;
pub use token_vault::*;
pub use user_vault_pda::*;

/// Represents the current state of the program
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum ProgramState {
    /// Program is active and all instructions are enabled
    Active,
    /// Program is paused and only admin instructions are enabled
    Paused,
    /// Program is being upgraded and only admin instructions are enabled
    Upgrading,
}

impl Default for ProgramState {
    fn default() -> Self {
        ProgramState::Active
    }
}

/// Represents the authority change state
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct PendingAuthority {
    /// The pubkey of the pending authority
    pub new_authority: Pubkey,
    /// The timestamp when the authority change was proposed
    pub proposed_at: i64,
}

/// Represents a supported token that can be wrapped in privacy
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct SupportedToken {
    /// The mint address of the token
    pub mint: Pubkey,
    
    /// The vault address that holds the token
    pub vault: Pubkey,
    
    /// Whether this token is enabled
    pub is_enabled: bool,
    
    /// The decimals of the token
    pub decimals: u8,
}

#[account]
pub struct PrivacyVaultState {
    /// The total amount of SOL held in the vault
    pub sol_vault_balance: u64,
    
    /// The pSOL mint address (primary token)
    pub mint: Pubkey,
    
    /// Optional auditor public key for compliance
    pub auditor_pubkey: Option<Pubkey>,
    
    /// Whether the vault has been initialized
    pub is_initialized: bool,
    
    /// The authority that can update vault settings
    pub authority: Pubkey,
    
    /// Pending authority change (two-step authority change for security)
    pub pending_authority: Option<PendingAuthority>,
    
    /// Fee in basis points (1/100 of 1%) for deposit operations (0.5%)
    pub deposit_fee_basis_points: u16,
    
    /// Protocol fee recipient wallet
    pub protocol_fee_recipient: Pubkey,
    
    /// Current state of the program (active, paused, upgrading)
    pub program_state: ProgramState,
    
    /// Nonce for preventing replay attacks in ZK proofs
    pub global_nonce: u64,
    
    /// Rate limiting configuration
    pub rate_limit_config: RateLimitConfig,
    
    /// Number of supported tokens
    pub supported_token_count: u8,
    
    /// 🔒 SECURITY FIX: Add integrity tracking
    pub last_integrity_check: i64,
    
    /// 🔒 SECURITY FIX: Emergency circuit breaker
    pub emergency_mode: bool,
    
    /// Reserved space for future extensions
    pub future_extension_space: [u8; 44], // Reduced to accommodate new fields
}

/// Account to store information about additional supported tokens
#[account]
pub struct TokenRegistry {
    /// The authority that can update the registry
    pub authority: Pubkey,
    
    /// Array of supported tokens
    pub supported_tokens: Vec<SupportedToken>,
}

impl PrivacyVaultState {
    pub const SPACE: usize = 8 + // discriminator
        8 + // sol_vault_balance
        32 + // mint
        (1 + 32) + // Option<Pubkey> for auditor_pubkey
        1 + // is_initialized
        32 + // authority
        (1 + 32 + 8) + // Option<PendingAuthority>
        2 + // deposit_fee_basis_points
        32 + // protocol_fee_recipient
        1 + // program_state
        8 + // global_nonce
        (8 + 2 + 8 + 1) + // rate_limit_config
        1 + // supported_token_count
        8 + // last_integrity_check
        1 + // emergency_mode
        44; // future_extension_space
        
    /// 🔒 SECURITY FIX: Verify vault lamports match tracked balance
    pub fn verify_vault_integrity(&self, vault_account: &AccountInfo) -> Result<()> {
        let actual_lamports = vault_account.lamports();
        
        // Vault should have at least the tracked SOL balance
        require!(
            actual_lamports >= self.sol_vault_balance,
            ErrorCode::VaultIntegrityViolation
        );
        
        // Additional check: vault shouldn't have excessive lamports
        // (allows for rent but prevents manipulation)
        let max_allowed = self.sol_vault_balance
            .checked_add(10_000_000) // 0.01 SOL buffer for rent
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
        require!(
            actual_lamports <= max_allowed,
            ErrorCode::VaultIntegrityViolation
        );
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Enhanced vault balance update with integrity check
    pub fn update_vault_balance(&mut self, vault_account: &AccountInfo, new_balance: u64) -> Result<()> {
        // Verify integrity before update
        self.verify_vault_integrity(vault_account)?;
        
        // Update balance
        self.sol_vault_balance = new_balance;
        
        // Update integrity check timestamp
        self.last_integrity_check = Clock::get()?.unix_timestamp;
        
        // Verify integrity after update
        self.verify_vault_integrity(vault_account)?;
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Safe vault balance increase
    pub fn increase_vault_balance(&mut self, vault_account: &AccountInfo, amount: u64) -> Result<()> {
        let new_balance = self.sol_vault_balance
            .checked_add(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        self.update_vault_balance(vault_account, new_balance)
    }
    
    /// 🔒 SECURITY FIX: Safe vault balance decrease
    pub fn decrease_vault_balance(&mut self, vault_account: &AccountInfo, amount: u64) -> Result<()> {
        let new_balance = self.sol_vault_balance
            .checked_sub(amount)
            .ok_or(ErrorCode::InsufficientBalance)?;
        
        self.update_vault_balance(vault_account, new_balance)
    }
    
    /// 🔒 SECURITY FIX: Enhanced timestamp validation
    pub fn verify_timestamp_integrity(&self, timestamp: i64) -> Result<()> {
        let current_time = Clock::get()?.unix_timestamp;
        
        // Check for reasonable timestamp (not too far in past/future)
        let max_drift = 300; // 5 minutes
        
        if timestamp < current_time - max_drift || timestamp > current_time + max_drift {
            return Err(ErrorCode::TimestampManipulation.into());
        }
        
        // Check for timestamp going backwards (potential manipulation)
        if timestamp < self.last_integrity_check {
            return Err(ErrorCode::TimestampManipulation.into());
        }
        
        Ok(())
    }
        
    /// Safely calculate deposit fee using checked arithmetic (0.5%)
    pub fn calculate_deposit_fee(&self, amount: u64) -> Result<u64> {
        let fee_basis_points = self.deposit_fee_basis_points as u128;
        let amount_u128 = amount as u128;
        
        // Calculate fee: amount * fee_basis_points / 10_000
        let fee_u128 = amount_u128
            .checked_mul(fee_basis_points)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(10_000)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
        // Convert back to u64, checking for overflow
        u64::try_from(fee_u128).map_err(|_| ErrorCode::ArithmeticOverflow.into())
    }
    
    /// 🔒 SECURITY FIX: Enhanced fee calculation with precision validation
    pub fn calculate_fee_with_validation(&self, amount: u64, fee_basis_points: u16) -> Result<u64> {
        // Validate fee basis points
        require!(fee_basis_points <= 10_000, ErrorCode::InvalidFeeBasisPoints);
        
        let fee_bp_u128 = fee_basis_points as u128;
        let amount_u128 = amount as u128;
        
        // Calculate fee with precision check
        let fee_u128 = amount_u128
            .checked_mul(fee_bp_u128)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(10_000)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        // Check for precision loss
        let reconstructed = fee_u128
            .checked_mul(10_000)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(fee_bp_u128)
            .unwrap_or(0);
            
        if reconstructed != amount_u128 && fee_u128 > 0 {
            // Significant precision loss detected
            msg!("Warning: Fee calculation precision loss detected");
        }
            
        // Convert back to u64, checking for overflow
        u64::try_from(fee_u128).map_err(|_| ErrorCode::FeePrecisionLoss.into())
    }
    
    /// Check if the program is active and can process user instructions
    pub fn check_active(&self) -> Result<()> {
        // 🔒 SECURITY FIX: Check emergency mode first
        require!(!self.emergency_mode, ErrorCode::SuspiciousActivityDetected);
        
        match self.program_state {
            ProgramState::Active => Ok(()),
            ProgramState::Paused => Err(ErrorCode::ProgramPaused.into()),
            ProgramState::Upgrading => Err(ErrorCode::ProgramUpgrading.into()),
        }
    }
    
    /// 🔒 SECURITY FIX: Enhanced nonce increment with overflow protection
    pub fn increment_nonce(&mut self) -> Result<()> {
        // Check for nonce exhaustion attack
        if self.global_nonce >= u64::MAX - 1000 {
            return Err(ErrorCode::SuspiciousActivityDetected.into());
        }
        
        self.global_nonce = self.global_nonce
            .checked_add(1)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Emergency circuit breaker
    pub fn trigger_emergency_mode(&mut self) -> Result<()> {
        self.emergency_mode = true;
        msg!("EMERGENCY MODE ACTIVATED - All user operations suspended");
        Ok(())
    }
    
    /// Check if rate limiting is enabled and configured
    pub fn is_rate_limiting_enabled(&self) -> bool {
        self.rate_limit_config.enabled
    }
    
    /// Get current rate limit configuration
    pub fn get_rate_limit_config(&self) -> RateLimitConfig {
        self.rate_limit_config
    }
    
    /// Update rate limiting configuration (admin only)
    pub fn update_rate_limit_config(&mut self, config: RateLimitConfig) -> Result<()> {
        self.rate_limit_config = config;
        Ok(())
    }
}

impl TokenRegistry {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        4 + // Vec length
        (32 + 32 + 1 + 1) * 10; // space for up to 10 supported tokens
        
    /// Find a supported token by mint address
    pub fn find_token_by_mint(&self, mint: &Pubkey) -> Option<&SupportedToken> {
        self.supported_tokens.iter().find(|token| token.mint == *mint && token.is_enabled)
    }
    
    /// Check if a token is supported
    pub fn is_token_supported(&self, mint: &Pubkey) -> bool {
        self.find_token_by_mint(mint).is_some()
    }
}

impl Default for RateLimitConfig {
    fn default() -> Self {
        Self {
            min_interval_secs: 1,    // 1 second between transactions
            max_burst: 10,           // 10 transactions per window
            window_secs: 60,         // 1 minute window
            enabled: true,           // Enabled by default
        }
    }
}