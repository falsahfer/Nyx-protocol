// Each instruction module exposes its own handler under its module path
// (e.g. `instructions::deposit::handler`). We intentionally do NOT `pub use *::*`
// because multiple modules export a function called `handler`.

pub mod initialize;
pub mod deposit;
pub mod withdraw;
pub mod confidential_transfer;
pub mod update_auditor;
pub mod update_fees;
pub mod update_fee_recipient;
pub mod pause_program;
pub mod unpause_program;
pub mod set_upgrading;
pub mod propose_new_authority;
pub mod confirm_authority_change;
pub mod cpi_unwrap;
pub mod cpi_authorization;
pub mod cpi_unwrap_token;
pub mod deposit_token;
pub mod withdraw_token;
pub mod initialize_token_vault;
pub mod deposit_fixed_denomination;
pub mod relayer;
pub mod relayer_fee_protection;
pub mod rate_limit;

// User Vault System Instructions
pub mod initialize_user_vault;
pub mod deposit_to_user_vault;
pub mod withdraw_from_user_vault;
pub mod update_user_vault_metadata;
pub mod close_user_vault;
pub mod migrate_user_vault;
