//! Confidential pSOL → SOL withdraw — STUBBED for the Token-2022 wiring.
//!
//! TODO(token-2022): Original body calls the Token-2022 ConfidentialTransfer
//! `withdraw` instruction and then debits the privacy vault's lamports.
//! Rewrite for `spl-token-2022` v8, then restore the lamport-return path.
//!
//! Original implementation is preserved in git at commit `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::Withdraw;

pub fn handler(_ctx: Context<Withdraw>, _amount: u64) -> Result<()> {
    msg!("withdraw: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
