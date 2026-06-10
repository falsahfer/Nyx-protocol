#!/usr/bin/env bash
# Run integration tests from psol-tests/ (avoids broken --manifest-path mixes of / and \).
# ProgramTest must load the SBF .so (BPF_OUT_DIR) so CPIs use real invoke; native host link panics in solana-invoke.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
export BPF_OUT_DIR="${BPF_OUT_DIR:-$ROOT/target/deploy}"
SO="$BPF_OUT_DIR/psol_privacy_token.so"
if [[ ! -f "$SO" ]]; then
  echo "psol-tests: missing $SO — build the program first: (cd \"$ROOT\" && anchor build)" >&2
  exit 1
fi
cd "$ROOT/psol-tests"
exec cargo test "$@"
