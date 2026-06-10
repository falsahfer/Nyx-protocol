use anchor_lang::prelude::*;
use crate::{contexts::UpdateFees, errors::ErrorCode, security::security};

pub fn handler(
    ctx: Context<UpdateFees>,
    new_fee_basis_points: u16,
) -> Result<()> {
    // 🔒 SECURITY FIX: Verify caller is the authority
    require!(
        ctx.accounts.authority.key() == ctx.accounts.privacy_vault.authority,
        ErrorCode::UnauthorizedAccess
    );
    
    // Validate fee basis points
    security::verify_fee_basis_points(new_fee_basis_points)?;
    
    // 🔒 SECURITY FIX: Additional validation for reasonable fee limits
    require!(
        new_fee_basis_points <= 1000, // Maximum 10% fee
        ErrorCode::InvalidFeeBasisPoints
    );

    let old_fee = ctx.accounts.privacy_vault.deposit_fee_basis_points;
    
    // 🔒 SECURITY FIX: Prevent drastic fee changes without warning
    if old_fee > 0 {
        let fee_change_ratio = if new_fee_basis_points > old_fee {
            new_fee_basis_points / old_fee
        } else {
            old_fee / new_fee_basis_points.max(1)
        };
        
        // Warn about large fee changes
        if fee_change_ratio > 5 {
            msg!("WARNING: Large fee change detected - from {}bp to {}bp", old_fee, new_fee_basis_points);
        }
    }
    
    // Update the deposit fee basis points
    ctx.accounts.privacy_vault.deposit_fee_basis_points = new_fee_basis_points;

    msg!(
        "Deposit fee updated from {}bp ({}%) to {}bp ({}%) by authority {}",
        old_fee,
        old_fee as f64 / 100.0,
        new_fee_basis_points,
        new_fee_basis_points as f64 / 100.0,
        ctx.accounts.authority.key()
    );

    Ok(())
}