use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::state::{PrivacyVaultState, TokenVaultState};

#[derive(Accounts)]
#[instruction(token_symbol: String)]
pub struct DepositToken<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        mut,
        seeds = [b"token_vault", token_symbol.as_bytes()],
        bump,
        constraint = token_vault.is_initialized @ crate::errors::ErrorCode::TokenVaultNotInitialized,
    )]
    pub token_vault: Account<'info, TokenVaultState>,
    
    /// The underlying token mint (SOL mint or USDC mint)
    #[account(
        constraint = underlying_mint.key() == token_vault.underlying_mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub underlying_mint: InterfaceAccount<'info, Mint>,
    
    /// The privacy token mint (pSOL mint or pUSDC mint)
    #[account(
        mut,
        constraint = privacy_mint.key() == token_vault.privacy_mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub privacy_mint: InterfaceAccount<'info, Mint>,
    
    /// User's underlying token account (SOL or USDC)
    #[account(
        mut,
        constraint = user_underlying_account.mint == underlying_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
        constraint = user_underlying_account.owner == user.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub user_underlying_account: InterfaceAccount<'info, TokenAccount>,
    
    /// User's privacy token account (pSOL or pUSDC)
    #[account(
        mut,
        constraint = user_privacy_account.mint == privacy_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
        constraint = user_privacy_account.owner == user.key() @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub user_privacy_account: InterfaceAccount<'info, TokenAccount>,
    
    /// Vault's underlying token account
    #[account(
        mut,
        constraint = vault_underlying_account.mint == underlying_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub vault_underlying_account: InterfaceAccount<'info, TokenAccount>,
    
    /// CHECK: Fee recipient account
    #[account(
        mut,
        constraint = fee_recipient.key() == privacy_vault.protocol_fee_recipient @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub fee_recipient: AccountInfo<'info>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
}