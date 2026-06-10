//! Token (non-SOL) deposit to privacy vault — STUBBED.
//!
//! TODO(token-2022): Original calls deprecated `anchor_spl::token_2022::transfer`
//! (should be `transfer_checked`) and wires Token-2022 confidential deposit.
//! Rewrite for the current API. Original lives in git at `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::DepositToken;

pub fn handler(
    _ctx: Context<DepositToken>,
    _token_symbol: String,
    _amount: u64,
) -> Result<()> {
    msg!("deposit_token: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
