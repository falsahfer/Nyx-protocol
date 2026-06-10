use anchor_lang::prelude::*;
use crate::{accounts::UpdateAuditor, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<UpdateAuditor>,
    new_auditor_pubkey: Option<Pubkey>,
) -> Result<()> {
    // Validate new auditor pubkey if provided
    if let Some(ref pubkey) = new_auditor_pubkey {
        security::verify_pubkey(pubkey)?;
    }

    // Update the auditor pubkey
    ctx.accounts.privacy_vault.auditor_pubkey = new_auditor_pubkey;

    if let Some(auditor) = new_auditor_pubkey {
        msg!("Auditor pubkey updated to: {}", auditor);
    } else {
        msg!("Auditor pubkey removed");
    }

    Ok(())
}