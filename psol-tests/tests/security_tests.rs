mod common;
use common::*;

use anchor_lang::{InstructionData, ToAccountMetas};
use solana_sdk::{
    instruction::Instruction,
    signature::{Keypair, Signer},
    transaction::Transaction,
};

#[tokio::test]
async fn test_unauthorized_admin_update_rejected() -> common::TestResult {
    let mut ctx = TestContext::new().await;
    ctx.initialize_program().await?;

    // Non-authority should not be able to call admin-only updates.
    let attacker = Keypair::new();
    ctx.fund(&attacker.pubkey(), TEST_SOL_AMOUNT).await?;

    ctx.refresh_blockhash().await?;
    let ix = Instruction {
        program_id: ctx.program_id,
        accounts: psol_privacy_token::accounts::UpdateAuthority {
            privacy_vault: ctx.pdas.privacy_vault,
            authority: attacker.pubkey(),
        }
        .to_account_metas(None),
        data: psol_privacy_token::instruction::UpdateDepositFee { new_fee_bp: 25 }.data(),
    };

    let tx = Transaction::new_signed_with_payer(
        &[ix],
        Some(&attacker.pubkey()),
        &[&attacker],
        ctx.recent_blockhash,
    );

    let res = ctx.banks_client.process_transaction(tx).await;
    assert!(res.is_err(), "non-authority must not be able to update fees");

    Ok(())
}
