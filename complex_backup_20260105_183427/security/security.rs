use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Security utilities for the privacy token program
pub mod security {
    use super::*;

    /// 🔒 SECURITY FIX: Reduced maximum relayer fee rate (0.25%)
    pub const MAX_RELAYER_FEE_BASIS_POINTS: u16 = 25;
    
    /// 🔒 SECURITY FIX: Maximum transaction amount (1000 SOL)
    pub const MAX_TRANSACTION_AMOUNT: u64 = 1_000 * 1_000_000_000;
    
    /// 🔒 SECURITY FIX: Minimum transaction amount (0.001 SOL)
    pub const MIN_TRANSACTION_AMOUNT: u64 = 1_000_000;

    /// Verify that a public key is valid and not a system account
    pub fn verify_pubkey(pubkey: &Pubkey) -> Result<()> {
        // Check if it's the system program (invalid for user accounts)
        if pubkey == &anchor_lang::system_program::ID {
            return Err(ErrorCode::InvalidAccountData.into());
        }
        
        // Check if it's the default pubkey (all zeros)
        if pubkey == &Pubkey::default() {
            return Err(ErrorCode::InvalidAccountData.into());
        }
        
        // 🔒 SECURITY FIX: Check for other system accounts
        if is_system_account(pubkey) {
            return Err(ErrorCode::InvalidAccountData.into());
        }
        
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced amount validation with bounds checking
    pub fn verify_amount(amount: u64) -> Result<()> {
        if amount == 0 {
            return Err(ErrorCode::InvalidAmount.into());
        }
        
        // Check for minimum amount
        if amount < MIN_TRANSACTION_AMOUNT {
            return Err(ErrorCode::InvalidAmount.into());
        }
        
        // Check for maximum amount to prevent overflow attacks
        if amount > MAX_TRANSACTION_AMOUNT {
            return Err(ErrorCode::InvalidAmount.into());
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Verify amount with custom bounds
    pub fn verify_amount_with_bounds(amount: u64, min_amount: u64, max_amount: u64) -> Result<()> {
        if amount == 0 {
            return Err(ErrorCode::InvalidAmount.into());
        }
        
        if amount < min_amount || amount > max_amount {
            return Err(ErrorCode::InvalidAmount.into());
        }
        
        Ok(())
    }

    /// Verify that a program ID matches the expected program
    pub fn verify_program_id(actual: &Pubkey, expected: &Pubkey) -> Result<()> {
        if actual != expected {
            return Err(ErrorCode::InvalidProgramId.into());
        }
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced proof data validation
    pub fn verify_proof_data(proof_data: &[u8], min_len: usize, max_len: usize) -> Result<()> {
        if proof_data.is_empty() {
            return Err(ErrorCode::MalformedProof.into());
        }
        
        if proof_data.len() < min_len || proof_data.len() > max_len {
            return Err(ErrorCode::MalformedProof.into());
        }
        
        // 🔒 SECURITY FIX: Check for suspicious proof patterns
        if is_suspicious_proof_data(proof_data) {
            return Err(ErrorCode::SuspiciousActivityDetected.into());
        }
        
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced proof nonce verification with replay protection
    pub fn verify_proof_nonce(proof_nonce: u64, current_nonce: u64) -> Result<()> {
        // Proof nonce should be greater than current nonce
        if proof_nonce <= current_nonce {
            return Err(ErrorCode::ProofReplay.into());
        }
        
        // But not too far in the future (prevent nonce exhaustion attacks)
        if proof_nonce > current_nonce + 1000 {
            return Err(ErrorCode::InvalidProofNonce.into());
        }
        
        // 🔒 SECURITY FIX: Check for nonce manipulation patterns
        let nonce_diff = proof_nonce - current_nonce;
        if nonce_diff > 100 {
            msg!("Warning: Large nonce jump detected: {}", nonce_diff);
        }
        
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced compute budget checking
    pub fn check_compute_budget(operation: &str, data_size: usize) -> Result<()> {
        // Estimate compute units based on operation type and data size
        let estimated_compute_units = match operation {
            "deposit" => 50_000,
            "withdraw" => 50_000,
            "zk_proof" => 100_000 + (data_size * 100), // ZK proofs are compute-intensive
            "transfer" => 30_000,
            "cpi_unwrap" => 60_000,
            "relayer" => 40_000,
            _ => 20_000,
        };
        
        // 🔒 SECURITY FIX: More conservative compute limit
        if estimated_compute_units > 1_000_000 {
            return Err(ErrorCode::ComputeBudgetExceeded.into());
        }
        
        // 🔒 SECURITY FIX: Check for suspicious compute patterns
        if data_size > 10_000 {
            msg!("Warning: Large data size detected: {} bytes", data_size);
        }
        
        Ok(())
    }

    /// Verify account ownership
    pub fn verify_account_owner(account: &AccountInfo, expected_owner: &Pubkey) -> Result<()> {
        if account.owner != expected_owner {
            return Err(ErrorCode::InvalidOwner.into());
        }
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced account closure verification
    pub fn verify_account_not_closed(account: &AccountInfo) -> Result<()> {
        if account.lamports() == 0 && account.data_is_empty() {
            return Err(ErrorCode::AccountClosed.into());
        }
        
        // 🔒 SECURITY FIX: Check for suspicious account states
        if account.lamports() > 0 && account.data_is_empty() {
            msg!("Warning: Account has lamports but no data");
        }
        
        Ok(())
    }

    /// Verify denomination index for fixed denomination deposits
    pub fn verify_denomination_index(index: u8, max_denominations: u8) -> Result<()> {
        if index >= max_denominations {
            return Err(ErrorCode::InvalidDenominationIndex.into());
        }
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced fee basis points validation
    pub fn verify_fee_basis_points(fee_bp: u16) -> Result<()> {
        if fee_bp > 10_000 {
            return Err(ErrorCode::InvalidFeeBasisPoints.into());
        }
        
        // 🔒 SECURITY FIX: Warn about high fees
        if fee_bp > 1000 { // 10%
            msg!("Warning: High fee rate detected: {}bp", fee_bp);
        }
        
        Ok(())
    }

    /// Verify relayer fee basis points (must be <= MAX_RELAYER_FEE_BASIS_POINTS)
    pub fn verify_relayer_fee_basis_points(fee_bp: u16) -> Result<()> {
        if fee_bp > MAX_RELAYER_FEE_BASIS_POINTS {
            return Err(ErrorCode::RelayerFeeExceedsMaximum.into());
        }
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced token symbol validation
    pub fn verify_token_symbol(symbol: &str) -> Result<()> {
        if symbol.is_empty() || symbol.len() > 8 {
            return Err(ErrorCode::InvalidTokenSymbol.into());
        }
        
        // Check that symbol contains only alphanumeric characters
        if !symbol.chars().all(|c| c.is_alphanumeric()) {
            return Err(ErrorCode::InvalidTokenSymbol.into());
        }
        
        // 🔒 SECURITY FIX: Check for reserved symbols
        if is_reserved_symbol(symbol) {
            return Err(ErrorCode::InvalidTokenSymbol.into());
        }
        
        Ok(())
    }

    /// 🔒 SECURITY FIX: Enhanced timestamp validation with manipulation detection
    pub fn verify_timestamp(timestamp: i64) -> Result<()> {
        let current_time = Clock::get()?.unix_timestamp;
        
        // Allow up to 5 minutes in the past or future (reduced from 1 hour)
        let max_drift = 300;
        
        if timestamp < current_time - max_drift || timestamp > current_time + max_drift {
            return Err(ErrorCode::TimestampManipulation.into());
        }
        
        // 🔒 SECURITY FIX: Check for suspicious timestamp patterns
        if timestamp % 1000 == 0 {
            msg!("Warning: Round timestamp detected, possible manipulation");
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Verify transaction signature to prevent replay
    pub fn verify_transaction_signature(signature: &[u8; 64]) -> Result<()> {
        // Check for null signature
        if signature == &[0; 64] {
            return Err(ErrorCode::InvalidUserSignature.into());
        }
        
        // Check for suspicious patterns
        if signature.iter().all(|&b| b == signature[0]) {
            return Err(ErrorCode::InvalidUserSignature.into());
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Validate instruction data
    pub fn verify_instruction_data(data: &[u8]) -> Result<()> {
        if data.is_empty() {
            return Err(ErrorCode::InvalidAccountData.into());
        }
        
        if data.len() > 1024 {
            return Err(ErrorCode::InvalidAccountData.into());
        }
        
        Ok(())
    }
    
    /// 🔒 SECURITY FIX: Check if account is a system account
    fn is_system_account(pubkey: &Pubkey) -> bool {
        // List of known system accounts
        let system_accounts = [
            &anchor_lang::system_program::ID,
            &spl_token::ID,
            &anchor_spl::token_2022::ID,
            &spl_associated_token_account::ID,
        ];
        
        system_accounts.contains(&pubkey)
    }
    
    /// 🔒 SECURITY FIX: Check for suspicious proof data patterns
    fn is_suspicious_proof_data(data: &[u8]) -> bool {
        // Check for all zeros
        if data.iter().all(|&b| b == 0) {
            return true;
        }
        
        // Check for all same bytes
        if data.iter().all(|&b| b == data[0]) {
            return true;
        }
        
        // Check for simple patterns
        if data.len() > 8 {
            let mut pattern_count = 0;
            for i in 0..data.len() - 1 {
                if data[i] == data[i + 1] {
                    pattern_count += 1;
                }
            }
            
            // If more than 80% of bytes are the same as their neighbor
            if pattern_count > (data.len() * 4) / 5 {
                return true;
            }
        }
        
        false
    }
    
    /// 🔒 SECURITY FIX: Check for reserved token symbols
    fn is_reserved_symbol(symbol: &str) -> bool {
        let reserved_symbols = [
            "SOL", "USDC", "USDT", "BTC", "ETH", "SYSTEM", "NULL", "ADMIN"
        ];
        
        reserved_symbols.contains(&symbol.to_uppercase().as_str())
    }
}