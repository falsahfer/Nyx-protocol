mod common;
use common::*;

use solana_sdk::compute_budget::ComputeBudgetInstruction;
use solana_sdk::{
    instruction::Instruction,
    pubkey::Pubkey,
    signature::Signer,
    transaction::Transaction,
};
use anchor_lang::{InstructionData, ToAccountMetas};

#[tokio::test]
async fn test_deposit_with_compute_budget_ix() -> common::TestResult {
    let mut ctx = TestContext::new().await;
    ctx.initialize_program().await?;

    let user_ata = Pubkey::find_program_address(
        &[
            ctx.user.pubkey().as_ref(),
            spl_token::id().as_ref(),
            ctx.pdas.mint.as_ref(),
        ],
        &ASSOCIATED_TOKEN_PROGRAM_ID,
    )
    .0;

    ctx.refresh_blockhash().await?;

    let compute_ix = ComputeBudgetInstruction::set_compute_unit_limit(200_000);
    let deposit_ix = Instruction {
        program_id: ctx.program_id,
        accounts: psol_privacy_token::accounts::Deposit {
            privacy_vault: ctx.pdas.privacy_vault,
            mint: ctx.pdas.mint,
            vault: ctx.pdas.vault,
            user_token_account: user_ata,
            user: ctx.user.pubkey(),
            protocol_fee_recipient: ctx.authority.pubkey(),
            token_program: spl_token::id(),
            associated_token_program: ASSOCIATED_TOKEN_PROGRAM_ID,
            system_program: solana_sdk::system_program::id(),
        }
        .to_account_metas(None),
        data: psol_privacy_token::instruction::Deposit { amount: MIN_DEPOSIT }.data(),
    };

    let tx = Transaction::new_signed_with_payer(
        &[compute_ix, deposit_ix],
        Some(&ctx.user.pubkey()),
        &[&ctx.user],
        ctx.recent_blockhash,
    );

    ctx.banks_client.process_transaction(tx).await?;
    Ok(())
}

