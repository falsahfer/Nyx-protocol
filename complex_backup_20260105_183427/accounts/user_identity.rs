use anchor_lang::prelude::*;
use solana_program::keccak;
use std::convert::TryFrom;

/// User Identity Account - Stores hashed identity information for privacy
/// This account enables privacy features by storing user identity as a hash
#[account]
pub struct UserIdentity {
    /// The user's public key
    pub user: Pubkey,
    
    /// Hashed identity for privacy (keccak256 of user data)
    pub identity_hash: [u8; 32],
    
    /// Timestamp when identity was created
    pub created_at: i64,
    
    /// Timestamp when identity was last updated
    pub updated_at: i64,
    
    /// Identity verification level (0=unverified, 1=basic, 2=advanced, 3=premium)
    pub verification_level: u8,
    
    /// Whether identity is active for operations
    pub is_active: bool,
    
    /// Privacy settings for the user
    pub privacy_settings: PrivacySettings,
    
    /// User's preferred anonymity level
    pub anonymity_level: u8, // 0=public, 1=pseudonymous, 2=anonymous, 3=stealth
    
    /// Number of vaults created by this user
    pub vault_count: u64,
    
    /// Total volume processed by this user
    pub total_volume: u64,
    
    /// User's reputation score (0-1000)
    pub reputation_score: u16,
    
    /// Whether user is flagged for suspicious activity
    pub is_flagged: bool,
    
    /// Reason for flag (if flagged)
    pub flag_reason: Option<String>,
    
    /// Timestamp when user was flagged (if flagged)
    pub flagged_at: Option<i64>,
    
    /// User's compliance status
    pub compliance_status: ComplianceStatus,
    
    /// Last known IP hash (for security)
    pub last_ip_hash: Option<[u8; 32]>,
    
    /// Device fingerprint hash
    pub device_fingerprint: Option<[u8; 32]>,
    
    /// Session tokens for active sessions
    pub active_sessions: Vec<SessionToken>,
    
    /// Bump seed for PDA derivation
    pub bump: u8,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 64],
}

/// Privacy settings for user identity
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct PrivacySettings {
    /// Show vault balances in analytics
    pub show_balances: bool,
    
    /// Show transaction history
    pub show_transactions: bool,
    
    /// Allow profile discovery
    pub allow_discovery: bool,
    
    /// Share anonymous statistics
    pub share_anonymous_stats: bool,
    
    /// Enable stealth mode
    pub stealth_mode: bool,
    
    /// Minimum anonymity level for operations
    pub min_anonymity_level: u8,
    
    /// Allow data sharing with partners
    pub allow_data_sharing: bool,
    
    /// Enable transaction mixing
    pub enable_mixing: bool,
}

impl Default for PrivacySettings {
    fn default() -> Self {
        Self {
            show_balances: false,
            show_transactions: false,
            allow_discovery: false,
            share_anonymous_stats: true,
            stealth_mode: false,
            min_anonymity_level: 1,
            allow_data_sharing: false,
            enable_mixing: false,
        }
    }
}

/// Compliance status for regulatory requirements
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug, PartialEq, Eq)]
pub enum ComplianceStatus {
    /// Not yet verified
    Unverified,
    /// Basic KYC completed
    Basic,
    /// Enhanced verification completed
    Enhanced,
    /// Institutional verification completed
    Institutional,
    /// Suspended for compliance reasons
    Suspended,
    /// Banned from platform
    Banned,
}

impl Default for ComplianceStatus {
    fn default() -> Self {
        Self::Unverified
    }
}

/// Session token for active user sessions
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct SessionToken {
    /// Unique session identifier
    pub session_id: [u8; 32],
    
    /// Timestamp when session was created
    pub created_at: i64,
    
    /// Timestamp when session expires
    pub expires_at: i64,
    
    /// Device identifier for this session
    pub device_id: Option<[u8; 32]>,
    
    /// IP hash for this session
    pub ip_hash: Option<[u8; 32]>,
    
    /// Whether session is active
    pub is_active: bool,
    
    /// Session permissions
    pub permissions: Vec<String>,
}

