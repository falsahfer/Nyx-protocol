//! Fixed-denomination deposit (0.1/0.5/1/5/10 SOL) — STUBBED.
//!
//! TODO(token-2022): Original validates a denomination index, transfers
//! SOL, and wires the Token-2022 ConfidentialTransfer deposit path. Rewrite
//! against `spl-token-2022` v8. Original lives in git at `2c4aa78`.

use anchor_lang::prelude::*;
use crate::contexts::DepositFixedDenomination;

pub fn handle_deposit_fixed_denomination(
    _ctx: Context<DepositFixedDenomination>,
    _denomination_index: u8,
) -> Result<()> {
    msg!("deposit_fixed_denomination: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
