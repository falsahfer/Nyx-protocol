use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use spl_token_2022::extension::{
    confidential_transfer::{
        confidential_transfer_fee::instruction::initialize_confidential_transfer_fee_config,
        instruction::{initialize_confidential_transfer_mint, enable_confidential_transfers},
    },
    BaseStateWithExtensions,
};
use crate::{accounts::Initialize, errors::ErrorCode, state::{ProgramState, RateLimitConfig}, security::security};

// 🔒 SECURITY FIX: Remove hardcoded fee recipient - will be set by admin
// Protocol fee recipient will be set during initialization by the authority

// Fixed deposit fee (0.5%)
pub const DEPOSIT_FEE_BASIS_POINTS: u16 = 50;

pub fn handler(
    ctx: Context<Initialize>,
    auditor_pubkey: Option<Pubkey>,
    protocol_fee_recipient: Pubkey, // 🔒 SECURITY FIX: Make this a parameter
) -> Result<()> {
    // Validate auditor pubkey if provided
    if let Some(ref pubkey) = auditor_pubkey {
        security::verify_pubkey(pubkey)?;
    }
    
    // 🔒 SECURITY FIX: Validate protocol fee recipient
    security::verify_pubkey(&protocol_fee_recipient)?;

    // Initialize the privacy vault state
    let privacy_vault = &mut ctx.accounts.privacy_vault;
    privacy_vault.sol_vault_balance = 0;
    privacy_vault.mint = ctx.accounts.mint.key();
    privacy_vault.auditor_pubkey = auditor_pubkey;
    privacy_vault.is_initialized = true;
    privacy_vault.authority = ctx.accounts.authority.key();
    privacy_vault.pending_authority = None;
    
    // Set fixed deposit fee (0.5%)
    privacy_vault.deposit_fee_basis_points = DEPOSIT_FEE_BASIS_POINTS;
    
    // 🔒 SECURITY FIX: Set the protocol fee recipient from parameter
    privacy_vault.protocol_fee_recipient = protocol_fee_recipient;
    
    // Initialize program state to active
    privacy_vault.program_state = ProgramState::Active;
    
    // Initialize global nonce to 0
    privacy_vault.global_nonce = 0;
    
    // Initialize rate limiting with default configuration
    privacy_vault.rate_limit_config = RateLimitConfig::default();
    
    // Initialize supported token count
    privacy_vault.supported_token_count = 0;
    
    // 🔒 SECURITY FIX: Initialize new security fields
    privacy_vault.last_integrity_check = Clock::get()?.unix_timestamp;
    privacy_vault.emergency_mode = false;
    
    privacy_vault.future_extension_space = [0; 44]; // Adjusted for new fields

    // Verify token program ID
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;

    // Initialize confidential transfer extension on the mint
    let auto_approve = true; // Auto-approve new accounts for confidential transfers
    let initialize_confidential_transfer_ix = initialize_confidential_transfer_mint(
        &ctx.accounts.token_program.key(),
        &ctx.accounts.mint.key(),
        Some(&privacy_vault.key()),
        auditor_pubkey.as_ref(),
        auto_approve,
    ).map_err(|_| ErrorCode::ConfidentialTransferInitFailed)?;

    // Execute the instruction via CPI
    solana_program::program::invoke(
        &initialize_confidential_transfer_ix,
        &[
            ctx.accounts.token_program.to_account_info(),
            ctx.accounts.mint.to_account_info(),
        ],
    ).map_err(|_| ErrorCode::ConfidentialTransferInitFailed)?;

    // Enable confidential transfers on the mint
    let enable_confidential_transfers_ix = enable_confidential_transfers(
        &ctx.accounts.token_program.key(),
        &ctx.accounts.mint.key(),
    ).map_err(|_| ErrorCode::EnableConfidentialTransfersFailed)?;

    // Execute the instruction via CPI
    solana_program::program::invoke(
        &enable_confidential_transfers_ix,
        &[
            ctx.accounts.token_program.to_account_info(),
            ctx.accounts.mint.to_account_info(),
        ],
    ).map_err(|_| ErrorCode::EnableConfidentialTransfersFailed)?;

    msg!("pSOL privacy token initialized with mint: {}", ctx.accounts.mint.key());
    msg!("Deposit fee set to: {}% ({}bp)", 
        DEPOSIT_FEE_BASIS_POINTS as f64 / 100.0,
        DEPOSIT_FEE_BASIS_POINTS
    );
    msg!("Protocol fee recipient set to: {}", privacy_vault.protocol_fee_recipient);
    msg!("Rate limiting enabled: interval={}s, burst={}, window={}s", 
        privacy_vault.rate_limit_config.min_interval_secs,
        privacy_vault.rate_limit_config.max_burst,
        privacy_vault.rate_limit_config.window_secs
    );
    if let Some(auditor) = auditor_pubkey {
        msg!("Auditor pubkey set to: {}", auditor);
    }

    Ok(())
}