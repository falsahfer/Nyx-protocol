use anchor_lang::prelude::*;
use anchor_spl::token_2022;
use crate::{accounts::InitializeTokenVault, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<InitializeTokenVault>,
    token_symbol: String,
    deposit_fee_basis_points: u16,
) -> Result<()> {
    // Validate token symbol
    require!(
        token_symbol.len() <= 8,
        ErrorCode::InvalidTokenSymbol
    );
    
    // Validate fee basis points (max 10% = 1000 basis points)
    require!(
        deposit_fee_basis_points <= 1000,
        ErrorCode::InvalidFeeBasisPoints
    );
    
    // Verify program IDs
    security::verify_program_id(
        &ctx.accounts.token_program.key(),
        &token_2022::ID,
    )?;
    security::verify_program_id(
        &ctx.accounts.system_program.key(),
        &system_program::ID,
    )?;
    
    // Check compute budget
    security::check_compute_budget("initialize_token_vault", 0)?;
    
    // Initialize token vault state
    let mut symbol_bytes = [0u8; 8];
    let symbol_len = token_symbol.len().min(8);
    symbol_bytes[..symbol_len].copy_from_slice(token_symbol.as_bytes());
    
    ctx.accounts.token_vault.underlying_mint = ctx.accounts.underlying_mint.key();
    ctx.accounts.token_vault.privacy_mint = ctx.accounts.privacy_mint.key();
    ctx.accounts.token_vault.underlying_balance = 0;
    ctx.accounts.token_vault.privacy_token_supply = 0;
    ctx.accounts.token_vault.is_initialized = true;
    ctx.accounts.token_vault.authority = ctx.accounts.privacy_vault.authority;
    ctx.accounts.token_vault.deposit_fee_basis_points = deposit_fee_basis_points;
    ctx.accounts.token_vault.symbol = symbol_bytes;
    ctx.accounts.token_vault.decimals = ctx.accounts.underlying_mint.decimals;
    ctx.accounts.token_vault.reserved = [0; 64];
    
    // Update supported token count in privacy vault
    ctx.accounts.privacy_vault.supported_token_count = ctx.accounts.privacy_vault.supported_token_count
        .checked_add(1)
        .ok_or(ErrorCode::ArithmeticOverflow)?;
    
    msg!("Token vault initialized for {} with {} basis points deposit fee", 
        token_symbol, deposit_fee_basis_points);
    
    Ok(())
}