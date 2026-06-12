use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use crate::state::PrivacyVaultState;

#[derive(Accounts)]
#[instruction(auditor_pubkey: Option<Pubkey>, protocol_fee_recipient: Pubkey)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = PrivacyVaultState::SPACE,
        seeds = [b"privacy_vault"],
        bump
    )]
    pub privacy_vault: Account<'info, PrivacyVaultState>,

    /// CHECK: The pSOL mint. Manually allocated and initialised in the handler
    /// because anchor-spl 0.32's `init`/`mint::...` constraints don't yet
    /// support enabling the Token-2022 `ConfidentialTransferMint` extension
    /// (anchor-spl/confidential_transfer.rs is empty pending an spl-labs PR).
    /// The handler allocates space for `Mint + ConfidentialTransferMint`, runs
    /// `confidential_transfer::initialize_mint`, then `initialize_mint2`.
    #[account(
        mut,
        seeds = [b"psol_mint"],
        bump,
    )]
    pub mint: UncheckedAccount<'info>,

    /// CHECK: Protocol fee recipient — must be a system-owned account that
    /// can receive lamports (a regular wallet or a Squads-style multisig
    /// vault PDA). Stored on PrivacyVaultState for use by `deposit` /
    /// `withdraw` fee transfers.
    pub protocol_fee_recipient: AccountInfo<'info>,

    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}
