use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    // Existing errors...
    #[msg("Insufficient balance for the operation")]
    InsufficientBalance,
    #[msg("Invalid amount provided")]
    InvalidAmount,
    #[msg("Arithmetic overflow occurred")]
    ArithmeticOverflow,
    #[msg("Program is currently paused")]
    ProgramPaused,
    #[msg("Program is currently being upgraded")]
    ProgramUpgrading,
    #[msg("Confidential transfer not configured")]
    ConfidentialTransferNotConfigured,
    #[msg("Mint operation failed")]
    MintFailed,
    #[msg("Burn operation failed")]
    BurnFailed,
    #[msg("Transfer operation failed")]
    TransferFailed,
    #[msg("Invalid fee basis points")]
    InvalidFeeBasisPoints,
    #[msg("Unauthorized access")]
    Unauthorized,
    #[msg("Invalid program ID")]
    InvalidProgramId,
    #[msg("Rate limit exceeded")]
    RateLimitExceeded,
    #[msg("Vault integrity violation")]
    VaultIntegrityViolation,
    #[msg("Timestamp manipulation detected")]
    TimestampManipulation,
    #[msg("Suspicious activity detected")]
    SuspiciousActivityDetected,
    #[msg("Fee precision loss")]
    FeePrecisionLoss,
    #[msg("Confidential transfer validation failed")]
    ConfidentialTransferValidationFailed,
    #[msg("Apply pending balance failed")]
    ApplyPendingBalanceFailed,
    #[msg("CPI authorization failed")]
    CPIAuthorizationFailed,
    #[msg("Caller not authorized for CPI")]
    CallerNotAuthorized,
    #[msg("Invalid caller program")]
    InvalidCallerProgram,
    #[msg("CPI call failed")]
    CPICallFailed,
    #[msg("Invalid token vault")]
    InvalidTokenVault,
    #[msg("Token not supported")]
    TokenNotSupported,
    #[msg("Invalid token symbol")]
    InvalidTokenSymbol,
    #[msg("Token vault not found")]
    TokenVaultNotFound,
    #[msg("Invalid relayer")]
    InvalidRelayer,
    #[msg("Relayer not found")]
    RelayerNotFound,
    #[msg("Relayer not active")]
    RelayerNotActive,
    #[msg("Invalid relayer configuration")]
    InvalidRelayerConfiguration,
    #[msg("Relayer selection failed")]
    RelayerSelectionFailed,
    #[msg("Invalid user signature")]
    InvalidUserSignature,
    #[msg("Relayer transaction failed")]
    RelayerTransactionFailed,
    #[msg("Insufficient relayer stake")]
    InsufficientRelayerStake,
    #[msg("Maximum relayers reached")]
    MaxRelayersReached,
    #[msg("Relayer already registered")]
    RelayerAlreadyRegistered,
    #[msg("Invalid relayer fee rate")]
    InvalidRelayerFeeRate,
    #[msg("Relayer fee collection failed")]
    RelayerFeeCollectionFailed,

    // Relayer fee protection errors
    #[msg("Relayer fee exceeds maximum allowed (0.5%)")]
    RelayerFeeExceedsMaximum,
    #[msg("Relayer fee calculation mismatch")]
    RelayerFeeMismatch,
    #[msg("Transaction amount mismatch")]
    TransactionAmountMismatch,
    #[msg("Fee exceeds global maximum")]
    FeeExceedsGlobalMaximum,
    #[msg("Transaction below minimum amount")]
    TransactionBelowMinimum,
    #[msg("Transaction above maximum amount")]
    TransactionAboveMaximum,
    #[msg("Insufficient stake for relayer registration")]
    InsufficientStake,
    #[msg("Relayer not registered")]
    RelayerNotRegistered,
    #[msg("Fee enforcement is disabled")]
    FeeEnforcementDisabled,
    #[msg("Invalid relayer fee structure")]
    InvalidRelayerFeeStructure,
    #[msg("Relayer fee validation failed")]
    RelayerFeeValidationFailed,

    // User Vault System Errors
    #[msg("User vault already exists for this token")]
    VaultAlreadyExists,
    #[msg("User vault not found")]
    VaultNotFound,
    #[msg("User vault is inactive")]
    VaultInactive,
    #[msg("User vault is not empty")]
    VaultNotEmpty,
    #[msg("Invalid user vault PDA")]
    InvalidUserVaultPDA,
    #[msg("Invalid user vault registry PDA")]
    InvalidUserVaultRegistryPDA,
    #[msg("Invalid user vault metadata PDA")]
    InvalidUserVaultMetadataPDA,
    #[msg("Invalid user identity PDA")]
    InvalidUserIdentityPDA,
    #[msg("Invalid user vault token account PDA")]
    InvalidUserVaultTokenAccountPDA,
    #[msg("Invalid user vault authority PDA")]
    InvalidUserVaultAuthorityPDA,
    #[msg("Registry is full")]
    RegistryFull,
    #[msg("Invalid maximum vaults")]
    InvalidMaxVaults,
    #[msg("Name too long")]
    NameTooLong,
    #[msg("Description too long")]
    DescriptionTooLong,
    #[msg("Category too long")]
    CategoryTooLong,
    #[msg("Color code too long")]
    ColorCodeTooLong,
    #[msg("Icon ID too long")]
    IconIdTooLong,
    #[msg("Invalid privacy level")]
    InvalidPrivacyLevel,
    #[msg("Tag too long")]
    TagTooLong,
    #[msg("Too many tags")]
    TooManyTags,
    #[msg("Invalid verification level")]
    InvalidVerificationLevel,
    #[msg("Invalid anonymity level")]
    InvalidAnonymityLevel,
    #[msg("Arithmetic underflow occurred")]
    ArithmeticUnderflow,
    #[msg("Invalid reputation score")]
    InvalidReputationScore,
    #[msg("Flag reason too long")]
    FlagReasonTooLong,
    #[msg("Too many sessions")]
    TooManySessions,
    #[msg("Too many permissions")]
    TooManyPermissions,
    #[msg("User identity not found")]
    UserIdentityNotFound,
    #[msg("User identity already exists")]
    UserIdentityAlreadyExists,
    #[msg("Invalid migration parameters")]
    InvalidMigrationParameters,
    #[msg("Migration not allowed")]
    MigrationNotAllowed,
    #[msg("Source vault not found")]
    SourceVaultNotFound,
    #[msg("Destination vault not found")]
    DestinationVaultNotFound,
    #[msg("Cannot migrate to same vault")]
    CannotMigrateToSameVault,
    #[msg("Vault migration failed")]
    VaultMigrationFailed,
    #[msg("Invalid vault version")]
    InvalidVaultVersion,
    #[msg("Vault upgrade required")]
    VaultUpgradeRequired,

    // ---- Variants referenced by handlers / state / security helpers ----
    #[msg("Invalid account data")]
    InvalidAccountData,
    #[msg("Unauthorized access")]
    UnauthorizedAccess,
    #[msg("Unauthorized caller")]
    UnauthorizedCaller,
    #[msg("Account already initialized")]
    AlreadyInitialized,
    #[msg("Invalid token mint")]
    InvalidTokenMint,
    #[msg("Invalid owner")]
    InvalidOwner,
    #[msg("Account closed")]
    AccountClosed,
    #[msg("Invalid timestamp")]
    InvalidTimestamp,
    #[msg("Malformed proof")]
    MalformedProof,
    #[msg("Proof has been replayed")]
    ProofReplay,
    #[msg("Invalid proof nonce")]
    InvalidProofNonce,
    #[msg("Compute budget exceeded")]
    ComputeBudgetExceeded,
    #[msg("Invalid denomination index")]
    InvalidDenominationIndex,
    #[msg("Withdraw failed")]
    WithdrawFailed,
    #[msg("Confidential transfer initialization failed")]
    ConfidentialTransferInitFailed,
    #[msg("Enable confidential transfers failed")]
    EnableConfidentialTransfersFailed,
    #[msg("Token vault not initialized")]
    TokenVaultNotInitialized,
    #[msg("Already authorized")]
    AlreadyAuthorized,
    #[msg("Program already authorized")]
    ProgramAlreadyAuthorized,
    #[msg("Program not authorized")]
    ProgramNotAuthorized,
    #[msg("Too many authorized programs")]
    TooManyAuthorizedPrograms,
    #[msg("Rate limit overflow")]
    RateLimitOverflow,
    #[msg("Relayer registry is full")]
    RelayerRegistryFull,
    #[msg("Relayer already exists")]
    RelayerAlreadyExists,
    #[msg("Relayer selection disabled")]
    RelayerSelectionDisabled,
    #[msg("No suitable relayer available")]
    NoSuitableRelayer,
    #[msg("Relayer limits exceeded")]
    RelayerLimitsExceeded,
    #[msg("Invalid authority change")]
    InvalidAuthorityChange,
    #[msg("Authority change request timed out")]
    AuthorityChangeTimeout,
    #[msg("Invalid fee recipient")]
    InvalidFeeRecipient,
    #[msg("Emergency mode is active — user operations halted")]
    EmergencyModeActive,
}