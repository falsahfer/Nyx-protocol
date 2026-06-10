use anchor_lang::prelude::*;
use crate::{contexts::{InitializeAuthorizedCallers, AddAuthorizedCaller, RemoveAuthorizedCaller}, state::AuthorizedCallers, errors::ErrorCode};

pub fn initialize_authorized_callers(ctx: Context<InitializeAuthorizedCallers>) -> Result<()> {
    // Initialize the authorized callers account
    ctx.accounts.authorized_callers.authority = ctx.accounts.privacy_vault.authority;
    ctx.accounts.authorized_callers.callers = Vec::new();
    
    msg!("Authorized callers initialized");
    Ok(())
}

pub fn add_authorized_caller(
    ctx: Context<AddAuthorizedCaller>,
    caller_program: Pubkey,
) -> Result<()> {
    // Check if caller already exists
    if ctx.accounts.authorized_callers.is_authorized(&caller_program) {
        return Err(ErrorCode::AlreadyAuthorized.into());
    }
    
    // Add the caller
    ctx.accounts.authorized_callers.callers.push(caller_program);
    
    msg!("Added authorized caller: {}", caller_program);
    Ok(())
}

pub fn remove_authorized_caller(
    ctx: Context<RemoveAuthorizedCaller>,
    caller_program: Pubkey,
) -> Result<()> {
    // Find and remove the caller
    let original_len = ctx.accounts.authorized_callers.callers.len();
    ctx.accounts.authorized_callers.callers.retain(|&caller| caller != caller_program);
    
    // Check if caller was found and removed
    if ctx.accounts.authorized_callers.callers.len() == original_len {
        return Err(ErrorCode::UnauthorizedCaller.into());
    }
    
    msg!("Removed authorized caller: {}", caller_program);
    Ok(())
}