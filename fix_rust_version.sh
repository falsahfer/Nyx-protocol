#!/bin/bash

# 🔧 Fix Rust Version and Build Issues
# ====================================

echo "🔧 Fixing Rust Version and Build Issues"
echo "======================================="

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
echo "🔧 STEP 1: Fix Rust Version"
echo "==========================="

print_info "Current Rust version: $(rustc --version)"

# Install and use Rust 1.75.0 (compatible with Solana)
print_info "Installing compatible Rust version..."
rustup install 1.75.0
rustup default 1.75.0

print_status "Rust version set to: $(rustc --version)"

echo ""
echo "🔧 STEP 2: Install Solana Tools"
echo "==============================="

# Install Solana CLI with specific version
print_info "Installing Solana CLI v1.17.0..."
sh -c "$(curl -sSfL https://release.solana.com/v1.17.0/install)"

# Add to PATH if needed
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"

print_status "Solana version: $(solana --version)"

echo ""
echo "🔧 STEP 3: Install Anchor with Compatible Version"
echo "================================================="

# Remove any existing anchor
cargo uninstall anchor-cli 2>/dev/null || true

# Install Anchor 0.27.0 (more stable with older Rust)
print_info "Installing Anchor 0.27.0..."
cargo install --git https://github.com/coral-xyz/anchor anchor-cli --tag v0.27.0 --locked

print_status "Anchor version: $(anchor --version)"

echo ""
echo "🔧 STEP 4: Update Project Configuration"
echo "======================================="

# Update Cargo.toml to use Anchor 0.27.0
print_info "Updating Cargo.toml for compatibility..."

cat > Cargo.toml << 'EOF'
[package]
name = "psol-privacy-token"
version = "0.1.0"
description = "pSOL Privacy Token - Advanced privacy protocol for Solana"
edition = "2021"
license = "MIT"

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
curve25519-dalek = "4.1.1"
sha3 = "0.10.8"
aes-gcm = "0.10.3"
rand = "0.8.5"
borsh = "0.10.3"

[dev-dependencies]
solana-program-test = "1.16.0"
solana-sdk = "1.16.0"
tokio = { version = "1.0", features = ["full"] }
anchor-client = "0.27.0"

[[bin]]
name = "psol_privacy_token"
path = "src/bin/main.rs"

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.dev]
overflow-checks = true
EOF

print_status "Cargo.toml updated"

echo ""
echo "🔧 STEP 5: Configure Environment"
echo "==============================="

# Set Solana to devnet
print_info "Configuring Solana for devnet..."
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
solana airdrop 5
sleep 2
print_status "Balance: $(solana balance)"

echo ""
echo "🔧 STEP 6: Clean Build"
echo "====================="

# Clean everything
print_info "Cleaning build artifacts..."
cargo clean
rm -rf target/
rm -rf Cargo.lock

# Update dependencies
print_info "Updating dependencies..."
cargo update

# Try build
print_info "Building program..."
if anchor build; then
    print_status "Build successful!"
    
    if [[ -f "target/deploy/psol_privacy_token.so" ]]; then
        BINARY_SIZE=$(ls -lh target/deploy/psol_privacy_token.so | awk '{print $5}')
        print_status "Program binary: $BINARY_SIZE"
    fi
else
    print_error "Build failed"
    
    print_info "Showing build error details..."
    anchor build 2>&1 | head -20
    
    print_info "Trying with cargo build-sbf..."
    if cargo build-sbf; then
        print_status "cargo build-sbf successful!"
    else
        print_error "All build methods failed"
        exit 1
    fi
fi

echo ""
echo "🎉 SETUP COMPLETE!"
echo "=================="

print_status "Environment configured successfully!"

echo ""
echo "📊 System Status:"
echo "- Rust: $(rustc --version)"
echo "- Solana: $(solana --version)"
echo "- Anchor: $(anchor --version)"
echo "- Wallet: $(solana address)"
echo "- Balance: $(solana balance)"

echo ""
echo "🚀 Ready for Deployment!"
echo "Run: anchor deploy --provider.cluster devnet"