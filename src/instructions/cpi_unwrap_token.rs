//! CPI unwrap of a non-SOL privacy token — STUBBED.
//!
//! TODO(token-2022): Rewrite against `spl-token-2022` v8. Original body lives
//! in git at `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::CPIUnwrapToken;

pub fn handler(
    _ctx: Context<CPIUnwrapToken>,
    _amount: u64,
    _recipient: Pubkey,
) -> Result<()> {
    msg!("cpi_unwrap_token: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
