// CRITICAL FIX 1: Add vault integrity verification
use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

impl PrivacyVaultState {
    /// Verify vault lamports match tracked balance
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
}

// CRITICAL FIX 2: Enhanced CPI authorization
pub fn handler(
    ctx: Context<CPIUnwrap>,
    amount: u64,
    recipient: Pubkey,
) -> Result<()> {
    // 🔒 SECURITY: Check authorization FIRST
    let calling_program_id = ctx.accounts.calling_program.key();
    require!(
        ctx.accounts.authorized_callers.is_authorized(&calling_program_id),
        ErrorCode::UnauthorizedCaller
    );
    
    // 🔒 SECURITY: Verify vault integrity before any operations
    ctx.accounts.privacy_vault.verify_vault_integrity(
        &ctx.accounts.privacy_vault.to_account_info()
    )?;
    
    // Now proceed with amount validation and other checks
    security::verify_amount(amount)?;
    
    // ... rest of function
}

// CRITICAL FIX 3: Enhanced rate limiting
impl UserRateLimit {
    pub fn update_after_transaction(&mut self, current_timestamp: i64, window_secs: i64) -> Result<()> {
        let time_since_window_start = current_timestamp
            .checked_sub(self.window_start)
            .unwrap_or(window_secs + 1);
            
        if time_since_window_start >= window_secs {
            // Start new window
            self.window_start = current_timestamp;
            self.transaction_count = 1;
        } else {
            // 🔒 SECURITY: Use checked arithmetic instead of saturating
            self.transaction_count = self.transaction_count
                .checked_add(1)
                .ok_or(ErrorCode::RateLimitOverflow)?;
        }
        
        self.last_transaction_timestamp = current_timestamp;
        Ok(())
    }
}

// CRITICAL FIX 4: Add missing error codes
#[error_code]
pub enum ErrorCode {
    // ... existing errors ...
    
    #[msg("Vault integrity violation detected")]
    VaultIntegrityViolation,
    
    #[msg("Rate limit counter overflow")]
    RateLimitOverflow,
    
    #[msg("Confidential transfer validation failed")]
    ConfidentialTransferValidationFailed,
    
    #[msg("Invalid confidential transfer proof")]
    InvalidConfidentialProof,
}