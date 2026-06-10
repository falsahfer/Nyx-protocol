use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Represents a supported token that can be wrapped in privacy
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct SupportedToken {
    /// The mint address of the underlying token (SOL mint or USDC mint)
    pub underlying_mint: Pubkey,
    
    /// The mint address of the privacy token (pSOL mint or pUSDC mint)
    pub privacy_mint: Pubkey,
    
    /// The vault that holds the underlying tokens
    pub vault: Pubkey,
    
    /// Whether this token is enabled for wrapping
    pub is_enabled: bool,
    
    /// The decimals of the token
    pub decimals: u8,
    
    /// Token symbol for identification
    pub symbol: [u8; 8], // e.g., "SOL\0\0\0\0\0" or "USDC\0\0\0\0"
    
    /// Fee basis points for deposits (can be different per token)
    pub deposit_fee_basis_points: u16,
}

/// Individual token vault state
#[account]
pub struct TokenVaultState {
    /// The underlying token mint (SOL mint or USDC mint)
    pub underlying_mint: Pubkey,
    
    /// The privacy token mint (pSOL mint or pUSDC mint)
    pub privacy_mint: Pubkey,
    
    /// Total balance of underlying tokens in this vault
    pub underlying_balance: u64,
    
    /// Total supply of privacy tokens minted
    pub privacy_token_supply: u64,
    
    /// Whether this vault is initialized
    pub is_initialized: bool,
    
    /// The authority that can manage this vault
    pub authority: Pubkey,
    
    /// Fee configuration for this token
    pub deposit_fee_basis_points: u16,
    
    /// Token symbol
    pub symbol: [u8; 8],
    
    /// Token decimals
    pub decimals: u8,
    
    /// 🔒 SECURITY FIX: Add integrity tracking
    pub last_integrity_check: i64,
    
    /// 🔒 SECURITY FIX: Emergency mode flag
    pub emergency_mode: bool,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 54], // Reduced to accommodate new fields
}

impl TokenVaultState {
    pub const SPACE: usize = 8 + // discriminator
        32 + // underlying_mint
        32 + // privacy_mint
        8 + // underlying_balance
        8 + // privacy_token_supply
        1 + // is_initialized
        32 + // authority
        2 + // deposit_fee_basis_points
        8 + // symbol
        1 + // decimals
        8 + // last_integrity_check
        1 + // emergency_mode
        54; // reserved
        
    /// 🔒 SECURITY FIX: Verify token vault integrity
    pub fn verify_vault_integrity(&self, vault_account: &AccountInfo) -> Result<()> {
        // Check if emergency mode is active
        require!(!self.emergency_mode, ErrorCode::SuspiciousActivityDetected);
        
        // Verify underlying balance is reasonable
        require!(
            self.underlying_balance <= 1_000_000_000_000_000, // 1M tokens max
            ErrorCode::VaultIntegrityViolation
        );
        
        // Verify supply matches balance (1:1 backing)
        require!(
            self.privacy_token_supply == self.underlying_balance,
            ErrorCode::VaultIntegrityViolation
        );
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Safe vault balance update with integrity check
    pub fn update_vault_balance(&mut self, vault_account: &AccountInfo, new_balance: u64, new_supply: u64) -> Result<()> {
        // Verify integrity before update
        self.verify_vault_integrity(vault_account)?;
        
        // Update balances
        self.underlying_balance = new_balance;
        self.privacy_token_supply = new_supply;
        
        // Update integrity check timestamp
        self.last_integrity_check = Clock::get()?.unix_timestamp;
        
        // Verify integrity after update
        self.verify_vault_integrity(vault_account)?;
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Safe vault balance increase
    pub fn increase_vault_balance(&mut self, vault_account: &AccountInfo, amount: u64) -> Result<()> {
        let new_balance = self.underlying_balance
            .checked_add(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        let new_supply = self.privacy_token_supply
            .checked_add(amount)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
        
        self.update_vault_balance(vault_account, new_balance, new_supply)
    }
    
    /// 🔒 SECURITY FIX: Safe vault balance decrease
    pub fn decrease_vault_balance(&mut self, vault_account: &AccountInfo, amount: u64) -> Result<()> {
        let new_balance = self.underlying_balance
            .checked_sub(amount)
            .ok_or(ErrorCode::InsufficientBalance)?;
        let new_supply = self.privacy_token_supply
            .checked_sub(amount)
            .ok_or(ErrorCode::InsufficientBalance)?;
        
        self.update_vault_balance(vault_account, new_balance, new_supply)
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
        
    /// Calculate deposit fee for this token
    pub fn calculate_deposit_fee(&self, amount: u64) -> Result<u64> {
        let fee_basis_points = self.deposit_fee_basis_points as u128;
        let amount_u128 = amount as u128;
        
        let fee_u128 = amount_u128
            .checked_mul(fee_basis_points)
            .ok_or(ErrorCode::ArithmeticOverflow)?
            .checked_div(10_000)
            .ok_or(ErrorCode::ArithmeticOverflow)?;
            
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
    
    /// 🔒 SECURITY FIX: Emergency circuit breaker
    pub fn trigger_emergency_mode(&mut self) -> Result<()> {
        self.emergency_mode = true;
        msg!("EMERGENCY MODE ACTIVATED - All token vault operations suspended");
        Ok(())
    }
}