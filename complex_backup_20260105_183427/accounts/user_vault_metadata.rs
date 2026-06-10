use anchor_lang::prelude::*;

/// User Vault Metadata - Stores metadata for user vaults
/// This account provides additional information about user vaults for UI and analytics
#[account]
pub struct UserVaultMetadata {
    /// The PDA of the associated user vault
    pub vault_pda: Pubkey,
    
    /// The owner of the vault
    pub user: Pubkey,
    
    /// Human-readable name for the vault
    pub name: String,
    
    /// Description of the vault's purpose
    pub description: String,
    
    /// Timestamp when metadata was created
    pub created_at: i64,
    
    /// Timestamp when metadata was last updated
    pub updated_at: i64,
    
    /// Vault category (e.g., "savings", "trading", "staking")
    pub category: String,
    
    /// Whether this vault is visible in user's dashboard
    pub is_visible: bool,
    
    /// Whether this vault is pinned to top
    pub is_pinned: bool,
    
    /// Custom tags for organization
    pub tags: Vec<String>,
    
    /// Vault color code for UI
    pub color_code: String,
    
    /// Vault icon identifier
    pub icon_id: String,
    
    /// Privacy level (0=public, 1=private, 2=stealth)
    pub privacy_level: u8,
    
    /// Auto-deposit enabled
    pub auto_deposit_enabled: bool,
    
    /// Auto-withdraw enabled
    pub auto_withdraw_enabled: bool,
    
    /// Maximum balance limit (0 = no limit)
    pub max_balance_limit: u64,
    
    /// Minimum balance threshold
    pub min_balance_threshold: u64,
    
    /// Notification preferences
    pub notification_preferences: NotificationPreferences,
    
    /// Bump seed for PDA derivation
    pub bump: u8,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 64],
}

/// Notification preferences for vault events
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct NotificationPreferences {
    /// Notify on deposits
    pub notify_on_deposit: bool,
    
    /// Notify on withdrawals
    pub notify_on_withdrawal: bool,
    
    /// Notify on balance changes
    pub notify_on_balance_change: bool,
    
    /// Notify when balance exceeds threshold
    pub notify_on_threshold_exceeded: bool,
    
    /// Notify when balance falls below threshold
    pub notify_on_threshold_below: bool,
    
    /// Email notifications enabled
    pub email_enabled: bool,
    
    /// Push notifications enabled
    pub push_enabled: bool,
    
    /// In-app notifications enabled
    pub in_app_enabled: bool,
}

impl Default for NotificationPreferences {
    fn default() -> Self {
        Self {
            notify_on_deposit: true,
            notify_on_withdrawal: true,
            notify_on_balance_change: false,
            notify_on_threshold_exceeded: true,
            notify_on_threshold_below: true,
            email_enabled: false,
            push_enabled: true,
            in_app_enabled: true,
        }
    }
}

impl UserVaultMetadata {
    pub const SPACE: usize = 8 + // discriminator
        32 + // vault_pda
        32 + // user
        4 + 50 + // name (max 50 chars)
        4 + 200 + // description (max 200 chars)
        8 +  // created_at
        8 +  // updated_at
        4 + 20 + // category (max 20 chars)
        1 +  // is_visible
        1 +  // is_pinned
        4 + (4 + 20) * 10 + // tags (max 10 tags, each max 20 chars)
        4 + 7 + // color_code (max 7 chars, e.g., "#FF5733")
        4 + 20 + // icon_id (max 20 chars)
        1 +  // privacy_level
        1 +  // auto_deposit_enabled
        1 +  // auto_withdraw_enabled
        8 +  // max_balance_limit
        8 +  // min_balance_threshold
        9 +  // notification_preferences (9 booleans)
        1 +  // bump
        64; // reserved space

