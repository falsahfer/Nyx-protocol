//! Token-2022 ConfidentialTransfer handler — STUBBED.
//!
//! TODO(token-2022): The original body wires the SPL Token-2022 confidential
//! transfer extension (`transfer`, `apply_pending_balance`, `ConfidentialTransferAccount`,
//! `StateWithExtensions`). Those paths/signatures have changed in
//! `spl-token-2022` v8 (renamed instructions, `BaseStateWithExtensions` trait
//! reshape, `enable_confidential_credits`, etc.). Rewrite this handler in a
//! dedicated session against the current API, then delete the stub.
//!
//! Original implementation is preserved in git at commit `2c4aa78`
//! and in `complex_backup_20260105_183427/instructions/confidential_transfer.rs`.

use anchor_lang::prelude::*;
use crate::contexts::ConfidentialTransfer;

pub fn handler(_ctx: Context<ConfidentialTransfer>, _proof_data: Vec<u8>) -> Result<()> {
    msg!("confidential_transfer: stubbed pending Token-2022 v8 rewrite");
    Ok(())
}
