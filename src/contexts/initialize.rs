use anchor_lang::prelude::*;
use anchor_spl::token_2022::Token2022;
use anchor_spl::token_interface::Mint;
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
    
    #[account(
        init,
        payer = authority,
        mint::decimals = 9,
        mint::authority = privacy_vault,
        mint::token_program = token_program,
    )]
    pub mint: InterfaceAccount<'info, Mint>,
    
    /// CHECK: Protocol fee recipient - validated in instruction
    pub protocol_fee_recipient: AccountInfo<'info>,
    
    /// CHECK: Auditor pubkey - validated in instruction if provided
    pub auditor: Option<AccountInfo<'info>>,
    
    pub token_program: Program<'info, Token2022>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}