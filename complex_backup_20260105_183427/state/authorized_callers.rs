use anchor_lang::prelude::*;

/// Account to store authorized programs that can call CPI unwrap
#[account]
pub struct AuthorizedCallers {
    /// The authority that can update the authorized callers list
    pub authority: Pubkey,
    
    /// List of program IDs authorized to call CPI unwrap
    pub callers: Vec<Pubkey>,
    
    /// Reserved space for future extensions
    pub reserved: [u8; 64],
}

impl AuthorizedCallers {
    pub const SPACE: usize = 8 + // discriminator
        32 + // authority
        4 + // Vec length
        (32 * 20) + // space for up to 20 authorized programs
        64; // reserved space
        
    /// Check if a program is authorized to call CPI unwrap
    pub fn is_authorized(&self, program_id: &Pubkey) -> bool {
        self.callers.contains(program_id)
    }
    
    /// Add a new authorized program
    pub fn add_authorized_program(&mut self, program_id: Pubkey) -> Result<()> {
        require!(
            !self.callers.contains(&program_id),
            crate::errors::ErrorCode::ProgramAlreadyAuthorized
        );
        
        require!(
            self.callers.len() < 20,
            crate::errors::ErrorCode::TooManyAuthorizedPrograms
        );
        
        self.callers.push(program_id);
        Ok(())
    }
    
    /// Remove an authorized program
    pub fn remove_authorized_program(&mut self, program_id: &Pubkey) -> Result<()> {
        if let Some(pos) = self.callers.iter().position(|x| x == program_id) {
            self.callers.remove(pos);
            Ok(())
        } else {
            Err(crate::errors::ErrorCode::ProgramNotAuthorized.into())
        }
    }
}