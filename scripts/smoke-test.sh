#!/usr/bin/env bash
#
# End-to-end smoke test: initialize → deposit → withdraw against a local
# validator. Run on a machine that can boot solana-test-validator (a
# codespaces sandbox typically can't bind localhost:8899; run this on your
# own machine).
#
# Usage:
#   bash scripts/smoke-test.sh
#
# Pre-reqs:
#   - solana-cli + solana-test-validator on PATH (1.18+ works)
#   - anchor 0.32.1 on PATH
#   - node 24 + yarn dependencies installed (yarn install)
#   - a funded keypair at ~/.config/solana/id.json (or set SOLANA_KEYPAIR_PATH)

set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
PROGRAM_ID="HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4"
SO_PATH="target/deploy/psol_privacy_token.so"
IDL_PATH="target/idl/psol_privacy_token.json"

# Build if artifacts missing
if [[ ! -f "$SO_PATH" || ! -f "$IDL_PATH" ]]; then
  echo "==> anchor build (missing artifacts)"
  anchor build
fi

# Kill any stale validator
pkill -f solana-test-validator 2>/dev/null || true
sleep 1
rm -rf test-ledger

# Boot validator with program preloaded
echo "==> booting solana-test-validator (program preloaded at $PROGRAM_ID)"
solana-test-validator \
  --reset --quiet \
  --bpf-program "$PROGRAM_ID" "$SO_PATH" \
  > /tmp/psol-validator.log 2>&1 &
VALIDATOR_PID=$!
trap 'echo "==> shutting down validator"; kill $VALIDATOR_PID 2>/dev/null || true; wait $VALIDATOR_PID 2>/dev/null || true' EXIT

# Wait for RPC
solana config set --url http://127.0.0.1:8899 > /dev/null
for i in $(seq 1 30); do
  if solana cluster-version 2>/dev/null > /dev/null; then
    echo "==> RPC ready after ${i}s"
    break
  fi
  if [[ $i -eq 30 ]]; then
    echo "ERROR: validator never came up. See /tmp/psol-validator.log" >&2
    exit 1
  fi
  sleep 1
done

# Airdrop + show identity
KEYPAIR="${SOLANA_KEYPAIR_PATH:-$HOME/.config/solana/id.json}"
ADDR=$(solana address --keypair "$KEYPAIR")
echo "==> airdropping 100 SOL to $ADDR"
solana airdrop 100 "$ADDR" > /dev/null
echo "    balance: $(solana balance "$ADDR")"

# Confirm program is loaded
if ! solana program show "$PROGRAM_ID" > /dev/null 2>&1; then
  echo "ERROR: program $PROGRAM_ID not loaded into the validator" >&2
  exit 1
fi

# Run the mocha test
echo "==> running tests/psol.ts"
ANCHOR_PROVIDER_URL=http://127.0.0.1:8899 \
ANCHOR_WALLET="$KEYPAIR" \
  yarn run --silent ts-mocha -p ./tsconfig.json -t 60000 'tests/psol.ts'

echo "==> all good. validator log: /tmp/psol-validator.log"
