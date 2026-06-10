use anchor_lang::prelude::*;
use crate::{contexts::UnpauseProgram, state::ProgramState};

pub fn handler(ctx: Context<UnpauseProgram>) -> Result<()> {
    // Set program state to active
    ctx.accounts.privacy_vault.program_state = ProgramState::Active;

    msg!("Program has been unpaused by authority: {}", ctx.accounts.authority.key());

    Ok(())
}