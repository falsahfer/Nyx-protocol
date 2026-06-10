//! pSOL Privacy Token — program entrypoint.
//!
//! Architecture: Token-2022 ConfidentialTransfer-based privacy primitive plus
//! per-user vaults, fixed-denomination deposits, a built-in relayer registry,
//! pause/upgrade controls, and a two-step authority transfer. Instruction
//! handlers live under `instructions/`; `#[derive(Accounts)]` contexts live
//! under `accounts/`; on-chain state lives under `state/`; security helpers
//! under `security/`.

use anchor_lang::prelude::*;

pub mod contexts;
pub mod instructions;
pub mod state;
pub mod security;
pub mod errors;

// Bring Accounts derive structs into scope for the #[program] module below.
use crate::contexts::*;
// User-vault Accounts contexts are defined inline alongside their handlers
// rather than in `contexts/`; bring them in via wildcard so Anchor's macro can
// also find the auto-generated `__client_accounts_X` helper modules.
use crate::instructions::initialize_user_vault::*;
use crate::instructions::deposit_to_user_vault::*;
use crate::instructions::withdraw_from_user_vault::*;
use crate::instructions::close_user_vault::*;
use crate::instructions::update_user_vault_metadata::*;
use crate::instructions::migrate_user_vault::*;
use crate::instructions::relayer_fee_protection::*;
// Bring custom arg/return types into scope. `NotificationPreferences` lives in
// `contexts::user_vault_metadata`; `RelayerFeeInfo` lives in `state::relayer`.
use crate::state::*;
use crate::contexts::NotificationPreferences;

declare_id!("HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4");

#[program]
pub mod psol_privacy_token {
    use super::*;

    // ----- Initialisation -----------------------------------------------------

    pub fn initialize(
        ctx: Context<Initialize>,
        auditor_pubkey: Option<Pubkey>,
        protocol_fee_recipient: Pubkey,
    ) -> Result<()> {
        instructions::initialize::handler(ctx, auditor_pubkey, protocol_fee_recipient)
    }

    pub fn initialize_token_vault(
        ctx: Context<InitializeTokenVault>,
        token_symbol: String,
        deposit_fee_basis_points: u16,
    ) -> Result<()> {
        instructions::initialize_token_vault::handler(ctx, token_symbol, deposit_fee_basis_points)
    }

    pub fn initialize_authorized_callers(ctx: Context<InitializeAuthorizedCallers>) -> Result<()> {
        instructions::cpi_authorization::initialize_authorized_callers(ctx)
    }

    pub fn initialize_relayer_registry(
        ctx: Context<InitializeRelayerRegistry>,
        max_relayers: u16,
        min_stake_amount: u64,
        default_fee_rate_bp: u16,
        direct_fee_transfer: bool,
    ) -> Result<()> {
        instructions::relayer::initialize_relayer_registry(
            ctx,
            max_relayers,
            min_stake_amount,
            default_fee_rate_bp,
            direct_fee_transfer,
        )
    }

    pub fn initialize_fee_tracker(
        ctx: Context<InitializeFeeTracker>,
        max_tracked_transactions: u16,
    ) -> Result<()> {
        instructions::relayer::initialize_fee_tracker(ctx, max_tracked_transactions)
    }

    pub fn initialize_user_vault_registry(
        ctx: Context<InitializeUserVaultRegistry>,
        max_vaults: u64,
    ) -> Result<()> {
        instructions::initialize_user_vault::initialize_user_vault_registry(ctx, max_vaults)
    }

    pub fn initialize_user_vault(
        ctx: Context<InitializeUserVault>,
        name: String,
        description: String,
    ) -> Result<()> {
        instructions::initialize_user_vault::initialize_user_vault(ctx, name, description)
    }

    pub fn initialize_user_identity(
        ctx: Context<InitializeUserIdentity>,
        additional_data: Option<Vec<u8>>,
    ) -> Result<()> {
        instructions::initialize_user_vault::initialize_user_identity(ctx, additional_data)
    }

