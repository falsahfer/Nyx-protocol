use anchor_lang::prelude::*;
use crate::{
    accounts::UpdateRateLimitConfig,
    errors::ErrorCode,
    state::{PrivacyVaultState, UserRateLimit, RateLimitConfig}
};

/// Rate limiting utilities
pub mod rate_limiting {
    use super::*;

    /// 🔒 SECURITY FIX: Enhanced rate limit check with proper initialization validation
    pub fn check_and_update_rate_limit(
        privacy_vault: &PrivacyVaultState,
        user_rate_limit: &mut UserRateLimit,
        user_pubkey: &Pubkey,
        current_timestamp: i64,
    ) -> Result<()> {
        // Skip if rate limiting is disabled
        if !privacy_vault.is_rate_limiting_enabled() {
            return Ok(());
        }

        let config = privacy_vault.get_rate_limit_config();
        
        // 🔒 SECURITY FIX: Validate user rate limit account belongs to the correct user
        if user_rate_limit.user == Pubkey::default() {
            // This should only happen for genuinely new accounts
            // Verify this is a properly initialized rate limit account
            require!(
                user_rate_limit.last_transaction_timestamp == 0 &&
                user_rate_limit.transaction_count == 0 &&
                user_rate_limit.window_start == 0,
                ErrorCode::SuspiciousActivityDetected
            );
            
            // Initialize for first use
            user_rate_limit.user = *user_pubkey;
            user_rate_limit.last_transaction_timestamp = 0;
            user_rate_limit.transaction_count = 0;
            user_rate_limit.window_start = current_timestamp;
            user_rate_limit.suspicious_activity_count = 0;
            user_rate_limit.last_suspicious_activity = 0;
            user_rate_limit.reserved = [0; 58];
        } else {
            // 🔒 SECURITY FIX: Verify account belongs to the correct user
            require!(
                user_rate_limit.user == *user_pubkey,
                ErrorCode::UnauthorizedAccess
            );
        }

        // Check rate limit
        user_rate_limit.check_rate_limit(
            current_timestamp,
            config.min_interval_secs,
            config.max_burst,
            config.window_secs,
        )?;

        // Update after successful check
        user_rate_limit.update_after_transaction(current_timestamp, config.window_secs)?;

        Ok(())
    }

    /// Get current timestamp safely
    pub fn get_current_timestamp() -> Result<i64> {
        let clock = Clock::get().map_err(|_| ErrorCode::InvalidTimestamp)?;
        
        // 🔒 SECURITY FIX: Validate timestamp is reasonable
        let timestamp = clock.unix_timestamp;
        require!(timestamp > 1_600_000_000, ErrorCode::InvalidTimestamp); // After 2020
        require!(timestamp < 2_000_000_000, ErrorCode::InvalidTimestamp); // Before 2033
        
        Ok(timestamp)
    }

    /// Check if user is admin (exempt from rate limiting)
    pub fn is_admin_user(user: &Pubkey, privacy_vault: &PrivacyVaultState) -> bool {
        user == &privacy_vault.authority
    }
    
    /// 🔒 SECURITY FIX: Validate rate limit account is properly initialized
    pub fn validate_rate_limit_account(
        user_rate_limit: &UserRateLimit,
        expected_user: &Pubkey,
    ) -> Result<()> {
        // Check if account is initialized
        if user_rate_limit.user == Pubkey::default() {
            // Uninitialized account - this is OK for first use
            return Ok(());
        }
        
        // If initialized, must belong to the correct user
        require!(
            user_rate_limit.user == *expected_user,
            ErrorCode::UnauthorizedAccess
        );
        
        // Validate account data integrity
        require!(
            user_rate_limit.transaction_count <= 10000, // Reasonable upper bound
            ErrorCode::SuspiciousActivityDetected
        );
        
        require!(
            user_rate_limit.suspicious_activity_count <= 100, // Reasonable upper bound
            ErrorCode::SuspiciousActivityDetected
        );
        
        Ok(())
    }
}

/// Update rate limiting configuration
pub fn update_rate_limit_config(
    ctx: Context<UpdateRateLimitConfig>,
    min_interval_secs: Option<i64>,
    max_burst: Option<u16>,
    window_secs: Option<i64>,
    enabled: Option<bool>,
) -> Result<()> {
    let privacy_vault = &mut ctx.accounts.privacy_vault;
    let mut config = privacy_vault.get_rate_limit_config();

    // Update configuration
    if let Some(interval) = min_interval_secs {
        require!(interval >= 0 && interval <= 3600, ErrorCode::InvalidAmount); // Max 1 hour
        config.min_interval_secs = interval;
    }

    if let Some(burst) = max_burst {
        require!(burst > 0 && burst <= 1000, ErrorCode::InvalidAmount); // Reasonable limits
        config.max_burst = burst;
    }

    if let Some(window) = window_secs {
        require!(window >= 60 && window <= 86400, ErrorCode::InvalidAmount); // 1 min to 24 hours
        config.window_secs = window;
    }

    if let Some(enable) = enabled {
        config.enabled = enable;
    }

    // Validate configuration makes sense
    require!(
        config.min_interval_secs <= config.window_secs,
        ErrorCode::InvalidAmount
    );

    privacy_vault.update_rate_limit_config(config)?;

    msg!(
        "Rate limit config updated: interval={}s, burst={}, window={}s, enabled={}",
        config.min_interval_secs,
        config.max_burst,
        config.window_secs,
        config.enabled
    );

    Ok(())
}