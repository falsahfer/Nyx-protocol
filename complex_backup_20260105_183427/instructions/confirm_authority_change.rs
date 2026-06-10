use anchor_lang::prelude::*;
use crate::{accounts::ConfirmAuthorityChange, errors::ErrorCode};

pub fn handler(ctx: Context<ConfirmAuthorityChange>) -> Result<()> {
    let pending_authority = ctx.accounts.privacy_vault.pending_authority.unwrap();
    let clock = Clock::get()?;
    
    // Check if enough time has passed (24 hours minimum for security)
    let time_elapsed = clock.unix_timestamp - pending_authority.proposed_at;
    require!(
        time_elapsed >= 24 * 60 * 60, // 24 hours in seconds
        ErrorCode::AuthorityChangeTimeout
    );

    let old_authority = ctx.accounts.privacy_vault.authority;
    
    // Update authority
    ctx.accounts.privacy_vault.authority = ctx.accounts.new_authority.key();
    
    // Clear pending authority
    ctx.accounts.privacy_vault.pending_authority = None;

    msg!(
        "Authority changed from {} to {}",
        old_authority,
        ctx.accounts.new_authority.key()
    );

    Ok(())
}