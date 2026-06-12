# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What we're building

**Nyx Protocol** (named after the Greek primordial goddess of the night) — a Solana program that issues **pSOL** (privacy-wrapped SOL) and gives users two privacy primitives, with a hidden-DeFi stack on top:

1. **Privacy-wrapped SOL** — deposit SOL, get pSOL minus a 0.5% protocol fee. pSOL is a Token-2022 mint with the `ConfidentialTransfer` extension enabled so on-chain balances and transfer amounts are encrypted.
2. **Per-user privacy vaults** — each user has a vault PDA per supported token (`["user_vault", user, token_mint]`). Vaults are yield-bearing positions; balances stay private via Token-2022 confidential transfers (not via Merkle commitments / nullifiers).
3. **Hidden DeFi roadmap** — the vaults are the substrate for stealth swaps, private vaults, and confidential lend/borrow. These are downstream of (2) and not in Phase-1 scope.

**This is NOT a mixer.** It's a privacy-wrapper plus yield-bearing per-user vaults and a hidden DeFi stack. Don't reintroduce Merkle commitments, nullifiers, `note_secret` flows, or Tornado-style anonymity-set framing. Privacy comes from Token-2022 confidential transfers (encrypted amounts) plus a built-in relayer (gas-payer indirection at the network level) — see `instructions/relayer.rs` and `instructions/relayer_fee_protection.rs`.

**Naming:** "Nyx" is the protocol/brand. "pSOL" is the token ticker. In-code identifiers (`psol_privacy_token` crate, `psol_mint` PDA seeds, `PrivacyVaultState`, etc.) are all token-layer — not worth renaming. Protocol-layer naming (docs, marketing, repo name) uses Nyx.

Program ID: `HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4` (devnet + localnet).
Repository: https://github.com/falsahfer/Nyx-protocol.

## Where we are right now

**The on-chain `psol-privacy-token` crate builds clean on Anchor 0.32.1 + Solana 2.x.**

The program is organised as a modular Anchor program:

| Directory | What's there |
|---|---|
| `src/contexts/` | `#[derive(Accounts)]` derive structs — one per instruction context. Some `#[account]` state structs (UserVault, UserVaultMetadata, UserVaultRegistry, UserIdentity, NotificationPreferences) live here alongside their contexts for cohesion. |
| `src/instructions/` | Handler functions. Some are full implementations; some are stubs pending API-drift rewrites (see "Stubbed handlers" below). |
| `src/state/` | Program-state account structs and helpers — `PrivacyVaultState`, `TokenVaultState`, `RelayerRegistry` + `RelayerInfo`, `FeeTracker`, `RelayerFeeRegistry`, `AuthorizedCallers`, `RateLimitConfig`, `ProgramState`, `PendingAuthority`. |
| `src/security/` | Verification helpers — `verify_pubkey`, `verify_amount`, `verify_fee_basis_points`, `verify_program_id`, `verify_proof_data`, replay-protection, integrity checks. Flat namespace (`security::verify_X`). |
| `src/errors.rs` | Full `ErrorCode` enum (~110 variants covering vault, user-vault, relayer, CPI auth, identity, migration, security categories). |

**Working / fully wired:**
- Initialize relayer registry, fee tracker, authorized callers
- Register / update / remove relayer; execute relayed transaction
- Pause / unpause program; set upgrading; two-step authority change (propose / confirm)
- Update auditor, deposit fees, fee recipient
- Update rate-limit config
- Authorize / remove CPI callers
- Initialize token vault (for non-SOL privacy tokens, i.e. USDC etc.)
- All `security::` validation helpers and `state::` integrity / fee math

**Stubbed handlers (returns `Ok(())` with a TODO; struct definitions intact):**

| File | Reason |
|---|---|
| `initialize.rs` | Token-2022 ConfidentialTransfer extension setup needs `spl-token-2022` v8 API rewrite |
| `deposit.rs`, `withdraw.rs` | Wraps CT deposit/withdraw — same API drift |
| `confidential_transfer.rs` | Same |
| `deposit_fixed_denomination.rs` | Same |
| `deposit_token.rs`, `withdraw_token.rs` | `anchor-spl` Transfer / ATA builder shape changed |
| `cpi_unwrap.rs`, `cpi_unwrap_token.rs` | CT withdraw API |
| `initialize_user_vault.rs` (3 handlers) | `anchor-spl::token::{InitializeAccount, ...}` field renames |
| `deposit_to_user_vault.rs`, `withdraw_from_user_vault.rs`, `close_user_vault.rs` | Same |
| `update_user_vault_metadata.rs` (3 handlers) | Bundled with the user-vault rewrite session |
| `migrate_user_vault.rs` | Token transfer builder shape |

