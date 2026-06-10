use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Per-user rate limiting account
#[account]
pub struct UserRateLimit {
    /// The user this rate limit applies to
    pub user: Pubkey,
    
    /// Last transaction timestamp for this user
    pub last_transaction_timestamp: i64,
    
    /// Number of transactions in current window
    pub transaction_count: u16,
    
    /// Window start timestamp (for burst limiting)
    pub window_start: i64,
    
    /// 🔒 SECURITY FIX: Add suspicious activity tracking
    pub suspicious_activity_count: u16,
    
    /// 🔒 SECURITY FIX: Last suspicious activity timestamp
    pub last_suspicious_activity: i64,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 58], // Reduced to accommodate new fields
}

impl UserRateLimit {
    pub const SPACE: usize = 8 + // discriminator
        32 + // user
        8 + // last_transaction_timestamp
        2 + // transaction_count
        8 + // window_start
        2 + // suspicious_activity_count
        8 + // last_suspicious_activity
        58; // reserved

    /// 🔒 SECURITY FIX: Enhanced rate limit check with timestamp validation
    pub fn check_rate_limit(&self, current_timestamp: i64, min_interval_secs: i64, max_burst: u16, window_secs: i64) -> Result<()> {
        // 🔒 SECURITY: Validate timestamp integrity
        self.validate_timestamp(current_timestamp)?;
        
        // Check for suspicious activity patterns
        if self.suspicious_activity_count > 5 {
            let time_since_last_suspicious = current_timestamp
                .checked_sub(self.last_suspicious_activity)
                .unwrap_or(0);
                
            // Block user for 1 hour after 5 suspicious activities
            if time_since_last_suspicious < 3600 {
                return Err(ErrorCode::SuspiciousActivityDetected.into());
            }
        }
        
        // Check minimum interval between transactions
        if self.last_transaction_timestamp > 0 {
            let time_since_last = current_timestamp
                .checked_sub(self.last_transaction_timestamp)
                .ok_or(ErrorCode::InvalidTimestamp)?;
                
            if time_since_last < min_interval_secs {
                return Err(ErrorCode::RateLimitExceeded.into());
            }
        }
        
        // Check burst limit within window
        let time_since_window_start = current_timestamp
            .checked_sub(self.window_start)
            .unwrap_or(window_secs + 1); // If overflow, assume window expired
            
        if time_since_window_start < window_secs {
            // Still in current window
            if self.transaction_count >= max_burst {
                return Err(ErrorCode::RateLimitExceeded.into());
            }
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Enhanced transaction update with overflow protection
    pub fn update_after_transaction(&mut self, current_timestamp: i64, window_secs: i64) -> Result<()> {
        // Validate timestamp
        self.validate_timestamp(current_timestamp)?;
        
        let time_since_window_start = current_timestamp
            .checked_sub(self.window_start)
            .unwrap_or(window_secs + 1);
            
        if time_since_window_start >= window_secs {
            // Start new window
            self.window_start = current_timestamp;
            self.transaction_count = 1;
        } else {
            // 🔒 SECURITY FIX: Use checked arithmetic instead of saturating
            self.transaction_count = self.transaction_count
                .checked_add(1)
                .ok_or(ErrorCode::RateLimitOverflow)?;
                
            // Additional protection against overflow attacks
            if self.transaction_count > 1000 {
                return Err(ErrorCode::SuspiciousActivityDetected.into());
            }
        }
        
        self.last_transaction_timestamp = current_timestamp;
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Timestamp validation to prevent manipulation
    fn validate_timestamp(&self, timestamp: i64) -> Result<()> {
        // Check for reasonable timestamp bounds
        let current_time = Clock::get()?.unix_timestamp;
        let max_drift = 300; // 5 minutes
        
        if timestamp < current_time - max_drift || timestamp > current_time + max_drift {
            return Err(ErrorCode::TimestampManipulation.into());
        }
        
        // Check for timestamp going backwards (potential manipulation)
        if timestamp < self.last_transaction_timestamp {
            return Err(ErrorCode::TimestampManipulation.into());
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Record suspicious activity
    pub fn record_suspicious_activity(&mut self, current_timestamp: i64) -> Result<()> {
        self.suspicious_activity_count = self.suspicious_activity_count
            .checked_add(1)
            .ok_or(ErrorCode::RateLimitOverflow)?;
            
        self.last_suspicious_activity = current_timestamp;
        
        msg!("Suspicious activity recorded for user: {}", self.user);
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Reset suspicious activity counter (admin only)
    pub fn reset_suspicious_activity(&mut self) -> Result<()> {
        self.suspicious_activity_count = 0;
        self.last_suspicious_activity = 0;
        Ok(())
    }
}

/// Rate limiting configuration
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub struct RateLimitConfig {
    /// Minimum seconds between transactions for same user
    pub min_interval_secs: i64,
    
    /// Maximum transactions per window
    pub max_burst: u16,
    
    /// Window duration in seconds
    pub window_secs: i64,
    
    /// Whether rate limiting is enabled
    pub enabled: bool,
}