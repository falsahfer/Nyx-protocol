#!/bin/bash

echo "🏠 Local Deployment for Testing..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔧 Setting up local test validator...${NC}"

# Kill any existing validator
pkill -f solana-test-validator

# Start local validator
echo -e "${BLUE}🚀 Starting local validator...${NC}"
solana-test-validator --reset --quiet &
VALIDATOR_PID=$!

# Wait for validator to start
echo -e "${BLUE}⏳ Waiting for validator to start...${NC}"
sleep 10

# Set config to localhost
solana config set --url localhost

# Check if validator is running
if solana cluster-version >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Local validator is running${NC}"
else
    echo -e "${RED}❌ Failed to start local validator${NC}"
    exit 1
fi

# Get some SOL
echo -e "${BLUE}💰 Requesting SOL from local faucet...${NC}"
solana airdrop 10

# Build and deploy
echo -e "${BLUE}🏗️  Building program...${NC}"
anchor build

echo -e "${BLUE}🚀 Deploying to localhost...${NC}"
anchor deploy

if [ $? -eq 0 ]; then
    echo -e "${GREEN}🎉 Local deployment successful!${NC}"
    
    PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json)
    echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
    
    echo -e "${BLUE}🧪 Running tests...${NC}"
    anchor test --skip-local-validator
    
    echo -e "${GREEN}✅ Local testing completed!${NC}"
    echo -e "${BLUE}📝 Your program is running locally at: ${YELLOW}${PROGRAM_ID}${NC}"
    
else
    echo -e "${RED}❌ Local deployment failed${NC}"
fi

# Cleanup function
cleanup() {
    echo -e "${BLUE}🧹 Cleaning up...${NC}"
    kill $VALIDATOR_PID 2>/dev/null
    pkill -f solana-test-validator
}

trap cleanup EXIT

echo -e "${YELLOW}💡 Press Ctrl+C to stop the local validator${NC}"
wait