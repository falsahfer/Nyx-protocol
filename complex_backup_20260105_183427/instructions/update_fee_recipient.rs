use anchor_lang::prelude::*;
use crate::{accounts::UpdateFeeRecipient, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<UpdateFeeRecipient>,
    new_fee_recipient: Pubkey,
) -> Result<()> {
    // Validate new fee recipient pubkey
    security::verify_pubkey(&new_fee_recipient)?;

    let old_recipient = ctx.accounts.privacy_vault.protocol_fee_recipient;
    
    // Update the protocol fee recipient
    ctx.accounts.privacy_vault.protocol_fee_recipient = new_fee_recipient;

    msg!(
        "Protocol fee recipient updated from {} to {}",
        old_recipient,
        new_fee_recipient
    );

    Ok(())
}