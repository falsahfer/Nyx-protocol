use anchor_lang::prelude::*;

/// PDA derivation utilities for the User Vault System
/// This module provides centralized PDA derivation functions for all user vault related accounts

pub struct UserVaultPDA;

impl UserVaultPDA {
    /// Derive PDA for User Vault
    /// Seeds: ["user_vault", token_mint, user]
    pub fn derive_user_vault(
        program_id: &Pubkey,
        user: &Pubkey,
        token_mint: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault",
                user.as_ref(),
                token_mint.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for User Vault Registry
    /// Seeds: ["user_vault_registry"]
    pub fn derive_user_vault_registry(
        program_id: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[b"user_vault_registry"],
            program_id,
        )
    }

    /// Derive PDA for User Vault Metadata
    /// Seeds: ["user_vault_metadata", vault_pda]
    pub fn derive_user_vault_metadata(
        program_id: &Pubkey,
        vault_pda: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault_metadata",
                vault_pda.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for User Identity
    /// Seeds: ["user_identity", user]
    pub fn derive_user_identity(
        program_id: &Pubkey,
        user: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_identity",
                user.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for User Vault Token Account
    /// Seeds: ["user_vault_token", vault_pda, token_mint]
    pub fn derive_user_vault_token_account(
        program_id: &Pubkey,
        vault_pda: &Pubkey,
        token_mint: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault_token",
                vault_pda.as_ref(),
                token_mint.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for User Vault Authority
    /// Seeds: ["user_vault_authority", vault_pda]
    pub fn derive_user_vault_authority(
        program_id: &Pubkey,
        vault_pda: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_vault_authority",
                vault_pda.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for User Session
    /// Seeds: ["user_session", user, session_id]
    pub fn derive_user_session(
        program_id: &Pubkey,
        user: &Pubkey,
        session_id: &[u8; 32],
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_session",
                user.as_ref(),
                session_id,
            ],
            program_id,
        )
    }

    /// Derive PDA for User Analytics
    /// Seeds: ["user_analytics", user]
    pub fn derive_user_analytics(
        program_id: &Pubkey,
        user: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"user_analytics",
                user.as_ref(),
            ],
            program_id,
        )
    }

    /// Derive PDA for Token Analytics
    /// Seeds: ["token_analytics", token_mint]
    pub fn derive_token_analytics(
        program_id: &Pubkey,
        token_mint: &Pubkey,
    ) -> (Pubkey, u8) {
        Pubkey::find_program_address(
            &[
                b"token_analytics",
                token_mint.as_ref(),
            ],
            program_id,
        )
    }
}

/// PDA validation utilities
pub struct PDAValidator;

impl PDAValidator {
    /// Validate user vault PDA
    pub fn validate_user_vault(
        program_id: &Pubkey,
        user_vault: &Pubkey,
        user: &Pubkey,
        token_mint: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_vault(program_id, user, token_mint);
        
        require!(
            *user_vault == expected_pda,
            crate::errors::ErrorCode::InvalidUserVaultPDA
        );
        
        Ok(bump)
    }

    /// Validate user vault registry PDA
    pub fn validate_user_vault_registry(
        program_id: &Pubkey,
        registry: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_vault_registry(program_id);
        
        require!(
            *registry == expected_pda,
            crate::errors::ErrorCode::InvalidUserVaultRegistryPDA
        );
        
        Ok(bump)
    }

    /// Validate user vault metadata PDA
    pub fn validate_user_vault_metadata(
        program_id: &Pubkey,
        metadata: &Pubkey,
        vault_pda: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_vault_metadata(program_id, vault_pda);
        
        require!(
            *metadata == expected_pda,
            crate::errors::ErrorCode::InvalidUserVaultMetadataPDA
        );
        
        Ok(bump)
    }

    /// Validate user identity PDA
    pub fn validate_user_identity(
        program_id: &Pubkey,
        identity: &Pubkey,
        user: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_identity(program_id, user);
        
        require!(
            *identity == expected_pda,
            crate::errors::ErrorCode::InvalidUserIdentityPDA
        );
        
        Ok(bump)
    }

