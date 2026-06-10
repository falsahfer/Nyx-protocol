//! Token (non-SOL) withdrawal from privacy vault — STUBBED.
//!
//! TODO(token-2022): Original calls Token-2022 confidential `withdraw` then
//! debits the privacy token vault. Rewrite for `spl-token-2022` v8.
//! Original lives in git at `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::WithdrawToken;

pub fn handler(
    _ctx: Context<WithdrawToken>,
    _token_symbol: String,
    _amount: u64,
) -> Result<()> {
    msg!("withdraw_token: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
