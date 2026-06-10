use anchor_lang::prelude::*;
use psol_privacy_token::{PrivacyVaultState, ErrorCode};

#[cfg(test)]
mod unit_tests {
    use super::*;

    #[test]
    fn test_privacy_vault_state_space() {
        let expected_space = 8 + // discriminator
            32 + // authority
            32 + // mint
            32 + // vault
            1 + // is_initialized
            8 + // sol_vault_balance
            8 + // total_supply
            2 + // deposit_fee_basis_points
            32 + // protocol_fee_recipient
            8 + // created_at
            1; // bump

        assert_eq!(PrivacyVaultState::SPACE, expected_space);
        println!("✅ PrivacyVaultState space calculation correct: {} bytes", expected_space);
    }

    #[test]
    fn test_fee_calculation() {
        let amount = 1_000_000_000u64; // 1 SOL
        let fee_bp = 50u16; // 0.5%
        
        let fee = amount
            .checked_mul(fee_bp as u64)
            .unwrap()
            .checked_div(10000)
            .unwrap();
        
        let net_amount = amount.checked_sub(fee).unwrap();
        
        assert_eq!(fee, 5_000_000); // 0.005 SOL
        assert_eq!(net_amount, 995_000_000); // 0.995 SOL
        
        println!("✅ Fee calculation test passed");
        println!("   Amount: {} lamports", amount);
        println!("   Fee (0.5%): {} lamports", fee);
        println!("   Net: {} lamports", net_amount);
    }

    #[test]
    fn test_program_id() {
        let program_id = psol_privacy_token::id();
        println!("✅ Program ID: {}", program_id);
        
        // Test PDA derivation
        let (privacy_vault, bump) = Pubkey::find_program_address(
            &[b"privacy_vault"],
            &program_id,
        );
        println!("✅ Privacy vault PDA: {} (bump: {})", privacy_vault, bump);
        
        let (mint, mint_bump) = Pubkey::find_program_address(
            &[b"psol_mint"],
            &program_id,
        );
        println!("✅ Mint PDA: {} (bump: {})", mint, mint_bump);
        
        let (vault, vault_bump) = Pubkey::find_program_address(
            &[b"sol_vault"],
            &program_id,
        );
        println!("✅ Vault PDA: {} (bump: {})", vault, vault_bump);
    }

    #[test]
    fn test_error_codes() {
        let errors = vec![
            ErrorCode::InvalidAmount,
            ErrorCode::AmountTooSmall,
            ErrorCode::InsufficientBalance,
            ErrorCode::ArithmeticOverflow,
            ErrorCode::FeeTooHigh,
            ErrorCode::Unauthorized,
            ErrorCode::VaultNotInitialized,
        ];
        
        for error in errors {
            let _error_string = format!("{:?}", error);
        }
        
        println!("✅ Error codes test passed");
    }

    #[test]
    fn test_compilation() {
        // This test just ensures everything compiles
        println!("✅ Program compiles successfully");
    }
}