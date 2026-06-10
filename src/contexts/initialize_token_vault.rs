use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::Mint;
use crate::state::{PrivacyVaultState, TokenVaultState};

#[derive(Accounts)]
#[instruction(token_symbol: String)]
pub struct InitializeTokenVault<'info> {
    #[account(
        mut,
        constraint = authority.key() == privacy_vault.authority @ crate::errors::ErrorCode::UnauthorizedAccess,
    )]
    pub authority: Signer<'info>,
    
    #[account(
        mut,
        seeds = [b"privacy_vault"],
        bump,
        constraint = privacy_vault.is_initialized @ crate::errors::ErrorCode::AlreadyInitialized,
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,
    
    #[account(
        init,
        payer = authority,
        space = TokenVaultState::SPACE,
        seeds = [b"token_vault", token_symbol.as_bytes()],
        bump
    )]
    pub token_vault: Account<'info, TokenVaultState>,
    
    /// The underlying token mint (e.g., USDC mint)
    pub underlying_mint: InterfaceAccount<'info, Mint>,
    
    /// The privacy token mint to be created (e.g., pUSDC mint)
    #[account(
        init,
        payer = authority,
        mint::decimals = underlying_mint.decimals,
        mint::authority = token_vault,
        mint::token_program = token_program,
    )]
    pub privacy_mint: InterfaceAccount<'info, Mint>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}