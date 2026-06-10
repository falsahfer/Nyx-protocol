#!/bin/bash

echo "🚀 Deploying pSOL Privacy Token to Devnet..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${BLUE}🔍 Checking prerequisites...${NC}"

# Check if Solana CLI is installed
if ! command -v solana &> /dev/null; then
    echo -e "${RED}❌ Solana CLI not found. Please install it first.${NC}"
    exit 1
fi

# Check if Anchor is installed
if ! command -v anchor &> /dev/null; then
    echo -e "${RED}❌ Anchor CLI not found. Please install it first.${NC}"
    exit 1
fi

# Set devnet cluster
echo -e "${BLUE}🌐 Setting cluster to devnet...${NC}"
solana config set --url devnet

# Check if wallet exists
if [ ! -f "$HOME/.config/solana/id.json" ]; then
    echo -e "${YELLOW}⚠️  No wallet found. Creating new wallet...${NC}"
    solana-keygen new --no-bip39-passphrase --silent --outfile ~/.config/solana/id.json
    echo -e "${GREEN}✅ New wallet created${NC}"
fi

# Get wallet address
WALLET_ADDRESS=$(solana address)
echo -e "${BLUE}👛 Wallet address: ${WALLET_ADDRESS}${NC}"

# Check balance
BALANCE=$(solana balance --lamports)
echo -e "${BLUE}💰 Current balance: ${BALANCE} lamports${NC}"

# Request airdrop if balance is low
MIN_BALANCE=2000000000  # 2 SOL
if [ "$BALANCE" -lt "$MIN_BALANCE" ]; then
    echo -e "${YELLOW}💸 Balance too low. Requesting airdrop...${NC}"
    solana airdrop 2
    sleep 10
    
    # Check new balance
    NEW_BALANCE=$(solana balance --lamports)
    echo -e "${GREEN}💰 New balance: ${NEW_BALANCE} lamports${NC}"
fi

# Build the program
echo -e "${BLUE}🏗️  Building program...${NC}"
anchor build

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Build failed!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Build successful${NC}"

# Deploy the program
echo -e "${BLUE}🚀 Deploying to devnet...${NC}"
anchor deploy --provider.cluster devnet

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Deployment successful!${NC}"
    
    # Get program ID
    PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json)
    echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
    
    # Update Anchor.toml with the new program ID
    sed -i.bak "s/psol_privacy_token = \".*\"/psol_privacy_token = \"$PROGRAM_ID\"/" Anchor.toml
    echo -e "${GREEN}✅ Updated Anchor.toml with new program ID${NC}"
    
    # Verify deployment
    echo -e "${BLUE}🔍 Verifying deployment...${NC}"
    solana program show $PROGRAM_ID
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Program verified on devnet${NC}"
        
        # Show program info
        PROGRAM_SIZE=$(solana program show $PROGRAM_ID | grep "Data Length" | awk '{print $3}')
        echo -e "${BLUE}📏 Program size: ${PROGRAM_SIZE} bytes${NC}"
        
        # Generate IDL
        echo -e "${BLUE}📋 Generating IDL...${NC}"
        anchor idl init --filepath target/idl/psol_privacy_token.json $PROGRAM_ID
        
        echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
        echo -e "${BLUE}📝 Next steps:${NC}"
        echo -e "   1. Update your frontend with program ID: ${PROGRAM_ID}"
        echo -e "   2. Test the program using: anchor test --provider.cluster devnet"
        echo -e "   3. Initialize the program using the frontend or CLI"
        
    else
        echo -e "${RED}❌ Program verification failed${NC}"
    fi
    
else
    echo -e "${RED}❌ Deployment failed!${NC}"
    echo -e "${YELLOW}💡 Common issues:${NC}"
    echo -e "   1. Insufficient SOL balance"
    echo -e "   2. Network connectivity issues"
    echo -e "   3. Program size too large"
    echo -e "   4. Invalid program binary"
    exit 1
fi