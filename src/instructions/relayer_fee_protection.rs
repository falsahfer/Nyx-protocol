// Add to your pSOL program - relayer fee validation
use anchor_lang::prelude::*;
use crate::errors::ErrorCode;
use crate::state::PrivacyVaultState;

/// Maximum relayer fee as percentage of transaction (0.5% = 50 basis points)
pub const MAX_RELAYER_FEE_BASIS_POINTS: u16 = 50;

/// Relayer fee validation structure
#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct RelayerFeeInfo {
    /// The relayer's public key
    pub relayer_pubkey: Pubkey,
    /// Fee amount in lamports
    pub fee_amount: u64,
    /// Transaction amount being processed
    pub transaction_amount: u64,
    /// Fee basis points (for validation)
    pub fee_basis_points: u16,
}

impl RelayerFeeInfo {
    /// Validate that relayer fee doesn't exceed maximum allowed
    pub fn validate_fee(&self) -> Result<()> {
        // Calculate actual fee percentage
        let calculated_basis_points = if self.transaction_amount > 0 {
            ((self.fee_amount as u128 * 10_000) / self.transaction_amount as u128) as u16
        } else {
            0
        };
        
        // Ensure fee doesn't exceed maximum
        require!(
            calculated_basis_points <= MAX_RELAYER_FEE_BASIS_POINTS,
            ErrorCode::RelayerFeeExceedsMaximum
        );
        
        // Ensure provided basis points match calculated
        require!(
            self.fee_basis_points == calculated_basis_points,
            ErrorCode::RelayerFeeMismatch
        );
        
        msg!(
            "Relayer fee validated: {} lamports ({} basis points) on {} lamports transaction",
            self.fee_amount,
            calculated_basis_points,
            self.transaction_amount
        );
        
        Ok(())
    }
    
    /// Calculate maximum allowed fee for a transaction amount
    pub fn calculate_max_fee(transaction_amount: u64) -> u64 {
        ((transaction_amount as u128 * MAX_RELAYER_FEE_BASIS_POINTS as u128) / 10_000) as u64
    }
}

/// Modified deposit instruction with relayer fee validation
pub fn deposit_with_relayer_protection(
    ctx: Context<DepositWithRelayer>,
    amount: u64,
    relayer_fee_info: Option<RelayerFeeInfo>,
) -> Result<()> {
    // Validate relayer fee if present
    if let Some(fee_info) = &relayer_fee_info {
        fee_info.validate_fee()?;
        
        // Ensure transaction amount matches
        require!(
            fee_info.transaction_amount == amount,
            ErrorCode::TransactionAmountMismatch
        );
        
        // Log relayer fee for transparency
        msg!(
            "Relayer {} charging {} lamports fee ({}%) on {} lamports transaction",
            fee_info.relayer_pubkey,
            fee_info.fee_amount,
            fee_info.fee_basis_points,
            amount
        );
    }
    
    // Continue with normal deposit logic...
    // Your existing deposit code here
    
    Ok(())
}

#[derive(Accounts)]
pub struct DepositWithRelayer<'info> {
    // Your existing deposit accounts...
    #[account(mut)]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    // Optional relayer account for fee validation
    /// CHECK: Relayer account for fee validation (optional)
    pub relayer: Option<AccountInfo<'info>>,
    
    // ... other accounts
}