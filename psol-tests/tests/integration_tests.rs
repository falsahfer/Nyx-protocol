mod common;
use common::*;

use anchor_lang::{InstructionData, ToAccountMetas};
use solana_sdk::{
    instruction::Instruction,
    pubkey::Pubkey,
    signature::Signer,
    transaction::Transaction,
};

#[tokio::test]
async fn test_initialize_and_deposit_withdraw() -> common::TestResult {
    let mut ctx = TestContext::new().await;
    ctx.initialize_program().await?;

    // Deposit 1 SOL. (Program will take 0.5% fee, mint remaining as pSOL.)
    let deposit_amount = TEST_SOL_AMOUNT;

    ctx.refresh_blockhash().await?;
    let deposit_ix = Instruction {
        program_id: ctx.program_id,
        accounts: psol_privacy_token::accounts::Deposit {
            privacy_vault: ctx.pdas.privacy_vault,
            mint: ctx.pdas.mint,
            vault: ctx.pdas.vault,
            user_token_account: Pubkey::find_program_address(
                &[
                    ctx.user.pubkey().as_ref(),
                    spl_token::id().as_ref(),
                    ctx.pdas.mint.as_ref(),
                ],
                &ASSOCIATED_TOKEN_PROGRAM_ID,
            )
            .0,
            user: ctx.user.pubkey(),
            protocol_fee_recipient: ctx.authority.pubkey(),
            token_program: spl_token::id(),
            associated_token_program: ASSOCIATED_TOKEN_PROGRAM_ID,
            system_program: solana_sdk::system_program::id(),
        }
        .to_account_metas(None),
        data: psol_privacy_token::instruction::Deposit { amount: deposit_amount }.data(),
    };

    let tx = Transaction::new_signed_with_payer(
        &[deposit_ix],
        Some(&ctx.user.pubkey()),
        &[&ctx.user],
        ctx.recent_blockhash,
    );
    ctx.banks_client.process_transaction(tx).await?;

    let vault_state = ctx.fetch_privacy_vault().await?;
    assert!(vault_state.sol_vault_balance > 0);
    assert_eq!(vault_state.deposit_fee_basis_points, DEFAULT_FEE_BP);

    // Withdraw the net amount (should succeed).
    let (_, net_amount) = calculate_fee(deposit_amount, DEFAULT_FEE_BP).unwrap();

    ctx.refresh_blockhash().await?;
    let withdraw_ix = Instruction {
        program_id: ctx.program_id,
        accounts: psol_privacy_token::accounts::Withdraw {
            privacy_vault: ctx.pdas.privacy_vault,
            mint: ctx.pdas.mint,
            vault: ctx.pdas.vault,
            user_token_account: Pubkey::find_program_address(
                &[
                    ctx.user.pubkey().as_ref(),
                    spl_token::id().as_ref(),
                    ctx.pdas.mint.as_ref(),
                ],
                &ASSOCIATED_TOKEN_PROGRAM_ID,
            )
            .0,
            user: ctx.user.pubkey(),
            token_program: spl_token::id(),
            system_program: solana_sdk::system_program::id(),
        }
        .to_account_metas(None),
        data: psol_privacy_token::instruction::Withdraw { amount: net_amount }.data(),
    };

    let tx = Transaction::new_signed_with_payer(
        &[withdraw_ix],
        Some(&ctx.user.pubkey()),
        &[&ctx.user],
        ctx.recent_blockhash,
    );
    ctx.banks_client.process_transaction(tx).await?;

    Ok(())
}