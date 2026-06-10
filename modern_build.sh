#!/bin/bash

# 🔧 Modern Solana Build Fix
# ==========================

echo "🔧 Modern Solana Build Fix"
echo "=========================="

cd /home/verdiii6464/projectS

# Clean everything
echo "🧹 Cleaning build artifacts..."
cargo clean
rm -rf target/

# Check Solana version
echo "🌐 Checking Solana version..."
solana --version

# The modern way to build Solana programs
echo "🏗️ Building with modern Solana toolchain..."
echo "==========================================="

# Method 1: Use anchor build (should work with overflow-checks)
echo "Method 1: Anchor build"
if anchor build; then
    echo "✅ Anchor build successful!"
    exit 0
fi

echo ""
echo "Method 2: Direct cargo build with Solana target"
# Method 2: Use cargo build with the correct target
if cargo build --target sbf-solana-solana --release; then
    echo "✅ Cargo build with SBF target successful!"
    exit 0
fi

echo ""
echo "Method 3: Install SBF target and try again"
# Method 3: Install the SBF target if missing
echo "Installing SBF target..."
rustup target add sbf-solana-solana

if cargo build --target sbf-solana-solana --release; then
    echo "✅ Build successful after installing SBF target!"
    exit 0
fi

echo ""
echo "Method 4: Use solana program build"
# Method 4: Use solana program build command
if solana program build; then
    echo "✅ Solana program build successful!"
    exit 0
fi

echo ""
echo "❌ All build methods failed"
echo "Showing detailed error information..."

echo ""
echo "🔍 System Information:"
echo "- Solana version: $(solana --version)"
echo "- Rust version: $(rustc --version)"
echo "- Anchor version: $(anchor --version)"

echo ""
echo "🔍 Available Rust targets:"
rustup target list | grep solana

echo ""
echo "💡 Try these manual fixes:"
echo "1. Update Solana: solana-install update"
echo "2. Update Anchor: avm install latest && avm use latest"
echo "3. Add SBF target: rustup target add sbf-solana-solana"
echo "4. Try: solana program build"