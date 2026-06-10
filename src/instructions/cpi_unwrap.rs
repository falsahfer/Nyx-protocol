//! CPI unwrap (confidential pSOL → caller-specified recipient) — STUBBED.
//!
//! TODO(token-2022): Rewrite against `spl-token-2022` v8 confidential transfer
//! `withdraw` API. Original body lives in git at `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::CPIUnwrap;

pub fn handler(
    _ctx: Context<CPIUnwrap>,
    _amount: u64,
    _recipient: Pubkey,
) -> Result<()> {
    msg!("cpi_unwrap: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
