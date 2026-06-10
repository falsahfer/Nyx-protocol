use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};

/// User-specific vault account for enhanced privacy
/// Each user gets a separate vault per token mint
#[account]
pub struct UserVault {
    /// The owner of this vault
    pub user: Pubkey,
    
    /// The token mint this vault holds
    pub token_mint: Pubkey,
    
    /// Current balance in the vault (in smallest token units)
    pub balance: u64,
    
    /// Whether this vault is active for operations
    pub is_active: bool,
    
    /// Version of the vault structure for migrations
    pub version: u8,
    
    /// Timestamp when vault was created
    pub created_at: i64,
    
    /// Timestamp of last activity
    pub last_activity_at: i64,
    
    /// Total deposits made to this vault
    pub total_deposits: u64,
    
    /// Total withdrawals from this vault
    pub total_withdrawals: u64,
    
    /// Vault metadata PDA (optional)
    pub metadata_pda: Option<Pubkey>,
    
    /// Bump seed for PDA derivation
    pub bump: u8,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 32],
}

impl UserVault {
    pub const SPACE: usize = 8 + // discriminator
        32 + // user
        32 + // token_mint
        8 +  // balance
        1 +  // is_active
        1 +  // version
        8 +  // created_at
        8 +  // last_activity_at
        8 +  // total_deposits
        8 +  // total_withdrawals
        (1 + 32) + // Option<Pubkey> for metadata_pda
        1 +  // bump
        32; // reserved space

    /// Derive PDA for user vault
    pub fn derive_pda(
        program_id: &Pubkey,
        user: &Pubkey,
        token_mint: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault",
                user.as_ref(),
                token_mint.as_ref(),
            ],
            program_id,
        )
    }

    /// Initialize a new user vault
    pub fn initialize(
        &mut self,
        user: Pubkey,
        token_mint: Pubkey,
        bump: u8,
    ) -> Result<()> {
        let clock = Clock::get()?;
        
        self.user = user;
        self.token_mint = token_mint;
        self.balance = 0;
        self.is_active = true;
        self.version = 1;
        self.created_at = clock.unix_timestamp;
        self.last_activity_at = clock.unix_timestamp;
        self.total_deposits = 0;
        self.total_withdrawals = 0;
        self.metadata_pda = None;
        self.bump = bump;
        self.reserved = [0; 32];
        
        Ok(())
    }

    /// Check if the vault is active and can process operations
    pub fn check_active(&self) -> Result<()> {
        require!(self.is_active, crate::errors::ErrorCode::VaultInactive);
        Ok(())
    }

    /// Deposit tokens into the vault
    pub fn deposit(&mut self, amount: u64) -> Result<()> {
        require!(self.is_active, crate::errors::ErrorCode::VaultInactive);
        require!(amount > 0, crate::errors::ErrorCode::InvalidAmount);
        
        self.balance = self.balance
            .checked_add(amount)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.total_deposits = self.total_deposits
            .checked_add(amount)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.last_activity_at = Clock::get()?.unix_timestamp;
        
        Ok(())
    }

    /// Withdraw tokens from the vault
    pub fn withdraw(&mut self, amount: u64) -> Result<()> {
        require!(self.is_active, crate::errors::ErrorCode::VaultInactive);
        require!(amount > 0, crate::errors::ErrorCode::InvalidAmount);
        require!(self.balance >= amount, crate::errors::ErrorCode::InsufficientBalance);
        
        self.balance = self.balance
            .checked_sub(amount)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.total_withdrawals = self.total_withdrawals
            .checked_add(amount)
            .ok_or(crate::errors::ErrorCode::ArithmeticOverflow)?;
        
        self.last_activity_at = Clock::get()?.unix_timestamp;
        
        Ok(())
    }

    /// Deactivate the vault (for migration or closure)
    pub fn deactivate(&mut self) -> Result<()> {
        require!(self.balance == 0, crate::errors::ErrorCode::VaultNotEmpty);
        self.is_active = false;
        self.last_activity_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// Reactivate the vault
    pub fn reactivate(&mut self) -> Result<()> {
        self.is_active = true;
        self.last_activity_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// Update metadata PDA reference
    pub fn set_metadata_pda(&mut self, metadata_pda: Pubkey) -> Result<()> {
        self.metadata_pda = Some(metadata_pda);
        self.last_activity_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// Check if vault is owned by the specified user
    pub fn is_owned_by(&self, user: &Pubkey) -> bool {
        self.user == *user
    }

    /// Check if vault holds the specified token
    pub fn holds_token(&self, token_mint: &Pubkey) -> bool {
        self.token_mint == *token_mint
    }

    /// Get vault statistics
    pub fn get_stats(&self) -> UserVaultStats {
        UserVaultStats {
            balance: self.balance,
            total_deposits: self.total_deposits,
            total_withdrawals: self.total_withdrawals,
            net_deposits: self.total_deposits.saturating_sub(self.total_withdrawals),
            is_active: self.is_active,
            created_at: self.created_at,
            last_activity_at: self.last_activity_at,
        }
    }
}

/// User vault statistics for reporting
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct UserVaultStats {
    pub balance: u64,
    pub total_deposits: u64,
    pub total_withdrawals: u64,
    pub net_deposits: u64,
    pub is_active: bool,
    pub created_at: i64,
    pub last_activity_at: i64,
}

/// Context for initializing a user vault
#[derive(Accounts)]
pub struct InitializeUserVault<'info> {
    #[account(
        init,
        payer = user,
        space = UserVault::SPACE,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint for this vault
    pub token_mint: Account<'info, Mint>,
    
    /// User's token account for deposits/withdrawals
    #[account(
        init_if_needed,
        payer = user,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// System program for account creation
    pub system_program: Program<'info, System>,
    
    /// Token program for token operations
    pub token_program: Program<'info, Token>,
    
    /// Rent sysvar for rent exemption
    pub rent: Sysvar<'info, Rent>,
}

/// Context for depositing to user vault
#[derive(Accounts)]
pub struct DepositToUserVault<'info> {
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
        has_one = token_mint,
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint
    pub token_mint: Account<'info, Mint>,
    
    /// User's token account (source)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// Vault's token account (destination)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user_vault,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
}

/// Context for withdrawing from user vault
#[derive(Accounts)]
pub struct WithdrawFromUserVault<'info> {
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
        has_one = token_mint,
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint
    pub token_mint: Account<'info, Mint>,
    
    /// Vault's token account (source)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user_vault,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// User's token account (destination)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
}

/// Context for closing user vault
#[derive(Accounts)]
pub struct CloseUserVault<'info> {
    #[account(
        mut,
        close = user,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
        has_one = token_mint,
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint
    pub token_mint: Account<'info, Mint>,
    
    /// Vault's token account (must be empty)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user_vault,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// User's token account (for remaining tokens)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token>,
}