All stub files have a TODO header pointing to git commit `2c4aa78` and to `complex_backup_20260105_183427/` where the original (pre-drift) bodies live.

**Next sessions (in order):**

1. **Token-2022 ConfidentialTransfer rewrite** against `spl-token-2022` v8 — restores `initialize`, `deposit`, `withdraw`, `confidential_transfer`, `cpi_unwrap`, `cpi_unwrap_token`, `deposit_fixed_denomination`, `deposit_token`, `withdraw_token`.
2. **Per-user vault rewrite** against `anchor-spl` 0.32 — restores the 6 user-vault handlers.
3. **Test rewrite** — `psol-tests/tests/integration_tests.rs` still calls the old `deposit`/`withdraw` API shape; update once the live handlers are back.
4. **Frontend `depositToken` / `withdrawToken` wiring** — `frontend/src/contexts/ProgramContext.js` exposes these as throwing stubs pending the deposit_token / withdraw_token Rust rewrite.

## Common commands

### Build
```bash
anchor build
```

### TypeScript tests (requires local validator running)
```bash
solana-test-validator --reset --quiet &
sleep 10
solana airdrop 100 $(solana address) --url http://127.0.0.1:8899
anchor program deploy target/deploy/psol_privacy_token.so --provider.cluster localnet

anchor test --skip-build --skip-local-validator

ANCHOR_PROVIDER_URL=http://127.0.0.1:8899 ANCHOR_WALLET=~/.config/solana/id.json \
  yarn run ts-mocha -p ./tsconfig.json -t 60000 'tests/**/*.ts'
```

Always use `--skip-local-validator` with a running `solana-test-validator` (anchor test's default `surfpool` isn't installed).

### Rust integration tests
```bash
bash run-psol-tests.sh
BPF_OUT_DIR=target/deploy cargo test --manifest-path psol-tests/Cargo.toml --test integration_tests
```

### Deploy
```bash
anchor program deploy target/deploy/psol_privacy_token.so --provider.cluster localnet
anchor program deploy target/deploy/psol_privacy_token.so --provider.cluster devnet
```

### Reset test environment
```bash
bash clean_test_env.sh
```

### Frontend
```bash
cd frontend && npm start
cd frontend && npm run build
```

## On-chain accounts and PDAs

| Account | Seeds | Purpose |
|---|---|---|
| `PrivacyVaultState` | `["privacy_vault"]` | Global vault state: pSOL mint, authority, auditor, fee config, program state, rate-limit config |
| pSOL Mint | `["psol_mint"]` (auto-derived) | Token-2022 mint with `ConfidentialTransfer` extension. Authority = `PrivacyVaultState` PDA |
| SOL Vault | `["sol_vault"]` | 0-space lamport account holding deposited SOL |
| `TokenVaultState` | `["token_vault", token_symbol]` | Per-supported-token vault state (e.g. USDC) |
| `UserVault` | `["user_vault", user, token_mint]` | Per-user vault, one per (user, token) pair. Holds balance, deposit/withdraw totals, metadata pointer, version |
| `UserVaultRegistry` | `["user_vault_registry"]` | Global registry tracking all user vaults |
| `UserVaultMetadata` | `["user_vault_metadata", vault_pda]` | UI metadata (name, tags, notifications, privacy level) — separate account so handler ops don't bloat the vault PDA |
| `UserIdentity` | `["user_identity", user]` | Per-user identity record — verification level, anonymity preference, compliance status, sessions |
| `RelayerRegistry` | `["relayer_registry"]` | The main relayer registry: list of registered relayers, max count, stake floor, selection algorithm, fee config |
| `RelayerAccount` | `["relayer_account", relayer_pubkey]` | One per registered relayer: stake, reputation, fee rate, min/max amount limits |
| `RelayerFeeRegistry` | (managed by `relayer_fee_protection`) | Fee-enforcement registry distinct from the main RelayerRegistry |
| `FeeTracker` | `["fee_tracker"]` | Tracks recent fee transactions and distributions |
| `AuthorizedCallers` | `["authorized_callers"]` | Whitelist of programs authorized to invoke pSOL via CPI |