    /// Derive PDA for user vault metadata
    pub fn derive_pda(
        program_id: &Pubkey,
        vault_pda: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault_metadata",
                vault_pda.as_ref(),
            ],
            program_id,
        )
    }

    /// Initialize metadata for a user vault
    pub fn initialize(
        &mut self,
        vault_pda: Pubkey,
        user: Pubkey,
        name: String,
        description: String,
        bump: u8,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        // Validate inputs
        require!(name.len() <= 50, crate::errors::ErrorCode::NameTooLong);
        require!(description.len() <= 200, crate::errors::ErrorCode::DescriptionTooLong);
        
        self.vault_pda = vault_pda;
        self.user = user;
        self.name = name;
        self.description = description;
        self.created_at = clock.unix_timestamp;
        self.updated_at = clock.unix_timestamp;
        self.category = "general".to_string();
        self.is_visible = true;
        self.is_pinned = false;
        self.tags = Vec::new();
        self.color_code = "#3B82F6".to_string(); // Default blue
        self.icon_id = "default".to_string();
        self.privacy_level = 1; // Private by default
        self.auto_deposit_enabled = false;
        self.auto_withdraw_enabled = false;
        self.max_balance_limit = 0; // No limit
        self.min_balance_threshold = 0; // No threshold
        self.notification_preferences = NotificationPreferences::default();
        self.bump = bump;
        self.reserved = [0; 64];
        
        Ok(())
    }

    /// Update basic metadata fields
    pub fn update_basic_info(
        &mut self,
        name: Option<String>,
        description: Option<String>,
        category: Option<String>,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(name) = name {
            require!(name.len() <= 50, crate::errors::ErrorCode::NameTooLong);
            self.name = name;
        }
        
        if let Some(description) = description {
            require!(description.len() <= 200, crate::errors::ErrorCode::DescriptionTooLong);
            self.description = description;
        }
        
        if let Some(category) = category {
            require!(category.len() <= 20, crate::errors::ErrorCode::CategoryTooLong);
            self.category = category;
        }
        
        self.updated_at = clock.unix_timestamp;
        Ok(())
    }

    /// Update display preferences
    pub fn update_display_preferences(
        &mut self,
        is_visible: Option<bool>,
        is_pinned: Option<bool>,
        color_code: Option<String>,
        icon_id: Option<String>,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(is_visible) = is_visible {
            self.is_visible = is_visible;
        }
        
        if let Some(is_pinned) = is_pinned {
            self.is_pinned = is_pinned;
        }
        
        if let Some(color_code) = color_code {
            require!(color_code.len() <= 7, crate::errors::ErrorCode::ColorCodeTooLong);
            self.color_code = color_code;
        }
        
        if let Some(icon_id) = icon_id {
            require!(icon_id.len() <= 20, crate::errors::ErrorCode::IconIdTooLong);
            self.icon_id = icon_id;
        }
        
        self.updated_at = clock.unix_timestamp;
        Ok(())
    }

    /// Update privacy settings
    pub fn update_privacy_settings(
        &mut self,
        privacy_level: Option<u8>,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(privacy_level) = privacy_level {
            require!(privacy_level <= 2, crate::errors::ErrorCode::InvalidPrivacyLevel);
            self.privacy_level = privacy_level;
        }
        
        self.updated_at = clock.unix_timestamp;
        Ok(())
    }

    /// Update automation settings
    pub fn update_automation_settings(
        &mut self,
        auto_deposit_enabled: Option<bool>,
        auto_withdraw_enabled: Option<bool>,
        max_balance_limit: Option<u64>,
        min_balance_threshold: Option<u64>,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(auto_deposit_enabled) = auto_deposit_enabled {
            self.auto_deposit_enabled = auto_deposit_enabled;
        }
        
        if let Some(auto_withdraw_enabled) = auto_withdraw_enabled {
            self.auto_withdraw_enabled = auto_withdraw_enabled;
        }
        
        if let Some(max_balance_limit) = max_balance_limit {
            self.max_balance_limit = max_balance_limit;
        }
        
        if let Some(min_balance_threshold) = min_balance_threshold {
            self.min_balance_threshold = min_balance_threshold;
        }
        
        self.updated_at = clock.unix_timestamp;
        Ok(())
    }

    /// Update notification preferences
    pub fn update_notification_preferences(
        &mut self,
        preferences: NotificationPreferences,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.notification_preferences = preferences;
        self.updated_at = clock.unix_timestamp;
        Ok(())
    }

    /// Add a tag to the vault
    pub fn add_tag(&mut self, tag: String) -> Result<()> {
        let clock = Clock::get()?;
        
        require!(tag.len() <= 20, crate::errors::ErrorCode::TagTooLong);
        require!(self.tags.len() < 10, crate::errors::ErrorCode::TooManyTags);
        
        if !self.tags.contains(&tag) {
            self.tags.push(tag);
            self.updated_at = clock.unix_timestamp;
        }
        
        Ok(())
    }

    /// Remove a tag from the vault
    pub fn remove_tag(&mut self, tag: &str) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(pos) = self.tags.iter().position(|t| t == tag) {
            self.tags.remove(pos);
            self.updated_at = clock.unix_timestamp;
        }
        
        Ok(())
    }

    /// Check if metadata is owned by the specified user
    pub fn is_owned_by(&self, user: &Pubkey) -> bool {
        self.user == *user
    }

    /// Check if vault is visible to the user
    pub fn is_visible_to_user(&self, user: &Pubkey) -> bool {
        self.is_visible && self.is_owned_by(user)
    }

    /// Get metadata summary
    pub fn get_summary(&self) -> UserVaultMetadataSummary {
        UserVaultMetadataSummary {
            name: self.name.clone(),
            category: self.category.clone(),
            is_visible: self.is_visible,
            is_pinned: self.is_pinned,
            color_code: self.color_code.clone(),
            icon_id: self.icon_id.clone(),
            privacy_level: self.privacy_level,
            tag_count: self.tags.len(),
            created_at: self.created_at,
            updated_at: self.updated_at,
        }
    }
}

/// User vault metadata summary for display
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct UserVaultMetadataSummary {
    pub name: String,
    pub category: String,
    pub is_visible: bool,
    pub is_pinned: bool,
    pub color_code: String,
    pub icon_id: String,
    pub privacy_level: u8,
    pub tag_count: usize,
    pub created_at: i64,
    pub updated_at: i64,
}

/// Context for initializing user vault metadata
#[derive(Accounts)]
pub struct InitializeUserVaultMetadata<'info> {
    #[account(
        init,
        payer = user,
        space = UserVaultMetadata::SPACE,
        seeds = [b"user_vault_metadata", vault_pda.key().as_ref()],
        bump
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
    /// The associated user vault PDA
    pub vault_pda: Pubkey,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    
    pub rent: Sysvar<'info, Rent>,
}

/// Context for updating user vault metadata
#[derive(Accounts)]
pub struct UpdateUserVaultMetadata<'info> {
    #[account(
        mut,
        seeds = [b"user_vault_metadata", vault_pda.key().as_ref()],
        bump = metadata.bump,
        has_one = user,
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
    /// The associated user vault PDA
    pub vault_pda: Pubkey,
    
    #[account(mut)]
    pub user: Signer<'info>,
}

/// Context for metadata operations
#[derive(Accounts)]
pub struct MetadataOperations<'info> {
    #[account(
        seeds = [b"user_vault_metadata", vault_pda.key().as_ref()],
        bump = metadata.bump,
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
    /// The associated user vault PDA
    pub vault_pda: Pubkey,
    
    pub user: Signer<'info>,
}