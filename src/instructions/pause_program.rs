use anchor_lang::prelude::*;
use crate::{contexts::PauseProgram, state::ProgramState};

pub fn handler(ctx: Context<PauseProgram>) -> Result<()> {
    // Set program state to paused
    ctx.accounts.privacy_vault.program_state = ProgramState::Paused;

    msg!("Program has been paused by authority: {}", ctx.accounts.authority.key());

    Ok(())
}