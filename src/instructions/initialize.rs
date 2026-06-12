//! Initialize the privacy vault and create the pSOL mint with the Token-2022
//! `ConfidentialTransferMint` extension enabled.
//!
//! Caveat: anchor-spl 0.32 doesn't yet expose a `mint::confidential_transfer = …`
//! constraint, so we allocate and initialise the mint manually here instead of
//! relying on Anchor's `init`. The order is required by Token-2022: allocate
//! → `confidential_transfer::initialize_mint` → `initialize_mint2`.

use anchor_lang::prelude::*;
use anchor_lang::solana_program::{
    program::{invoke, invoke_signed},
    system_instruction,
};
use solana_zk_sdk::encryption::pod::elgamal::PodElGamalPubkey;
use spl_token_2022::{
    extension::{confidential_transfer, ExtensionType},
    instruction as token_instruction,
    state::Mint as MintState,
};

use crate::contexts::Initialize;
use crate::errors::ErrorCode;
use crate::security::security;
use crate::state::{ProgramState, RateLimitConfig};

/// Fixed deposit fee in basis points (0.5%).
pub const DEPOSIT_FEE_BASIS_POINTS: u16 = 50;

/// Maximum size of the pending CT deposit queue that auto-approved accounts
/// can carry — 64 is the spl-token-2022 reference default and is safe for
/// most consumer wallets.
const MAX_PENDING_BALANCE_CREDIT_COUNTER: u64 = 64;

pub fn handler(
    ctx: Context<Initialize>,
    auditor_pubkey: Option<Pubkey>,
    protocol_fee_recipient: Pubkey,
) -> Result<()> {
    // ---- input validation -----------------------------------------------------
    security::verify_pubkey(&protocol_fee_recipient)?;
    if let Some(aud) = auditor_pubkey.as_ref() {
        security::verify_pubkey(aud)?;
    }
    require!(
        ctx.accounts.protocol_fee_recipient.key() == protocol_fee_recipient,
        ErrorCode::InvalidFeeRecipient
    );

    // ---- compute the mint size including the CT extension --------------------
    let mint_space = ExtensionType::try_calculate_account_len::<MintState>(&[
        ExtensionType::ConfidentialTransferMint,
    ])
    .map_err(|_| ErrorCode::ConfidentialTransferInitFailed)?;
    let mint_rent = ctx.accounts.rent.minimum_balance(mint_space);

    // ---- (1) allocate the mint account at the [b"psol_mint"] PDA -------------
    let mint_bump = ctx.bumps.mint;
    let mint_signer_seeds: &[&[u8]] = &[b"psol_mint", core::slice::from_ref(&mint_bump)];

    invoke_signed(
        &system_instruction::create_account(
            ctx.accounts.authority.key,
            ctx.accounts.mint.key,
            mint_rent,
            mint_space as u64,
            &spl_token_2022::id(),
        ),
        &[
            ctx.accounts.authority.to_account_info(),
            ctx.accounts.mint.to_account_info(),
            ctx.accounts.system_program.to_account_info(),
        ],
        &[mint_signer_seeds],
    )?;

    // ---- (2) initialise the ConfidentialTransfer extension on the mint -------
    // CT authority is the PrivacyVaultState PDA so the program can later rotate
    // the auditor key via `update_auditor`. `auto_approve_new_accounts = true`
    // means any user can configure a CT account on the mint without a separate
    // admin approval step.
    let auditor_elgamal: Option<PodElGamalPubkey> =
        auditor_pubkey.map(|p| PodElGamalPubkey::from(p.to_bytes()));

    invoke(
        &confidential_transfer::instruction::initialize_mint(
            &spl_token_2022::id(),
            ctx.accounts.mint.key,
            Some(ctx.accounts.privacy_vault.key()),
            true,
            auditor_elgamal,
        )
        .map_err(|_| ErrorCode::ConfidentialTransferInitFailed)?,
        &[
            ctx.accounts.mint.to_account_info(),
            ctx.accounts.token_program.to_account_info(),
        ],
    )?;

    // ---- (3) initialise the underlying mint ----------------------------------
    // Mint authority is the PrivacyVaultState PDA so only `deposit` (which
    // signs as that PDA) can mint pSOL. No freeze authority.
    invoke(
        &token_instruction::initialize_mint2(
            &spl_token_2022::id(),
            ctx.accounts.mint.key,
            &ctx.accounts.privacy_vault.key(),
            None,
            9,
        )
        .map_err(|_| ErrorCode::ConfidentialTransferInitFailed)?,
        &[
            ctx.accounts.mint.to_account_info(),
            ctx.accounts.token_program.to_account_info(),
        ],
    )?;

    // ---- (4) populate PrivacyVaultState --------------------------------------
    let now = Clock::get()?.unix_timestamp;
    let privacy_vault = &mut ctx.accounts.privacy_vault;
    privacy_vault.sol_vault_balance = 0;
    privacy_vault.mint = ctx.accounts.mint.key();
    privacy_vault.auditor_pubkey = auditor_pubkey;
    privacy_vault.is_initialized = true;
    privacy_vault.authority = ctx.accounts.authority.key();
    privacy_vault.pending_authority = None;
    privacy_vault.deposit_fee_basis_points = DEPOSIT_FEE_BASIS_POINTS;
    privacy_vault.protocol_fee_recipient = protocol_fee_recipient;
    privacy_vault.program_state = ProgramState::Active;
    privacy_vault.global_nonce = 0;
    privacy_vault.rate_limit_config = RateLimitConfig::default();
    privacy_vault.supported_token_count = 0;
    privacy_vault.last_integrity_check = now;
    privacy_vault.emergency_mode = false;
    privacy_vault.future_extension_space = [0; 44];

    msg!(
        "initialize: pSOL mint {} (Token-2022 + ConfidentialTransfer), fee_recipient {}, auditor {}, pending_credit_cap {}",
        ctx.accounts.mint.key(),
        protocol_fee_recipient,
        auditor_pubkey
            .map(|p| p.to_string())
            .unwrap_or_else(|| "none".to_string()),
        MAX_PENDING_BALANCE_CREDIT_COUNTER,
    );
    Ok(())
}
