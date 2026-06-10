#!/bin/bash

echo "🔍 Diagnosing Local Deployment Issues..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== System Check ===${NC}"

# Check if Solana CLI is installed and working
echo -e "${BLUE}1. Checking Solana CLI...${NC}"
if command -v solana &> /dev/null; then
    echo -e "${GREEN}✅ Solana CLI found: $(solana --version)${NC}"
else
    echo -e "${RED}❌ Solana CLI not found${NC}"
    echo -e "${YELLOW}💡 Install with: sh -c \"\$(curl -sSfL https://release.solana.com/stable/install)\"${NC}"
    exit 1
fi

# Check if solana-test-validator exists
echo -e "${BLUE}2. Checking Test Validator...${NC}"
if command -v solana-test-validator &> /dev/null; then
    echo -e "${GREEN}✅ Test validator found${NC}"
else
    echo -e "${RED}❌ Test validator not found${NC}"
    echo -e "${YELLOW}💡 This should come with Solana CLI installation${NC}"
fi

# Check if Anchor is working
echo -e "${BLUE}3. Checking Anchor...${NC}"
if command -v anchor &> /dev/null; then
    echo -e "${GREEN}✅ Anchor found: $(anchor --version)${NC}"
else
    echo -e "${RED}❌ Anchor not found${NC}"
    exit 1
fi

# Check current directory and files
echo -e "${BLUE}4. Checking Project Files...${NC}"
if [ -f "Anchor.toml" ]; then
    echo -e "${GREEN}✅ Anchor.toml found${NC}"
else
    echo -e "${RED}❌ Anchor.toml not found - are you in the project directory?${NC}"
    exit 1
fi

if [ -f "Cargo.toml" ]; then
    echo -e "${GREEN}✅ Cargo.toml found${NC}"
else
    echo -e "${RED}❌ Cargo.toml not found${NC}"
    exit 1
fi

if [ -f "src/lib.rs" ]; then
    echo -e "${GREEN}✅ src/lib.rs found${NC}"
else
    echo -e "${RED}❌ src/lib.rs not found${NC}"
    exit 1
fi

# Check if program builds
echo -e "${BLUE}5. Testing Program Build...${NC}"
cargo check --lib
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Program compiles${NC}"
else
    echo -e "${RED}❌ Program compilation failed${NC}"
    exit 1
fi

echo -e "${BLUE}6. Testing Anchor Build...${NC}"
anchor build
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Anchor build successful${NC}"
    
    if [ -f "target/deploy/psol_privacy_token.so" ]; then
        SIZE=$(stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null)
        echo -e "${GREEN}📏 Program size: ${SIZE} bytes${NC}"
    fi
else
    echo -e "${RED}❌ Anchor build failed${NC}"
    exit 1
fi

echo -e "${BLUE}=== Local Validator Test ===${NC}"

# Kill any existing validators
echo -e "${BLUE}7. Cleaning up existing validators...${NC}"
pkill -f solana-test-validator 2>/dev/null || true
sleep 2

# Check if port 8899 is free
echo -e "${BLUE}8. Checking port availability...${NC}"
if lsof -i :8899 >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 8899 is in use, trying to free it...${NC}"
    pkill -f solana-test-validator
    sleep 3
fi

# Try to start validator with minimal config
echo -e "${BLUE}9. Starting test validator...${NC}"
solana-test-validator --reset --quiet --ledger /tmp/test-ledger &
VALIDATOR_PID=$!

# Wait and check if it started
sleep 5

if ps -p $VALIDATOR_PID > /dev/null; then
    echo -e "${GREEN}✅ Test validator started (PID: $VALIDATOR_PID)${NC}"
else
    echo -e "${RED}❌ Test validator failed to start${NC}"
    echo -e "${YELLOW}💡 Checking logs...${NC}"
    tail -10 /tmp/test-ledger/validator.log 2>/dev/null || echo "No logs found"
    exit 1
fi

# Test connection
echo -e "${BLUE}10. Testing validator connection...${NC}"
solana config set --url localhost >/dev/null 2>&1

sleep 2

if solana cluster-version >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Connected to local validator${NC}"
else
    echo -e "${RED}❌ Cannot connect to local validator${NC}"
    kill $VALIDATOR_PID 2>/dev/null
    exit 1
fi

# Get some SOL
echo -e "${BLUE}11. Getting test SOL...${NC}"
solana airdrop 5 >/dev/null 2>&1
BALANCE=$(solana balance 2>/dev/null || echo "0 SOL")
echo -e "${GREEN}💰 Balance: ${BALANCE}${NC}"

echo -e "${BLUE}=== Deployment Test ===${NC}"

# Try deployment
echo -e "${BLUE}12. Deploying program...${NC}"
anchor deploy --provider.cluster localhost

if [ $? -eq 0 ]; then
    echo -e "${GREEN}🎉 Local deployment successful!${NC}"
    
    PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json 2>/dev/null || echo "Unknown")
    echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
    
    # Verify program
    solana program show $PROGRAM_ID >/dev/null 2>&1
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Program verified on local validator${NC}"
    fi
    
else
    echo -e "${RED}❌ Deployment failed${NC}"
    echo -e "${YELLOW}💡 Check the error messages above${NC}"
fi

# Cleanup
echo -e "${BLUE}13. Cleaning up...${NC}"
kill $VALIDATOR_PID 2>/dev/null
pkill -f solana-test-validator 2>/dev/null

echo -e "${GREEN}🎯 Diagnosis complete!${NC}"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Your setup is working correctly${NC}"
    echo -e "${BLUE}💡 You can now run: ${YELLOW}anchor test${NC}"
else
    echo -e "${RED}❌ Issues found - check the errors above${NC}"
fi