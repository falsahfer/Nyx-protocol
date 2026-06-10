//! SOL → confidential pSOL deposit — STUBBED for the Token-2022 wiring.
//!
//! TODO(token-2022): Original body does a SOL transfer to the privacy vault
//! plus an `apply_pending_balance` / `deposit` call into the Token-2022
//! ConfidentialTransfer extension. The CT calls don't compile against
//! `spl-token-2022` v8. Rewrite in a dedicated session, then restore the
//! lamport-transfer + fee math.
//!
//! Original implementation is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::Deposit;

pub fn handler(_ctx: Context<Deposit>, _amount: u64) -> Result<()> {
    msg!("deposit: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