impl UserIdentity {
    pub const SPACE: usize = 8 + // discriminator
        32 + // user
        32 + // identity_hash
        8 +  // created_at
        8 +  // updated_at
        1 +  // verification_level
        1 +  // is_active
        9 +  // privacy_settings (9 fields)
        1 +  // anonymity_level
        8 +  // vault_count
        8 +  // total_volume
        2 +  // reputation_score
        1 +  // is_flagged
        (1 + 4 + 100) + // Option<String> for flag_reason
        (1 + 8) + // Option<i64> for flagged_at
        1 +  // compliance_status
        (1 + 32) + // Option<[u8; 32]> for last_ip_hash
        (1 + 32) + // Option<[u8; 32]> for device_fingerprint
        4 + (32 + 8 + 8 + (1 + 32) + (1 + 32) + 1 + 4 + (4 + 20) * 5) * 10 + // active_sessions (max 10)
        1 +  // bump
        64; // reserved space

    /// Derive PDA for user identity
    pub fn derive_pda(
        program_id: &Pubkey,
        user: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_identity",
                user.as_ref(),
            ],
            program_id,
        )
    }

    /// Generate identity hash from user data
    pub fn generate_identity_hash(
        user: &Pubkey,
        timestamp: i64,
        additional_data: Option<&[u8]>,
    ) -> [u8; 32] {
        let mut hasher = keccak::Hasher::default();
        hasher.hash(user.as_ref());
        hasher.hash(&timestamp.to_le_bytes());
        
        if let Some(data) = additional_data {
            hasher.hash(data);
        }
        
        let hash = hasher.result();
        hash.to_bytes()
    }

    /// Initialize user identity
    pub fn initialize(
        &mut self,
        user: Pubkey,
        identity_hash: [u8; 32],
        bump: u8,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.user = user;
        self.identity_hash = identity_hash;
        self.created_at = clock.unix_timestamp;
        self.updated_at = clock.unix_timestamp;
        self.verification_level = 0;
        self.is_active = true;
        self.privacy_settings = PrivacySettings::default();
        self.anonymity_level = 1; // Pseudonymous by default
        self.vault_count = 0;
        self.total_volume = 0;
        self.reputation_score = 100; // Start with neutral reputation
        self.is_flagged = false;
        self.flag_reason = None;
        self.flagged_at = None;
        self.compliance_status = ComplianceStatus::Unverified;
        self.last_ip_hash = None;
        self.device_fingerprint = None;
        self.active_sessions = Vec::new();
        self.bump = bump;
        self.reserved = [0; 64];
        
        Ok(())
    }

    /// Update identity hash (for privacy rotation)
    pub fn update_identity_hash(
        &mut self,
        new_hash: [u8; 32],
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.identity_hash = new_hash;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update verification level
    pub fn update_verification_level(
        &mut self,
        new_level: u8,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(new_level <= 3, crate::errors::ErrorCode::InvalidVerificationLevel);
        
        self.verification_level = new_level;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update privacy settings
    pub fn update_privacy_settings(
        &mut self,
        settings: PrivacySettings,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.privacy_settings = settings;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update anonymity level
    pub fn update_anonymity_level(
        &mut self,
        new_level: u8,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(new_level <= 3, crate::errors::ErrorCode::InvalidAnonymityLevel);
        
        self.anonymity_level = new_level;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Increment vault count
    pub fn increment_vault_count(&mut self) -> Result<()> {
        let clock = Clock::get()?;
        
        self.vault_count = self.vault_count
            .checked_add(1)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Decrement vault count
    pub fn decrement_vault_count(&mut self) -> Result<()> {
        let clock = Clock::get()?;
        
        self.vault_count = self.vault_count
            .checked_sub(1)
            .ok_or(crate::errors::ErrorCode::ArithmeticUnderflow)?;
        
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Add to total volume
    pub fn add_volume(&mut self, amount: u64) -> Result<()> {
        let clock = Clock::get()?;
        
        self.total_volume = self.total_volume
            .checked_add(amount)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update reputation score
    pub fn update_reputation_score(
        &mut self,
        new_score: u16,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(new_score <= 1000, crate::errors::ErrorCode::InvalidReputationScore);
        
        self.reputation_score = new_score;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Flag user for suspicious activity
    pub fn flag_user(
        &mut self,
        reason: String,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(reason.len() <= 100, crate::errors::ErrorCode::FlagReasonTooLong);
        
        self.is_flagged = true;
        self.flag_reason = Some(reason);
        self.flagged_at = Some(clock.unix_timestamp);
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Unflag user
    pub fn unflag_user(&mut self) -> Result<()> {
        let clock = Clock::get()?;
        
        self.is_flagged = false;
        self.flag_reason = None;
        self.flagged_at = None;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update compliance status
    pub fn update_compliance_status(
        &mut self,
        new_status: ComplianceStatus,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.compliance_status = new_status;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update last IP hash
    pub fn update_last_ip_hash(
        &mut self,
        ip_hash: [u8; 32],
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.last_ip_hash = Some(ip_hash);
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Update device fingerprint
    pub fn update_device_fingerprint(
        &mut self,
        fingerprint: [u8; 32],
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.device_fingerprint = Some(fingerprint);
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Add a new session token
    pub fn add_session(
        &mut self,
        session_id: [u8; 32],
        expires_at: i64,
        device_id: Option<[u8; 32]>,
        ip_hash: Option<[u8; 32]>,
        permissions: Vec<String>,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(self.active_sessions.len() < 10, crate::errors::ErrorCode::TooManySessions);
        require!(permissions.len() <= 5, crate::errors::ErrorCode::TooManyPermissions);
        
        let session = SessionToken {
            session_id,
            created_at: clock.unix_timestamp,
            expires_at,
            device_id,
            ip_hash,
            is_active: true,
            permissions,
        };
        
        self.active_sessions.push(session);
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Remove a session token
    pub fn remove_session(&mut self, session_id: &[u8; 32]) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(pos) = self.active_sessions.iter().position(|s| s.session_id == *session_id) {
            self.active_sessions.remove(pos);
            self.updated_at = clock.unix_timestamp;
        }
        
        Ok(())
    }

    /// Deactivate user identity
    pub fn deactivate(&mut self) -> Result<()> {
        let clock = Clock::get()?;
        
        self.is_active = false;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Reactivate user identity
    pub fn reactivate(&mut self) -> Result<()> {
        let clock = Clock::get()?;
        
        self.is_active = true;
        self.updated_at = clock.unix_timestamp;
        
        Ok(())
    }

    /// Check if identity is owned by the specified user
    pub fn is_owned_by(&self, user: &Pubkey) -> bool {
        self.user == *user
    }

    /// Check if user can perform operations at specified anonymity level
    pub fn can_operate_at_level(&self, required_level: u8) -> bool {
        self.is_active && !self.is_flagged && self.anonymity_level >= required_level
    }

    /// Get identity summary
    pub fn get_summary(&self) -> UserIdentitySummary {
        UserIdentitySummary {
            user: self.user,
            verification_level: self.verification_level,
            is_active: self.is_active,
            anonymity_level: self.anonymity_level,
            vault_count: self.vault_count,
            total_volume: self.total_volume,
            reputation_score: self.reputation_score,
            is_flagged: self.is_flagged,
            compliance_status: self.compliance_status.clone(),
            created_at: self.created_at,
            updated_at: self.updated_at,
        }
    }
}

/// User identity summary for display
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct UserIdentitySummary {
    pub user: Pubkey,
    pub verification_level: u8,
    pub is_active: bool,
    pub anonymity_level: u8,
    pub vault_count: u64,
    pub total_volume: u64,
    pub reputation_score: u16,
    pub is_flagged: bool,
    pub compliance_status: ComplianceStatus,
    pub created_at: i64,
    pub updated_at: i64,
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

/// Context for updating user identity
#[derive(Accounts)]
pub struct UpdateUserIdentity<'info> {
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
        has_one = user,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
}

/// Context for admin operations on user identity
#[derive(Accounts)]
pub struct AdminUserIdentityOperations<'info> {
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    pub user: Pubkey,
    
    pub authority: Signer<'info>,
}