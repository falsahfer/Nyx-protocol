use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint, Transfer, transfer, CloseAccount, close_account};
use crate::accounts::{UserVault, UserVaultRegistry, UserVaultMetadata, UserIdentity};
use crate::state::{UserVaultPDA, PDAValidator};
use crate::errors::ErrorCode;

/// Close a user vault and return remaining tokens to user
pub fn close_user_vault(
    ctx: Context<CloseUserVault>,
) -> Result<()> {
    let user_vault = &mut ctx.accounts.user_vault;
    let registry = &mut ctx.accounts.registry;
    let metadata = &mut ctx.accounts.metadata;
    let identity = &mut ctx.accounts.identity;
    let user = &ctx.accounts.user;
    let token_mint = &ctx.accounts.token_mint;
    let vault_token_account = &ctx.accounts.vault_token_account;
    let user_token_account = &ctx.accounts.user_token_account;
    let vault_authority = &ctx.accounts.vault_authority;
    let token_program = &ctx.accounts.token_program;

    // Validate ownership
    require!(user_vault.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(metadata.is_owned_by(user.key), ErrorCode::Unauthorized);
    require!(identity.is_owned_by(user.key), ErrorCode::Unauthorized);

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

    // Generate vault authority seeds for CPI
    let vault_authority_seeds = &[
        b"user_vault_authority",
        user_vault.key().as_ref(),
        &[ctx.bumps.vault_authority],
    ];
    let signer_seeds = &[&vault_authority_seeds[..]];

    // Transfer any remaining tokens to user
    if vault_token_account.amount > 0 {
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

        transfer(cpi_ctx, vault_token_account.amount)?;

        msg!("Transferred {} remaining tokens to user", vault_token_account.amount);
    }

    // Close the vault token account
    let close_accounts = CloseAccount {
        account: vault_token_account.to_account_info(),
        destination: user.to_account_info(),
        authority: vault_authority.to_account_info(),
    };

    let close_ctx = CpiContext::new_with_signer(
        token_program.to_account_info(),
        close_accounts,
        signer_seeds,
    );

    close_account(close_ctx)?;

    // Deactivate vault before closing
    user_vault.deactivate()?;

    // Remove vault from registry
    registry.remove_vault(&user_vault.key())?;

    // Update user identity vault count
    identity.decrement_vault_count()?;

    msg!("User vault closed successfully");
    msg!("Vault: {}", user_vault.key());
    msg!("User: {}", user.key());
    msg!("Token: {}", token_mint.key());

    Ok(())
}

/// Context for closing user vault
#[derive(Accounts)]
pub struct CloseUserVault<'info> {
    #[account(
        mut,
        close = user,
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
        close = user,
        seeds = [b"user_vault_metadata", user_vault.key().as_ref()],
        bump = metadata.bump,
        has_one = user,
    )]
    pub metadata: Account<'info, UserVaultMetadata>,
    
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
    
    /// Vault's token account (must be empty or will be emptied)
    #[account(
        mut,
        token::mint = token_mint,
        seeds = [b"user_vault_token", user_vault.key().as_ref(), token_mint.key().as_ref()],
        bump,
    )]
    pub vault_token_account: Account<'info, TokenAccount>,
    
    /// User's token account (for remaining tokens)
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