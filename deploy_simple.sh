#!/bin/bash

# 🚀 Simple Devnet Deployment Script
# ==================================

echo "🌐 Deploying pSOL Privacy Token to Devnet"
echo "=========================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }

# Step 1: Check environment
echo "📋 Step 1: Checking environment..."

if ! command -v solana &> /dev/null; then
    print_error "Solana CLI not found. Install it first:"
    echo "sh -c \"\$(curl -sSfL https://release.solana.com/v1.17.0/install)\""
    exit 1
fi

if ! command -v anchor &> /dev/null; then
    print_error "Anchor not found. Install it first:"
    echo "cargo install --git https://github.com/coral-xyz/anchor avm --locked --force"
    exit 1
fi

print_status "Environment check passed"

# Step 2: Configure Solana for devnet
echo ""
echo "📋 Step 2: Configuring Solana for devnet..."
solana config set --url https://api.devnet.solana.com
print_status "Solana configured for devnet"

# Step 3: Check/create wallet
echo ""
echo "📋 Step 3: Setting up wallet..."

if [[ ! -f ~/.config/solana/id.json ]]; then
    print_warning "No wallet found. Creating new wallet..."
    solana-keygen new --outfile ~/.config/solana/id.json
fi

wallet_address=$(solana address)
print_status "Wallet: $wallet_address"

# Step 4: Request airdrop
echo ""
echo "📋 Step 4: Requesting devnet SOL..."
balance=$(solana balance | cut -d' ' -f1)
if (( $(echo "$balance < 5" | bc -l 2>/dev/null || echo "1") )); then
    print_warning "Low balance. Requesting airdrop..."
    solana airdrop 5
    sleep 3
fi
print_status "Balance: $(solana balance)"

# Step 5: Build program
echo ""
echo "📋 Step 5: Building program..."
if anchor build; then
    print_status "Build successful"
else
    print_error "Build failed. Check errors above."
    exit 1
fi

# Step 6: Deploy to devnet
echo ""
echo "📋 Step 6: Deploying to devnet..."
if anchor deploy --provider.cluster devnet; then
    print_status "Deployment successful!"
    
    program_id="Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"
    
    echo ""
    echo "🎉 DEPLOYMENT COMPLETE!"
    echo "======================"
    print_status "Program deployed successfully!"
    echo ""
    echo "📊 Summary:"
    echo "- Program ID: $program_id"
    echo "- Network: Devnet"
    echo "- Wallet: $wallet_address"
    echo "- Balance: $(solana balance)"
    echo ""
    echo "🔗 Links:"
    echo "- Explorer: https://explorer.solana.com/address/$program_id?cluster=devnet"
    echo "- Wallet: https://explorer.solana.com/address/$wallet_address?cluster=devnet"
    echo ""
    echo "🚀 Next steps:"
    echo "1. Run tests: ./test_devnet.sh"
    echo "2. Monitor logs: solana logs $program_id"
    echo "3. Test frontend: cd frontend && npm start"
    
else
    print_error "Deployment failed. Common solutions:"
    echo "1. Request more SOL: solana airdrop 5"
    echo "2. Check network: solana cluster-version"
    echo "3. Rebuild: anchor build"
    exit 1
fi