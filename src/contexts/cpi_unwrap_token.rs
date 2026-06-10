use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::{Mint, TokenAccount};
use crate::state::{PrivacyVaultState, AuthorizedCallers, TokenVaultState};

#[derive(Accounts)]
pub struct CPIUnwrapToken<'info> {
    /// CHECK: The calling program - validated through CPI context
    pub caller_program: AccountInfo<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        seeds = [b"authorized_callers"],
        bump,
        constraint = authorized_callers.is_authorized(&caller_program.key()) @ crate::errors::ErrorCode::UnauthorizedCaller,
    )]
    pub authorized_callers: Account<'info, AuthorizedCallers>,
    
    #[account(
        mut,
        seeds = [b"token_vault", token_vault.symbol.as_ref()],
        bump,
        constraint = token_vault.is_initialized @ crate::errors::ErrorCode::TokenVaultNotInitialized,
    )]
    pub token_vault: Account<'info, TokenVaultState>,
    
    #[account(
        constraint = privacy_mint.key() == token_vault.privacy_mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub privacy_mint: InterfaceAccount<'info, Mint>,
    
    #[account(
        constraint = underlying_mint.key() == token_vault.underlying_mint @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub underlying_mint: InterfaceAccount<'info, Mint>,
    
    #[account(
        mut,
        constraint = source_privacy_account.mint == privacy_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub source_privacy_account: InterfaceAccount<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = vault_underlying_account.mint == underlying_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub vault_underlying_account: InterfaceAccount<'info, TokenAccount>,
    
    #[account(
        mut,
        constraint = recipient_underlying_account.mint == underlying_mint.key() @ crate::errors::ErrorCode::InvalidTokenMint,
    )]
    pub recipient_underlying_account: InterfaceAccount<'info, TokenAccount>,
    
    pub token_program: Program<'info, Token2022>,
}