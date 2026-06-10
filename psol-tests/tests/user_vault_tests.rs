mod common;
use common::*;

use solana_sdk::pubkey::Pubkey;

#[test]
fn test_core_pda_derivations_are_stable() {
    let program_id = psol_privacy_token::id();
    let pdas = TestPDAs::derive(&program_id);

    // Deterministic and non-default.
    assert_ne!(pdas.privacy_vault, Pubkey::default());
    assert_ne!(pdas.mint, Pubkey::default());
    assert_ne!(pdas.vault, Pubkey::default());

    let pdas2 = TestPDAs::derive(&program_id);
    assert_eq!(pdas.privacy_vault, pdas2.privacy_vault);
    assert_eq!(pdas.mint, pdas2.mint);
    assert_eq!(pdas.vault, pdas2.vault);
}

