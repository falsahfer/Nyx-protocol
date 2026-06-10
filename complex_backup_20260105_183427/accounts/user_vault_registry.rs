use anchor_lang::prelude::*;

/// Registry entry for tracking user vaults
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug, PartialEq, Eq)]
pub struct UserVaultEntry {
    /// The user who owns this vault
    pub user: Pubkey,
    
    /// The token mint this vault holds
    pub token_mint: Pubkey,
    
    /// The PDA of the user vault
    pub vault_pda: Pubkey,
    
    /// Unique vault ID for tracking
    pub vault_id: u64,
    
    /// Whether this vault is active
    pub is_active: bool,
    
    /// Timestamp when vault was created
    pub created_at: i64,
    
    /// Timestamp of last activity
    pub last_activity_at: i64,
    
    /// Current balance in the vault
    pub balance: u64,
}

/// User Vault Registry - Central registry for all user vaults
/// This account maintains a global view of all user vaults created by the protocol
#[account]
pub struct UserVaultRegistry {
    /// The authority that can manage this registry
    pub authority: Pubkey,
    
    /// Next available vault ID
    pub next_vault_id: u64,
    
    /// Total number of vaults created
    pub total_vaults: u64,
    
    /// Number of active vaults
    pub active_vaults: u64,
    
    /// Registry entries for all user vaults
    pub user_vaults: Vec<UserVaultEntry>,
    
    /// Maximum number of vaults allowed (for gas optimization)
    pub max_vaults: u64,
    
    /// Timestamp when registry was created
    pub created_at: i64,
    
    /// Timestamp of last update
    pub last_updated_at: i64,
    
    /// Bump seed for PDA derivation
    pub bump: u8,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 64],
}

impl UserVaultRegistry {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        8 +  // next_vault_id
        8 +  // total_vaults
        8 +  // active_vaults
        4 +  // Vec length prefix
        (32 + 32 + 32 + 8 + 1 + 8 + 8 + 8) * 1000 + // space for up to 1000 vault entries
        8 +  // max_vaults
        8 +  // created_at
        8 +  // last_updated_at
        1 +  // bump
        64; // reserved space

