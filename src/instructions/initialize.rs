//! Initialize the privacy vault — STUBBED for the Token-2022 wiring.
//!
//! TODO(token-2022): Original body initialises the privacy vault state AND
//! initialises the pSOL mint's Token-2022 ConfidentialTransfer extension
//! (`initialize_confidential_transfer_mint`, `enable_confidential_transfers`,
//! `initialize_confidential_transfer_fee_config`). The CT-mint init calls
//! don't compile against `spl-token-2022` v8. Rewrite for the current API,
//! then restore the vault-state setup at the top of the original body
//! (program-state, rate-limit config, authority, fee recipient, mint pubkey).
//!
//! Original implementation is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::Initialize;

/// Fixed deposit fee (0.5%)
pub const DEPOSIT_FEE_BASIS_POINTS: u16 = 50;

pub fn handler(
    _ctx: Context<Initialize>,
    _auditor_pubkey: Option<Pubkey>,
    _protocol_fee_recipient: Pubkey,
) -> Result<()> {
    msg!("initialize: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
