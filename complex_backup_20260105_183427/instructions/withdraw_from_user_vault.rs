use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint, Transfer, transfer};
use crate::accounts::{UserVault, UserVaultRegistry, UserIdentity};
use crate::state::{UserVaultPDA, PDAValidator};
use crate::errors::ErrorCode;

/// Withdraw tokens from a user vault
pub fn withdraw_from_user_vault(
    ctx: Context<WithdrawFromUserVault>,
    amount: u64,
) -> Result<()> {
    let user_vault = &mut ctx.accounts.user_vault;
    let registry = &mut ctx.accounts.registry;
    let identity = &mut ctx.accounts.identity;
    let user = &ctx.accounts.user;
    let token_mint = &ctx.accounts.token_mint;
    let vault_token_account = &ctx.accounts.vault_token_account;
    let user_token_account = &ctx.accounts.user_token_account;
    let vault_authority = &ctx.accounts.vault_authority;
    let token_program = &ctx.accounts.token_program;

    // Validate inputs
    require!(amount > 0, ErrorCode::InvalidAmount);
    require!(user_vault.is_active, ErrorCode::VaultInactive);
    require!(identity.is_active, ErrorCode::UserIdentityNotFound);
    require!(user_vault.balance >= amount, ErrorCode::InsufficientBalance);

    // Validate PDAs
    PDAValidator::validate_user_vault(
        &ctx.program_id(),
        &user_vault.key(),
        user.key,
        token_mint.key,
    )?;

    PDAValidator::validate_user_vault_authority(
        &ctx.program_id(),
        &vault_authority.key(),
        &user_vault.key(),
    )?;

    // Check vault has sufficient balance
    require!(
        vault_token_account.amount >= amount,
        ErrorCode::InsufficientBalance
    );

    // Generate vault authority seeds for CPI
    let vault_authority_seeds = &[
        b"user_vault_authority",
        user_vault.key().as_ref(),
        &[ctx.bumps.vault_authority],
    ];
    let signer_seeds = &[&vault_authority_seeds[..]];

    // Transfer tokens from vault to user
    let cpi_accounts = Transfer {
        from: vault_token_account.to_account_info(),
        to: user_token_account.to_account_info(),
        authority: vault_authority.to_account_info(),
    };

    let cpi_ctx = CpiContext::new_with_signer(
        token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );

    transfer(cpi_ctx, amount)?;

    // Update vault balance
    user_vault.withdraw(amount)?;

    // Update registry
    registry.update_vault_activity(
        &user_vault.key(),
        user_vault.balance,
        user_vault.is_active,
    )?;

    // Update user identity volume
    identity.add_volume(amount)?;

    msg!("Withdrew {} tokens from user vault", amount);
    msg!("New vault balance: {}", user_vault.balance);

    Ok(())
}

/// Context for withdrawing from user vault
#[derive(Accounts)]
pub struct WithdrawFromUserVault<'info> {
    #[account(
        mut,
        seeds = [b"user_vault", user.key().as_ref(), token_mint.key().as_ref()],
        bump = user_vault.bump,
        has_one = user,
        has_one = token_mint,
    )]
    pub user_vault: Account<'info, UserVault>,
    
    #[account(
        mut,
        seeds = [b"user_vault_registry"],
        bump = registry.bump,
    )]
    pub registry: Account<'info, UserVaultRegistry>,
    
    #[account(
        mut,
        seeds = [b"user_identity", user.key().as_ref()],
        bump = identity.bump,
        has_one = user,
    )]
    pub identity: Account<'info, UserIdentity>,
    
    #[account(mut)]
    pub user: Signer<'info>,
    
    /// The token mint
    pub token_mint: Account<'info, Mint>,
    
    /// Vault's token account (source)
    #[account(
        mut,
        token::mint = token_mint,
        seeds = [b"user_vault_token", user_vault.key().as_ref(), token_mint.key().as_ref()],
        bump,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// User's token account (destination)
    #[account(
        mut,
        token::mint = token_mint,
        token::authority = user,
    )]
    pub user_token_account: Account<'info, TokenAccount>,
    
    /// Vault authority PDA
    #[account(
        seeds = [b"user_vault_authority", user_vault.key().as_ref()],
        bump
    )]
    pub vault_authority: SystemAccount<'info>,
    
    pub token_program: Program<'info, Token>,
}