    /// Derive PDA for user vault registry
    pub fn derive_pda(program_id: &Pubkey) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[b"user_vault_registry"],
            program_id,
        )
    }

    /// Initialize the user vault registry
    pub fn initialize(
        &mut self,
        authority: Pubkey,
        bump: u8,
        max_vaults: u64,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.authority = authority;
        self.next_vault_id = 1;
        self.total_vaults = 0;
        self.active_vaults = 0;
        self.user_vaults = Vec::new();
        self.max_vaults = max_vaults;
        self.created_at = clock.unix_timestamp;
        self.last_updated_at = clock.unix_timestamp;
        self.bump = bump;
        self.reserved = [0; 64];
        
        Ok(())
    }

    /// Register a new user vault
    pub fn register_vault(
        &mut self,
        user: Pubkey,
        token_mint: Pubkey,
        vault_pda: Pubkey,
    ) -> Result<u64> {
        require!(
            self.total_vaults < self.max_vaults,
            crate::errors::ErrorCode::RegistryFull
        );

        let clock = Clock::get()?;
        let vault_id = self.next_vault_id;

        let entry = UserVaultEntry {
            user,
            token_mint,
            vault_pda,
            vault_id,
            is_active: true,
            created_at: clock.unix_timestamp,
            last_activity_at: clock.unix_timestamp,
            balance: 0,
        };

        self.user_vaults.push(entry);
        self.next_vault_id = self.next_vault_id
            .checked_add(1)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        self.total_vaults = self.total_vaults
            .checked_add(1)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        self.active_vaults = self.active_vaults
            .checked_add(1)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        self.last_updated_at = clock.unix_timestamp;

        Ok(vault_id)
    }

    /// Update vault activity and balance
    pub fn update_vault_activity(
        &mut self,
        vault_pda: &Pubkey,
        new_balance: u64,
        is_active: bool,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(entry) = self.user_vaults.iter_mut().find(|e| e.vault_pda == *vault_pda) {
            entry.last_activity_at = clock.unix_timestamp;
            entry.balance = new_balance;
            
            // Update active vault count if status changed
            if entry.is_active != is_active {
                if is_active && !entry.is_active {
                    self.active_vaults = self.active_vaults
                        .checked_add(1)
                        .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
                } else if !is_active && entry.is_active {
                    self.active_vaults = self.active_vaults
                        .checked_sub(1)
                        .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
                }
                entry.is_active = is_active;
            }
            
            self.last_updated_at = clock.unix_timestamp;
            Ok(())
        } else {
            Err(crate::errors::ErrorCode::VaultNotFound.into())
        }
    }

    /// Remove a vault from the registry
    pub fn remove_vault(&mut self, vault_pda: &Pubkey) -> Result<()> {
        let clock = Clock::get()?;
        
        if let Some(pos) = self.user_vaults.iter().position(|e| e.vault_pda == *vault_pda) {
            let entry = &self.user_vaults[pos];
            
            // Update active vault count if vault was active
            if entry.is_active {
                self.active_vaults = self.active_vaults
                    .checked_sub(1)
                    .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
            }
            
            self.user_vaults.remove(pos);
            self.total_vaults = self.total_vaults
                .checked_sub(1)
                .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
            self.last_updated_at = clock.unix_timestamp;
            
            Ok(())
        } else {
            Err(crate::errors::ErrorCode::VaultNotFound.into())
        }
    }

    /// Get all vaults for a specific user
    pub fn get_user_vaults(&self, user: &Pubkey) -> Vec<&UserVaultEntry> {
        self.user_vaults
            .iter()
            .filter(|entry| entry.user == *user)
            .collect()
    }

    /// Get all vaults for a specific token mint
    pub fn get_token_vaults(&self, token_mint: &Pubkey) -> Vec<&UserVaultEntry> {
        self.user_vaults
            .iter()
            .filter(|entry| entry.token_mint == *token_mint)
            .collect()
    }

    /// Get vault by PDA
    pub fn get_vault_by_pda(&self, vault_pda: &Pubkey) -> Option<&UserVaultEntry> {
        self.user_vaults
            .iter()
            .find(|entry| entry.vault_pda == *vault_pda)
    }

    /// Get vault by ID
    pub fn get_vault_by_id(&self, vault_id: u64) -> Option<&UserVaultEntry> {
        self.user_vaults
            .iter()
            .find(|entry| entry.vault_id == vault_id)
    }

    /// Get registry statistics
    pub fn get_stats(&self) -> UserVaultRegistryStats {
        UserVaultRegistryStats {
            total_vaults: self.total_vaults,
            active_vaults: self.active_vaults,
            inactive_vaults: self.total_vaults.saturating_sub(self.active_vaults),
            max_vaults: self.max_vaults,
            utilization_ratio: if self.max_vaults > 0 {
                (self.total_vaults * 10000) / self.max_vaults
            } else {
                0
            },
            created_at: self.created_at,
            last_updated_at: self.last_updated_at,
        }
    }

    /// Check if user has a vault for specific token
    pub fn has_user_vault_for_token(&self, user: &Pubkey, token_mint: &Pubkey) -> bool {
        self.user_vaults
            .iter()
            .any(|entry| entry.user == *user && entry.token_mint == *token_mint && entry.is_active)
    }

    /// Get total balance across all vaults for a token
    pub fn get_total_balance_for_token(&self, token_mint: &Pubkey) -> u64 {
        self.user_vaults
            .iter()
            .filter(|entry| entry.token_mint == *token_mint && entry.is_active)
            .map(|entry| entry.balance)
            .sum()
    }

    /// Get total balance across all vaults for a user
    pub fn get_total_balance_for_user(&self, user: &Pubkey) -> u64 {
        self.user_vaults
            .iter()
            .filter(|entry| entry.user == *user && entry.is_active)
            .map(|entry| entry.balance)
            .sum()
    }
}

/// User vault registry statistics
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct UserVaultRegistryStats {
    pub total_vaults: u64,
    pub active_vaults: u64,
    pub inactive_vaults: u64,
    pub max_vaults: u64,
    pub utilization_ratio: u64, // in basis points
    pub created_at: i64,
    pub last_updated_at: i64,
}

/// Context for initializing user vault registry
#[derive(Accounts)]
pub struct InitializeUserVaultRegistry<'info> {
    #[account(
        init,
        payer = authority,
        space = UserVaultRegistry::SPACE,
        seeds = [b"user_vault_registry"],
        bump
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub system_program: Program<'info, System>,
    
    pub rent: Sysvar<'info, Rent>,
}

/// Context for updating registry authority
#[derive(Accounts)]
pub struct UpdateRegistryAuthority<'info> {
    #[account(
        mut,
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
        has_one = authority,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(mut)]
    pub authority: Signer<'info>,
    
    pub new_authority: Pubkey,
}

/// Context for registry operations
#[derive(Accounts)]
pub struct RegistryOperations<'info> {
    #[account(
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    pub authority: Signer<'info>,
}