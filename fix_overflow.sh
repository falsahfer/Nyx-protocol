#!/bin/bash

# 🔧 Overflow Checks Fix Script
# =============================

echo "🔧 Fixing overflow-checks configuration..."
echo "========================================"

cd /home/verdiii6464/projectS

# Remove any accidentally created programs directory
rm -rf programs/

# Clean build artifacts
echo "🧹 Cleaning build artifacts..."
cargo clean
rm -rf target/

# Verify Cargo.toml has overflow-checks
echo "📋 Verifying Cargo.toml configuration..."
if grep -q "overflow-checks = true" Cargo.toml; then
    echo "✅ overflow-checks found in Cargo.toml"
else
    echo "❌ overflow-checks missing - this should not happen"
fi

# Try building with verbose output
echo "🏗️ Building with overflow-checks enabled..."
echo "============================================"

if anchor build --verbose; then
    echo ""
    echo "🎉 BUILD SUCCESSFUL!"
    echo "==================="
    echo "✅ Program compiled successfully"
    
    # Show build artifacts
    if [[ -f "target/deploy/psol_privacy_token.so" ]]; then
        file_size=$(ls -lh target/deploy/psol_privacy_token.so | awk '{print $5}')
        echo "✅ Program binary: $file_size"
    fi
    
    echo ""
    echo "🚀 Ready for deployment!"
    echo "Next step: ./deploy_devnet.sh"
    
else
    echo ""
    echo "❌ Build failed. Trying alternative approach..."
    
    # Try with cargo build-bpf directly
    echo "🔄 Trying cargo build-bpf..."
    if cargo build-bpf; then
        echo "✅ cargo build-bpf successful!"
    else
        echo "❌ cargo build-bpf also failed"
        
        # Show the actual error
        echo ""
        echo "🔍 Showing detailed error:"
        anchor build 2>&1 | head -30
        
        echo ""
        echo "💡 Possible solutions:"
        echo "1. Update Anchor: cargo install --git https://github.com/coral-xyz/anchor avm --locked --force"
        echo "2. Use older Anchor: avm install 0.27.0 && avm use 0.27.0"
        echo "3. Update Solana: solana-install update"
        echo "4. Update Rust: rustup update"
    fi
fi