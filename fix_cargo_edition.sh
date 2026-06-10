#!/bin/bash

# 🔧 Fix Cargo Edition Issues
# ===========================

echo "🔧 Fixing Cargo Edition and Dependency Issues"
echo "=============================================="

cd /home/verdiii6464/projectS

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

echo ""
echo "🔧 STEP 1: Use Rust 1.78 (Stable with SBF)"
echo "==========================================="

print_info "Installing Rust 1.78.0 (stable with Solana)..."
rustup install 1.78.0
rustup default 1.78.0

print_status "Rust version: $(rustc --version)"

echo ""
echo "🔧 STEP 2: Clean Everything"
echo "==========================="

print_info "Removing all cached dependencies..."
cargo clean
rm -rf target/
rm -rf Cargo.lock
rm -rf ~/.cargo/registry/cache/
rm -rf ~/.cargo/registry/src/

print_status "Cache cleared"

echo ""
echo "🔧 STEP 3: Create Minimal Cargo.toml"
echo "===================================="

print_info "Creating minimal dependency configuration..."

cat > Cargo.toml << 'EOF'
[package]
name = "psol-privacy-token"
version = "0.1.0"
description = "pSOL Privacy Token - Advanced privacy protocol for Solana"
edition = "2021"

[lib]
crate-type = ["cdylib", "lib"]
name = "psol_privacy_token"

[features]
no-entrypoint = []
no-idl = []
no-log-ix-name = []
cpi = ["no-entrypoint"]
default = []

[dependencies]
anchor-lang = "0.27.0"
anchor-spl = "0.27.0"
spl-token = "3.5.0"
spl-associated-token-account = "1.1.3"
solana-program = "1.16.0"
borsh = "0.9.3"

# Simplified crypto dependencies
sha2 = "0.10.0"
rand = "0.8.0"

[dev-dependencies]
solana-program-test = "1.16.0"
solana-sdk = "1.16.0"
tokio = { version = "1.0", features = ["full"] }

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.dev]
overflow-checks = true
EOF

print_status "Minimal Cargo.toml created"

echo ""
echo "🔧 STEP 4: Install Anchor 0.27.0"
echo "================================"

# Remove existing anchor
cargo uninstall anchor-cli 2>/dev/null || true

print_info "Installing Anchor 0.27.0..."
cargo install --git https://github.com/coral-xyz/anchor anchor-cli --tag v0.27.0 --locked --force

if command -v anchor &> /dev/null; then
    print_status "Anchor installed: $(anchor --version)"
else
    print_error "Anchor installation failed"
    exit 1
fi

echo ""
echo "🔧 STEP 5: Configure Solana"
echo "==========================="

# Configure Solana
print_info "Configuring Solana..."
solana config set --url https://api.devnet.solana.com

# Check/create wallet
if ! solana address &> /dev/null; then
    print_info "Creating wallet..."
    solana-keygen new --outfile ~/.config/solana/id.json --no-bip39-passphrase
fi

WALLET_ADDRESS=$(solana address)
print_status "Wallet: $WALLET_ADDRESS"

# Request airdrop
print_info "Requesting devnet SOL..."
solana airdrop 5 &> /dev/null || print_warning "Airdrop may have failed"
sleep 2
print_status "Balance: $(solana balance)"

echo ""
echo "🔧 STEP 6: Test Build"
echo "===================="

print_info "Testing build with minimal dependencies..."

# Update dependencies
cargo update

# Try build
if anchor build; then
    print_status "Build successful!"
    
    if [[ -f "target/deploy/psol_privacy_token.so" ]]; then
        BINARY_SIZE=$(ls -lh target/deploy/psol_privacy_token.so | awk '{print $5}')
        print_status "Program binary: $BINARY_SIZE"
        
        echo ""
        echo "🎉 SUCCESS!"
        echo "==========="
        print_status "Ready for deployment!"
        
        echo ""
        echo "🚀 Deploy with:"
        echo "anchor deploy --provider.cluster devnet"
        
    else
        print_warning "Build succeeded but no binary found"
    fi
else
    print_error "Build failed"
    
    print_info "Trying direct deployment approach..."
    
    # Try using solana program build
    if solana program build; then
        print_status "Solana program build successful!"
    else
        print_error "All build methods failed"
        
        echo ""
        print_info "Manual troubleshooting steps:"
        echo "1. Check Rust: rustc --version"
        echo "2. Check Solana: solana --version"
        echo "3. Check Anchor: anchor --version"
        echo "4. Try: cargo check"
        echo "5. Try: solana program build"
    fi
fi

echo ""
echo "📊 Final System Status:"
echo "- Rust: $(rustc --version)"
echo "- Solana: $(solana --version)"
echo "- Anchor: $(anchor --version)"
echo "- Wallet: $(solana address)"
echo "- Balance: $(solana balance)"