## Key constraints

- All arithmetic uses checked math (`checked_mul` / `checked_add` / etc.) with `ErrorCode::ArithmeticOverflow`. Preserve when adding instructions.
- `[profile.release]` and `psol-tests/[profile.dev]` both set `overflow-checks = true`.
- Max fee cap: 1000 bps (10%), enforced in `require!` for vault, pool, and relayer registry.
- Max relayer fee: 25 bps (0.25%) hard cap in `instructions/relayer.rs::MAX_RELAYER_FEE_BASIS_POINTS`.
- Min relayer stake: 1 SOL (1_000_000_000 lamports), enforced at registration.
- Min transaction amount: 0.001 SOL (1_000_000 lamports). Max: 1000 SOL — both in `security/security.rs`.
- `sol_vault` is a 0-space `UncheckedAccount`; debit via `try_borrow_mut_lamports`, not `system_program::transfer` (the program owns it).
- Two-step authority change: `propose_new_authority` writes a `PendingAuthority` with timestamp; `confirm_authority_change` requires the proposed authority to sign and applies the change. Prevents single-tx authority hijack.
- Pause / upgrade gating: `PrivacyVaultState::check_active()` rejects user-facing instructions when `program_state ≠ Active`. Admin instructions bypass.
- Emergency mode: `PrivacyVaultState.emergency_mode = true` halts ALL user operations (including pause/unpause until reset).

## Tests

- `tests/psol.ts` — Node 24 ESM TS test. Covers SOL↔pSOL vault `initialize` / `deposit` / `withdraw`. **Will fail to run until the corresponding Rust handlers are restored from the stubs.**
- `psol-tests/tests/integration_tests.rs` — Rust integration test covering the same SOL↔pSOL flow. Same caveat as above.
- `psol-tests/tests/{security,unit,arithmetic_safety,performance,rate_limiting,user_vault,vault_integrity,cpi_security}_tests.rs` — Mix of unit and integration tests. Most pass; some call handlers that are currently stubbed.

## Integrations (Node services, relayer-shaped)

- `helius-integration/` — RPC relay. Pure passthrough; signs & forwards. **Live API key currently committed to `.env` — rotate.**
- `jito-integration/` — MEV bundle relay. Has a runtime bug: calls `this.getUserPublicKey(tx)` which is never defined.
- `octane-integration/` — gasless relay (token-for-gas). Closest to "real" but references `OCTANE_ENDPOINT` / `OCTANE_API_VERSION` env vars that the code never reads.

## Frontend (`frontend/`)

React 18 + TS + `@coral-xyz/anchor` 0.32. Devnet by default. `frontend/src/contexts/ProgramContext.js` wires:

- `initialize`, `deposit`, `withdraw` — SOL↔pSOL vault (will succeed once Rust handlers are restored).
- `depositToken`, `withdrawToken` — throwing stubs pending the `deposit_token` / `withdraw_token` Rust handler rewrite. UI buttons clicking these show a clear "wiring pending" error.

`frontend/src/idl/psol_privacy_token.json` is the IDL the frontend loads. **It auto-regenerates from `anchor build`** — currently a stale copy from the prior architecture; will be replaced on next build.

## Repo hygiene

- `complex_backup_20260105_183427/` is the pre-mixer backup that was used as the source of truth during the restore. It can be deleted once you're confident the restored `src/` is what you want; until then it's a useful reference for the original handler bodies.
- The repo root has ~25 ad-hoc shell scripts (`fix_borrowing.sh`, `final_build.sh`, `modern_build.sh`, etc.). Most are stale. The ones actually used by current workflows: `run-psol-tests.sh`, `clean_test_env.sh`, and one of the `deploy_*.sh` scripts. Treat the rest as legacy.
- The mixer snapshot is preserved in git history at commit `2c4aa78` (`chore(audit): snapshot pSOL Privacy Token work-in-progress`). Stubbed handler files reference this commit in their TODO headers. If you want the mixer code purged from history entirely, that requires a rebase / force-push, which destroys the audit trail — discuss the trade-off before doing it.
