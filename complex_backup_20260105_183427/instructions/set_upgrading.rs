use anchor_lang::prelude::*;
use crate::{accounts::SetUpgrading, state::ProgramState};

pub fn handler(ctx: Context<SetUpgrading>) -> Result<()> {
    // Set program state to upgrading
    ctx.accounts.privacy_vault.program_state = ProgramState::Upgrading;

    msg!("Program has been set to upgrading state by authority: {}", ctx.accounts.authority.key());

    Ok(())
}