    /// Validate user vault token account PDA
    pub fn validate_user_vault_token_account(
        program_id: &Pubkey,
        token_account: &Pubkey,
        vault_pda: &Pubkey,
        token_mint: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_vault_token_account(program_id, vault_pda, token_mint);
        
        require!(
            *token_account == expected_pda,
            crate::errors::ErrorCode::InvalidUserVaultTokenAccountPDA
        );
        
        Ok(bump)
    }

    /// Validate user vault authority PDA
    pub fn validate_user_vault_authority(
        program_id: &Pubkey,
        authority: &Pubkey,
        vault_pda: &Pubkey,
    ) -> Result<u8> {
        let (expected_pda, bump) = UserVaultPDA::derive_user_vault_authority(program_id, vault_pda);
        
        require!(
            *authority == expected_pda,
            crate::errors::ErrorCode::InvalidUserVaultAuthorityPDA
        );
        
        Ok(bump)
    }
}

/// PDA generation utilities for batch operations
pub struct PDAGenerator;

impl PDAGenerator {
    /// Generate all PDAs for a user vault system
    pub fn generate_user_vault_pdas(
        program_id: &Pubkey,
        user: &Pubkey,
        token_mint: &Pubkey,
    ) -> UserVaultPDAs {
        let (user_vault, user_vault_bump) = UserVaultPDA::derive_user_vault(program_id, user, token_mint);
        let (registry, registry_bump) = UserVaultPDA::derive_user_vault_registry(program_id);
        let (metadata, metadata_bump) = UserVaultPDA::derive_user_vault_metadata(program_id, &user_vault);
        let (identity, identity_bump) = UserVaultPDA::derive_user_identity(program_id, user);
        let (vault_token_account, vault_token_bump) = UserVaultPDA::derive_user_vault_token_account(program_id, &user_vault, token_mint);
        let (vault_authority, vault_authority_bump) = UserVaultPDA::derive_user_vault_authority(program_id, &user_vault);

        UserVaultPDAs {
            user_vault: (user_vault, user_vault_bump),
            registry: (registry, registry_bump),
            metadata: (metadata, metadata_bump),
            identity: (identity, identity_bump),
            vault_token_account: (vault_token_account, vault_token_bump),
            vault_authority: (vault_authority, vault_authority_bump),
        }
    }

    /// Generate PDAs for all user vaults
    pub fn generate_all_user_vault_pdas(
        program_id: &Pubkey,
        user: &Pubkey,
        token_mints: &[Pubkey],
    ) -> Vec<UserVaultPDAs> {
        token_mints
            .iter()
            .map(|token_mint| Self::generate_user_vault_pdas(program_id, user, token_mint))
            .collect()
    }

    /// Generate PDAs for user analytics
    pub fn generate_user_analytics_pdas(
        program_id: &Pubkey,
        user: &Pubkey,
    ) -> UserAnalyticsPDAs {
        let (user_analytics, user_analytics_bump) = UserVaultPDA::derive_user_analytics(program_id, user);
        let (identity, identity_bump) = UserVaultPDA::derive_user_identity(program_id, user);

        UserAnalyticsPDAs {
            user_analytics: (user_analytics, user_analytics_bump),
            identity: (identity, identity_bump),
        }
    }

    /// Generate PDAs for token analytics
    pub fn generate_token_analytics_pdas(
        program_id: &Pubkey,
        token_mint: &Pubkey,
    ) -> TokenAnalyticsPDAs {
        let (token_analytics, token_analytics_bump) = UserVaultPDA::derive_token_analytics(program_id, token_mint);

        TokenAnalyticsPDAs {
            token_analytics: (token_analytics, token_analytics_bump),
        }
    }
}

/// Structure containing all PDAs for a user vault
#[derive(Debug, Clone)]
pub struct UserVaultPDAs {
    pub user_vault: (Pubkey, u8),
    pub registry: (Pubkey, u8),
    pub metadata: (Pubkey, u8),
    pub identity: (Pubkey, u8),
    pub vault_token_account: (Pubkey, u8),
    pub vault_authority: (Pubkey, u8),
}

/// Structure containing PDAs for user analytics
#[derive(Debug, Clone)]
pub struct UserAnalyticsPDAs {
    pub user_analytics: (Pubkey, u8),
    pub identity: (Pubkey, u8),
}

