#!/bin/bash

# 🔍 Complete Deployment Readiness Check
# =====================================

echo "🔍 pSOL Privacy Token - Deployment Readiness Check"
echo "=================================================="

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
echo "📋 STEP 1: System Requirements Check"
echo "===================================="

# Check Rust
if command -v rustc &> /dev/null; then
    RUST_VERSION=$(rustc --version)
    print_status "Rust installed: $RUST_VERSION"
else
    print_error "Rust not installed"
    echo "Install: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh"
    exit 1
fi

# Check Solana CLI
if command -v solana &> /dev/null; then
    SOLANA_VERSION=$(solana --version)
    print_status "Solana CLI installed: $SOLANA_VERSION"
else
    print_error "Solana CLI not installed"
    echo "Install: sh -c \"\$(curl -sSfL https://release.solana.com/v1.17.0/install)\""
    exit 1
fi

# Check Anchor
if command -v anchor &> /dev/null; then
    ANCHOR_VERSION=$(anchor --version)
    print_status "Anchor installed: $ANCHOR_VERSION"
else
    print_error "Anchor not installed"
    echo "Install: cargo install --git https://github.com/coral-xyz/anchor avm --locked --force"
    exit 1
fi

echo ""
echo "📋 STEP 2: Project Files Check"
echo "=============================="

# Check essential files
files_to_check=(
    "Cargo.toml"
    "Anchor.toml"
    "src/lib.rs"
    "src/errors.rs"
    "src/state.rs"
    "deploy_devnet.sh"
    "test_devnet.sh"
)

for file in "${files_to_check[@]}"; do
    if [[ -f "$file" ]]; then
        print_status "Found: $file"
    else
        print_error "Missing: $file"
    fi
done

echo ""
echo "📋 STEP 3: Configuration Check"
echo "=============================="

# Check Cargo.toml issues
print_info "Checking Cargo.toml configuration..."

# Check for conflicting dependencies
if grep -q "spl-token-2022.*0.9.0" Cargo.toml; then
    print_warning "Found spl-token-2022 0.9.0 - this may cause conflicts"
fi

# Check for overflow-checks
if grep -q "overflow-checks = true" Cargo.toml; then
    print_status "overflow-checks configured in Cargo.toml"
else
    print_warning "overflow-checks missing in Cargo.toml"
fi

# Check Anchor.toml
print_info "Checking Anchor.toml configuration..."

if grep -q "devnet" Anchor.toml; then
    print_status "Devnet configuration found"
else
    print_error "Devnet configuration missing"
fi

echo ""
echo "📋 STEP 4: Wallet and Network Check"
echo "==================================="

# Check Solana config
SOLANA_CONFIG=$(solana config get)
print_info "Current Solana configuration:"
echo "$SOLANA_CONFIG"

# Check if on devnet
if echo "$SOLANA_CONFIG" | grep -q "devnet"; then
    print_status "Configured for devnet"
else
    print_warning "Not configured for devnet"
    print_info "Run: solana config set --url https://api.devnet.solana.com"
fi

# Check wallet
if solana address &> /dev/null; then
    WALLET_ADDRESS=$(solana address)
    print_status "Wallet found: $WALLET_ADDRESS"
    
    # Check balance
    BALANCE=$(solana balance 2>/dev/null || echo "0 SOL")
    print_info "Wallet balance: $BALANCE"
    
    if [[ "$BALANCE" == "0 SOL" ]] || [[ "$BALANCE" =~ ^0\.0+ ]]; then
        print_warning "Low balance - requesting airdrop..."
        solana airdrop 5 &> /dev/null || print_warning "Airdrop failed"
    fi
else
    print_error "No wallet found"
    print_info "Create wallet: solana-keygen new"
fi

echo ""
echo "📋 STEP 5: Build Test"
echo "===================="

print_info "Testing build process..."

# Clean first
cargo clean &> /dev/null

# Try build
if anchor build &> /dev/null; then
    print_status "Build test successful"
    
    # Check if binary was created
    if [[ -f "target/deploy/psol_privacy_token.so" ]]; then
        BINARY_SIZE=$(ls -lh target/deploy/psol_privacy_token.so | awk '{print $5}')
        print_status "Program binary created: $BINARY_SIZE"
    else
        print_warning "Build succeeded but no binary found"
    fi
else
    print_error "Build test failed"
    print_info "Run './modern_build.sh' to fix build issues"
fi

echo ""
echo "📋 STEP 6: Deployment Scripts Check"
echo "==================================="

# Check script permissions
scripts_to_check=(
    "deploy_devnet.sh"
    "test_devnet.sh"
    "modern_build.sh"
    "fix_overflow.sh"
)

for script in "${scripts_to_check[@]}"; do
    if [[ -f "$script" ]]; then
        if [[ -x "$script" ]]; then
            print_status "Script ready: $script"
        else
            print_warning "Script not executable: $script"
            chmod +x "$script" 2>/dev/null && print_status "Fixed permissions: $script"
        fi
    else
        print_warning "Script missing: $script"
    fi
done

echo ""
echo "🎯 DEPLOYMENT READINESS SUMMARY"
echo "==============================="

# Count issues
issues=0

# Critical checks
if ! command -v anchor &> /dev/null; then
    print_error "CRITICAL: Anchor not installed"
    ((issues++))
fi

if ! solana address &> /dev/null; then
    print_error "CRITICAL: No wallet configured"
    ((issues++))
fi

if ! [[ -f "src/lib.rs" ]]; then
    print_error "CRITICAL: Missing src/lib.rs"
    ((issues++))
fi

if ! anchor build &> /dev/null; then
    print_error "CRITICAL: Build failing"
    ((issues++))
fi

if [[ $issues -eq 0 ]]; then
    echo ""
    print_status "🎉 READY FOR DEPLOYMENT!"
    echo ""
    echo "🚀 Next Steps:"
    echo "1. Run: ./deploy_devnet.sh"
    echo "2. Run: ./test_devnet.sh"
    echo "3. Check: https://explorer.solana.com/address/Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY?cluster=devnet"
else
    echo ""
    print_error "❌ $issues CRITICAL ISSUES FOUND"
    echo ""
    echo "🔧 Fix these issues first:"
    echo "1. Install missing tools"
    echo "2. Fix build errors with: ./modern_build.sh"
    echo "3. Configure wallet: solana-keygen new"
    echo "4. Set devnet: solana config set --url https://api.devnet.solana.com"
fi

echo ""
echo "📚 Useful Commands:"
echo "- Check status: solana config get"
echo "- Check balance: solana balance"
echo "- Request SOL: solana airdrop 5"
echo "- Build program: anchor build"
echo "- Deploy: ./deploy_devnet.sh"
echo "- Test: ./test_devnet.sh"