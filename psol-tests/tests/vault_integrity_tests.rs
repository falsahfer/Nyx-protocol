mod common;
use common::*;

use solana_sdk::signature::Signer;

#[tokio::test]
async fn test_initialize_sets_expected_vault_fields() -> common::TestResult {
    let mut ctx = TestContext::new().await;
    ctx.initialize_program().await?;

    let state = ctx.fetch_privacy_vault().await?;
    assert!(state.is_initialized);
    assert_eq!(state.authority, ctx.authority.pubkey());
    assert_eq!(state.mint, ctx.pdas.mint);
    assert_eq!(state.vault, ctx.pdas.vault);
    assert_eq!(state.deposit_fee_basis_points, DEFAULT_FEE_BP);

    Ok(())
}