/// Structure containing PDAs for token analytics
#[derive(Debug, Clone)]
pub struct TokenAnalyticsPDAs {
    pub token_analytics: (Pubkey, u8),
}

/// PDA seed constants for consistency
pub mod seeds {
    pub const USER_VAULT: &[u8] = b"user_vault";
    pub const USER_VAULT_REGISTRY: &[u8] = b"user_vault_registry";
    pub const USER_VAULT_METADATA: &[u8] = b"user_vault_metadata";
    pub const USER_IDENTITY: &[u8] = b"user_identity";
    pub const USER_VAULT_TOKEN: &[u8] = b"user_vault_token";
    pub const USER_VAULT_AUTHORITY: &[u8] = b"user_vault_authority";
    pub const USER_SESSION: &[u8] = b"user_session";
    pub const USER_ANALYTICS: &[u8] = b"user_analytics";
    pub const TOKEN_ANALYTICS: &[u8] = b"token_analytics";
}

/// PDA validation error messages
pub mod validation {
    pub const INVALID_USER_VAULT_PDA: &str = "Invalid user vault PDA";
    pub const INVALID_USER_VAULT_REGISTRY_PDA: &str = "Invalid user vault registry PDA";
    pub const INVALID_USER_VAULT_METADATA_PDA: &str = "Invalid user vault metadata PDA";
    pub const INVALID_USER_IDENTITY_PDA: &str = "Invalid user identity PDA";
    pub const INVALID_USER_VAULT_TOKEN_ACCOUNT_PDA: &str = "Invalid user vault token account PDA";
    pub const INVALID_USER_VAULT_AUTHORITY_PDA: &str = "Invalid user vault authority PDA";
}

/// Helper functions for PDA operations
pub struct PDAHelpers;

impl PDAHelpers {
    /// Get all user vault PDAs for a given user
    pub fn get_user_vault_pdas_for_user(
        program_id: &Pubkey,
        user: &Pubkey,
        supported_tokens: &[Pubkey],
    ) -> Vec<UserVaultPDAs> {
        PDAGenerator::generate_all_user_vault_pdas(program_id, user, supported_tokens)
    }

    /// Check if a PDA is valid for a given seed pattern
    pub fn is_valid_pda(
        program_id: &Pubkey,
        pda: &Pubkey,
        seeds: &[&[u8]],
    ) -> bool {
        let (expected_pda, _) = Pubkey::find_program_address(seeds, program_id);
        *pda == expected_pda
    }

    /// Generate seeds for user vault
    pub fn user_vault_seeds<'a>(user: &'a Pubkey, token_mint: &'a Pubkey) -> Vec<&'a [u8]> {
        vec![
            seeds::USER_VAULT,
            user.as_ref(),
            token_mint.as_ref(),
        ]
    }

    /// Generate seeds for user vault registry
    pub fn user_vault_registry_seeds<'a>() -> Vec<&'a [u8]> {
        vec![seeds::USER_VAULT_REGISTRY]
    }

    /// Generate seeds for user vault metadata
    pub fn user_vault_metadata_seeds<'a>(vault_pda: &'a Pubkey) -> Vec<&'a [u8]> {
        vec![
            seeds::USER_VAULT_METADATA,
            vault_pda.as_ref(),
        ]
    }

    /// Generate seeds for user identity
    pub fn user_identity_seeds<'a>(user: &'a Pubkey) -> Vec<&'a [u8]> {
        vec![
            seeds::USER_IDENTITY,
            user.as_ref(),
        ]
    }

    /// Generate seeds for user vault token account
    pub fn user_vault_token_account_seeds<'a>(vault_pda: &'a Pubkey, token_mint: &'a Pubkey) -> Vec<&'a [u8]> {
        vec![
            seeds::USER_VAULT_TOKEN,
            vault_pda.as_ref(),
            token_mint.as_ref(),
        ]
    }

    /// Generate seeds for user vault authority
    pub fn user_vault_authority_seeds(vault_pda: &Pubkey) -> Vec<&[u8]> {
        vec![
            seeds::USER_VAULT_AUTHORITY,
            vault_pda.as_ref(),
        ]
    }
}