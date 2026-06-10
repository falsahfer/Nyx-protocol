#!/bin/bash

# Clean Test Environment Script
# This script cleans up test accounts and restarts the validator

echo "🧹 Cleaning up test environment..."

# Kill any running solana-test-validator
echo "Stopping any running test validator..."
pkill -f solana-test-validator

# Wait a moment for processes to stop
sleep 2

# Remove test ledger data
echo "Removing test ledger data..."
rm -rf test-ledger

# Start fresh validator
echo "Starting fresh test validator..."
solana-test-validator --reset &

# Wait for validator to start
echo "Waiting for validator to start..."
sleep 5

# Check if validator is running
if pgrep -f solana-test-validator > /dev/null; then
    echo "✅ Test validator started successfully"
else
    echo "❌ Failed to start test validator"
    exit 1
fi

# Set Solana config to localhost
solana config set --url localhost

# Check connection
echo "Testing connection..."
solana cluster-version

echo "🎉 Test environment cleaned and ready!"
echo "You can now run: anchor test"