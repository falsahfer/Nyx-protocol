use anchor_lang::prelude::*;
use crate::{accounts::ProposeNewAuthority, errors::ErrorCode, security::security, state::PendingAuthority};

pub fn handler(
    ctx: Context<ProposeNewAuthority>,
    new_authority: Pubkey,
) -> Result<()> {
    // Validate new authority pubkey
    security::verify_pubkey(&new_authority)?;

    // Cannot propose the same authority
    require!(
        new_authority != ctx.accounts.privacy_vault.authority,
        ErrorCode::InvalidAuthorityChange
    );

    let clock = Clock::get()?;
    
    // Set pending authority change
    ctx.accounts.privacy_vault.pending_authority = Some(PendingAuthority {
        new_authority,
        proposed_at: clock.unix_timestamp,
    });

    msg!(
        "New authority {} proposed by current authority: {}. Must be confirmed by the new authority.",
        new_authority,
        ctx.accounts.authority.key()
    );

    Ok(())
}