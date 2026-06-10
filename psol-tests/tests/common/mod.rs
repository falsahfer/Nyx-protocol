#![allow(dead_code)]
// Shared test harness: each integration-test binary only uses a subset; `Signer` is re-imported per test file.

use anchor_lang::solana_program::{account_info::AccountInfo, entrypoint::ProgramResult};
use anchor_lang::{prelude::*, AccountDeserialize, InstructionData, ToAccountMetas};
use solana_program_test::{processor, BanksClient, ProgramTest};
use solana_sdk::{
    hash::Hash,
    pubkey,
    signature::{Keypair, Signer},
    transaction::Transaction,
};
use std::error::Error;
use std::path::Path;

/// Prefer the SBF artifact from `anchor build` / `cargo build-sbf` so CPIs use real `invoke`.
/// A plain `cargo test` host build of the program links `solana-invoke` stubs and panics on CPI.
fn ensure_bpf_out_dir_for_program_test() {
    let manifest_dir = Path::new(env!("CARGO_MANIFEST_DIR"));
    let candidates = [
        manifest_dir.join("../target/deploy/psol_privacy_token.so"),
        manifest_dir.join("../target/sbf-solana-solana/release/psol_privacy_token.so"),
    ];
    for so in &candidates {
        if so.is_file() {
            if let Some(dir) = so.parent() {
                let bpf_out = dir.canonicalize().unwrap_or_else(|_| dir.to_path_buf());
                std::env::set_var("BPF_OUT_DIR", bpf_out.as_os_str());
                return;
            }
        }
    }
    panic!(
        "psol-privacy-token SBF not found. Build the on-chain program first, then re-run tests.\n\
         Expected one of:\n  {}\n  {}\n\
         From the repo root: anchor build   (or: cargo build-sbf)",
        candidates[0].display(),
        candidates[1].display()
    );
}

/// Bridges `solana-program-test` 2.x processor lifetimes to Anchor's `entry` (see Anchor #2738).
fn psol_banks_entry(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8],
) -> ProgramResult {
    let accounts = Box::leak(Box::new(accounts.to_vec()));
    psol_privacy_token::entry(program_id, accounts.as_slice(), instruction_data)
}

/// SPL Associated Token program (same as `anchor_spl::associated_token::ID`).
pub const ASSOCIATED_TOKEN_PROGRAM_ID: Pubkey = pubkey!("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

pub const TEST_SOL_AMOUNT: u64 = 1_000_000_000; // 1 SOL
pub const MIN_DEPOSIT: u64 = 1_000_000; // 0.001 SOL
pub const DEFAULT_FEE_BP: u16 = 50; // 0.5%

pub type TestResult<T = ()> = std::result::Result<T, Box<dyn Error>>;

pub struct TestContext {
    pub program_id: Pubkey,
    pub pdas: TestPDAs,
    pub payer: Keypair,
    pub authority: Keypair,
    pub user: Keypair,
    pub banks_client: BanksClient,
    pub recent_blockhash: Hash,
}

#[derive(Clone, Copy)]
pub struct TestPDAs {
    pub privacy_vault: Pubkey,
    pub mint: Pubkey,
    pub vault: Pubkey,
}

impl TestPDAs {
    pub fn derive(program_id: &Pubkey) -> Self {
        let (privacy_vault, _) = Pubkey::find_program_address(&[b"privacy_vault"], program_id);
        let (mint, _) = Pubkey::find_program_address(&[b"psol_mint"], program_id);
        let (vault, _) = Pubkey::find_program_address(&[b"sol_vault"], program_id);
        Self {
            privacy_vault,
            mint,
            vault,
        }
    }
}

impl TestContext {
    pub async fn new() -> Self {
        ensure_bpf_out_dir_for_program_test();

        let program_id = psol_privacy_token::id();
        let pdas = TestPDAs::derive(&program_id);

        let mut program_test = ProgramTest::new(
            "psol_privacy_token",
            program_id,
            processor!(psol_banks_entry),
        );
        program_test.prefer_bpf(true);

        let (banks_client, payer, recent_blockhash) = program_test.start().await;

        // ProgramTest gives us a funded payer; create a couple funded signers too.
        let authority = Keypair::new();
        let user = Keypair::new();

        let mut ctx = Self {
            program_id,
            pdas,
            payer,
            authority,
            user,
            banks_client,
            recent_blockhash,
        };

        ctx.fund(&ctx.authority.pubkey(), 10 * TEST_SOL_AMOUNT)
            .await
            .unwrap();
        ctx.fund(&ctx.user.pubkey(), 10 * TEST_SOL_AMOUNT)
            .await
            .unwrap();

        ctx
    }

    pub async fn refresh_blockhash(&mut self) -> TestResult {
        self.recent_blockhash = self.banks_client.get_latest_blockhash().await?;
        Ok(())
    }

    pub async fn fund(&mut self, to: &Pubkey, lamports: u64) -> TestResult {
        self.refresh_blockhash().await?;
        #[allow(deprecated)]
        let ix = solana_sdk::system_instruction::transfer(&self.payer.pubkey(), to, lamports);
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&self.payer.pubkey()),
            &[&self.payer],
            self.recent_blockhash,
        );
        self.banks_client.process_transaction(tx).await?;
        Ok(())
    }

    pub async fn initialize_program(&mut self) -> TestResult {
        self.refresh_blockhash().await?;

        let ix = solana_sdk::instruction::Instruction {
            program_id: self.program_id,
            accounts: psol_privacy_token::accounts::Initialize {
                privacy_vault: self.pdas.privacy_vault,
                mint: self.pdas.mint,
                vault: self.pdas.vault,
                authority: self.authority.pubkey(),
                token_program: spl_token::id(),
                system_program: solana_sdk::system_program::id(),
            }
            .to_account_metas(None),
            data: psol_privacy_token::instruction::Initialize {}.data(),
        };

        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&self.authority.pubkey()),
            &[&self.authority],
            self.recent_blockhash,
        );

        self.banks_client.process_transaction(tx).await?;

        Ok(())
    }

    pub async fn fetch_privacy_vault(&mut self) -> TestResult<psol_privacy_token::PrivacyVaultState> {
        let acct = self
            .banks_client
            .get_account(self.pdas.privacy_vault)
            .await?
            .ok_or_else(|| std::io::Error::new(std::io::ErrorKind::NotFound, "privacy_vault account missing"))?;
        let mut data: &[u8] = acct.data.as_slice();
        Ok(psol_privacy_token::PrivacyVaultState::try_deserialize(&mut data)?)
    }
}

pub fn calculate_fee(amount: u64, fee_bp: u16) -> std::result::Result<(u64, u64), &'static str> {
    let fee = amount
        .checked_mul(fee_bp as u64)
        .ok_or("Fee calculation overflow")?
        .checked_div(10000)
        .ok_or("Fee division error")?;

    let net_amount = amount
        .checked_sub(fee)
        .ok_or("Net amount calculation underflow")?;

    Ok((fee, net_amount))
}