    // ----- Privacy vault: SOL ↔ confidential pSOL -----------------------------

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        instructions::deposit::handler(ctx, amount)
    }

    pub fn withdraw(ctx: Context<Withdraw>, amount: u64) -> Result<()> {
        instructions::withdraw::handler(ctx, amount)
    }

    pub fn deposit_fixed_denomination(
        ctx: Context<DepositFixedDenomination>,
        denomination_index: u8,
    ) -> Result<()> {
        instructions::deposit_fixed_denomination::handle_deposit_fixed_denomination(
            ctx,
            denomination_index,
        )
    }

    pub fn confidential_transfer(
        ctx: Context<ConfidentialTransfer>,
        proof_data: Vec<u8>,
    ) -> Result<()> {
        instructions::confidential_transfer::handler(ctx, proof_data)
    }

    // ----- Token (SPL) vault operations ---------------------------------------

    pub fn deposit_token(
        ctx: Context<DepositToken>,
        token_symbol: String,
        amount: u64,
    ) -> Result<()> {
        instructions::deposit_token::handler(ctx, token_symbol, amount)
    }

    pub fn withdraw_token(
        ctx: Context<WithdrawToken>,
        token_symbol: String,
        amount: u64,
    ) -> Result<()> {
        instructions::withdraw_token::handler(ctx, token_symbol, amount)
    }

    // ----- Per-user vault operations ------------------------------------------

    pub fn deposit_to_user_vault(ctx: Context<DepositToUserVault>, amount: u64) -> Result<()> {
        instructions::deposit_to_user_vault::deposit_to_user_vault(ctx, amount)
    }

    pub fn withdraw_from_user_vault(
        ctx: Context<WithdrawFromUserVault>,
        amount: u64,
    ) -> Result<()> {
        instructions::withdraw_from_user_vault::withdraw_from_user_vault(ctx, amount)
    }

    pub fn close_user_vault(ctx: Context<CloseUserVault>) -> Result<()> {
        instructions::close_user_vault::close_user_vault(ctx)
    }

    pub fn migrate_user_vault(
        ctx: Context<MigrateUserVault>,
        migration_type: u8,
        new_token_mint: Option<Pubkey>,
    ) -> Result<()> {
        instructions::migrate_user_vault::migrate_user_vault(ctx, migration_type, new_token_mint)
    }

    pub fn update_user_vault_metadata(
        ctx: Context<UpdateUserVaultMetadata>,
        name: Option<String>,
        description: Option<String>,
        category: Option<String>,
        is_visible: Option<bool>,
        is_pinned: Option<bool>,
        color_code: Option<String>,
        icon_id: Option<String>,
        privacy_level: Option<u8>,
        auto_deposit_enabled: Option<bool>,
        auto_withdraw_enabled: Option<bool>,
        max_balance_limit: Option<u64>,
        min_balance_threshold: Option<u64>,
        notification_preferences: Option<NotificationPreferences>,
    ) -> Result<()> {
        instructions::update_user_vault_metadata::update_user_vault_metadata(
            ctx,
            name,
            description,
            category,
            is_visible,
            is_pinned,
            color_code,
            icon_id,
            privacy_level,
            auto_deposit_enabled,
            auto_withdraw_enabled,
            max_balance_limit,
            min_balance_threshold,
            notification_preferences,
        )
    }

    pub fn add_vault_tag(ctx: Context<UpdateUserVaultMetadata>, tag: String) -> Result<()> {
        instructions::update_user_vault_metadata::add_vault_tag(ctx, tag)
    }

    pub fn remove_vault_tag(ctx: Context<UpdateUserVaultMetadata>, tag: String) -> Result<()> {
        instructions::update_user_vault_metadata::remove_vault_tag(ctx, tag)
    }

    // ----- Relayer registry & fee tracking ------------------------------------

    pub fn register_relayer(
        ctx: Context<RegisterRelayer>,
        fee_rate_bp: u16,
        min_transaction_amount: u64,
        max_transaction_amount: u64,
        stake_amount: u64,
    ) -> Result<()> {
        instructions::relayer::register_relayer(
            ctx,
            fee_rate_bp,
            min_transaction_amount,
            max_transaction_amount,
            stake_amount,
        )
    }

    pub fn execute_relayed_transaction(
        ctx: Context<ExecuteRelayedTransaction>,
        transaction_amount: u64,
        user_signature: [u8; 64],
        instruction_data: Vec<u8>,
    ) -> Result<()> {
        instructions::relayer::execute_relayed_transaction(
            ctx,
            transaction_amount,
            user_signature,
            instruction_data,
        )
    }

    pub fn update_relayer_registry_config(
        ctx: Context<UpdateRelayerRegistryConfig>,
        auto_selection_enabled: Option<bool>,
        selection_algorithm: Option<u8>,
        min_stake_amount: Option<u64>,
        default_fee_rate_bp: Option<u16>,
        direct_fee_transfer: Option<bool>,
    ) -> Result<()> {
        instructions::relayer::update_relayer_registry_config(
            ctx,
            auto_selection_enabled,
            selection_algorithm,
            min_stake_amount,
            default_fee_rate_bp,
            direct_fee_transfer,
        )
    }

    pub fn remove_relayer(ctx: Context<RemoveRelayer>, relayer_pubkey: Pubkey) -> Result<()> {
        instructions::relayer::remove_relayer(ctx, relayer_pubkey)
    }

    pub fn deposit_with_relayer_protection(
        ctx: Context<DepositWithRelayer>,
        amount: u64,
        relayer_fee_info: Option<RelayerFeeInfo>,
    ) -> Result<()> {
        instructions::relayer_fee_protection::deposit_with_relayer_protection(
            ctx,
            amount,
            relayer_fee_info,
        )
    }

    // ----- CPI authorisation & unwrap paths -----------------------------------

    pub fn add_authorized_caller(
        ctx: Context<AddAuthorizedCaller>,
        caller_program: Pubkey,
    ) -> Result<()> {
        instructions::cpi_authorization::add_authorized_caller(ctx, caller_program)
    }

    pub fn remove_authorized_caller(
        ctx: Context<RemoveAuthorizedCaller>,
        caller_program: Pubkey,
    ) -> Result<()> {
        instructions::cpi_authorization::remove_authorized_caller(ctx, caller_program)
    }

    pub fn cpi_unwrap(ctx: Context<CPIUnwrap>, amount: u64, recipient: Pubkey) -> Result<()> {
        instructions::cpi_unwrap::handler(ctx, amount, recipient)
    }

    pub fn cpi_unwrap_token(
        ctx: Context<CPIUnwrapToken>,
        amount: u64,
        recipient: Pubkey,
    ) -> Result<()> {
        instructions::cpi_unwrap_token::handler(ctx, amount, recipient)
    }

    // ----- Admin: program state, authority, parameters ------------------------

    pub fn pause_program(ctx: Context<PauseProgram>) -> Result<()> {
        instructions::pause_program::handler(ctx)
    }

    pub fn unpause_program(ctx: Context<UnpauseProgram>) -> Result<()> {
        instructions::unpause_program::handler(ctx)
    }

    pub fn set_upgrading(ctx: Context<SetUpgrading>) -> Result<()> {
        instructions::set_upgrading::handler(ctx)
    }

    pub fn propose_new_authority(
        ctx: Context<ProposeNewAuthority>,
        new_authority: Pubkey,
    ) -> Result<()> {
        instructions::propose_new_authority::handler(ctx, new_authority)
    }

    pub fn confirm_authority_change(ctx: Context<ConfirmAuthorityChange>) -> Result<()> {
        instructions::confirm_authority_change::handler(ctx)
    }

    pub fn update_auditor(
        ctx: Context<UpdateAuditor>,
        new_auditor_pubkey: Option<Pubkey>,
    ) -> Result<()> {
        instructions::update_auditor::handler(ctx, new_auditor_pubkey)
    }

    pub fn update_fees(ctx: Context<UpdateFees>, new_fee_basis_points: u16) -> Result<()> {
        instructions::update_fees::handler(ctx, new_fee_basis_points)
    }

    pub fn update_fee_recipient(
        ctx: Context<UpdateFeeRecipient>,
        new_fee_recipient: Pubkey,
    ) -> Result<()> {
        instructions::update_fee_recipient::handler(ctx, new_fee_recipient)
    }

    pub fn update_rate_limit_config(
        ctx: Context<UpdateRateLimitConfig>,
        min_interval_secs: Option<i64>,
        max_burst: Option<u16>,
        window_secs: Option<i64>,
        enabled: Option<bool>,
    ) -> Result<()> {
        instructions::rate_limit::update_rate_limit_config(
            ctx,
            min_interval_secs,
            max_burst,
            window_secs,
            enabled,
        )
    }
}
