#!/bin/bash

echo "🌐 Fixing Devnet Connection Issues..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔍 Step 1: Testing RPC Endpoints${NC}"

# List of alternative devnet RPC endpoints
RPC_ENDPOINTS=(
    "https://api.devnet.solana.com"
    "https://devnet.helius-rpc.com"
    "https://solana-devnet.g.alchemy.com/v2/demo"
    "https://rpc.ankr.com/solana_devnet"
    "https://devnet.sonic.game"
)

WORKING_RPC=""

for rpc in "${RPC_ENDPOINTS[@]}"; do
    echo -e "${BLUE}Testing: ${rpc}${NC}"
    
    # Test with curl first
    if curl -s --connect-timeout 5 --max-time 10 "${rpc}" -X POST -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' | grep -q "ok"; then
        echo -e "${GREEN}✅ ${rpc} is responding${NC}"
        WORKING_RPC="${rpc}"
        break
    else
        echo -e "${RED}❌ ${rpc} is not responding${NC}"
    fi
done

if [ -z "$WORKING_RPC" ]; then
    echo -e "${RED}❌ No working RPC endpoints found${NC}"
    echo -e "${YELLOW}💡 Possible solutions:${NC}"
    echo -e "   1. Check your internet connection"
    echo -e "   2. Try again later (RPC might be temporarily down)"
    echo -e "   3. Use a VPN if you're in a restricted region"
    echo -e "   4. Deploy to localnet instead"
    exit 1
fi

echo -e "${GREEN}✅ Found working RPC: ${WORKING_RPC}${NC}"

echo -e "${BLUE}🔧 Step 2: Updating Solana Config${NC}"
solana config set --url "${WORKING_RPC}"

echo -e "${BLUE}🔍 Step 3: Testing Connection${NC}"
solana cluster-version

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Still having connection issues${NC}"
    exit 1
fi

echo -e "${BLUE}👛 Step 4: Checking Wallet${NC}"

# Check if wallet exists
if [ ! -f "$HOME/.config/solana/id.json" ]; then
    echo -e "${YELLOW}⚠️  No wallet found. Creating new wallet...${NC}"
    solana-keygen new --no-bip39-passphrase --silent --outfile ~/.config/solana/id.json
    echo -e "${GREEN}✅ New wallet created${NC}"
fi

WALLET_ADDRESS=$(solana address)
echo -e "${BLUE}👛 Wallet address: ${WALLET_ADDRESS}${NC}"

echo -e "${BLUE}💰 Step 5: Checking Balance${NC}"
BALANCE=$(solana balance --lamports 2>/dev/null || echo "0")
echo -e "${BLUE}💰 Current balance: ${BALANCE} lamports${NC}"

MIN_BALANCE=2000000000  # 2 SOL
if [ "$BALANCE" -lt "$MIN_BALANCE" ]; then
    echo -e "${YELLOW}💸 Balance too low. Requesting airdrop...${NC}"
    
    # Try multiple airdrop attempts
    for i in {1..3}; do
        echo -e "${BLUE}Airdrop attempt ${i}/3...${NC}"
        solana airdrop 2 --url "${WORKING_RPC}"
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Airdrop successful${NC}"
            sleep 5
            break
        else
            echo -e "${YELLOW}⚠️  Airdrop attempt ${i} failed, retrying...${NC}"
            sleep 10
        fi
    done
    
    # Check new balance
    NEW_BALANCE=$(solana balance --lamports 2>/dev/null || echo "0")
    echo -e "${GREEN}💰 New balance: ${NEW_BALANCE} lamports${NC}"
    
    if [ "$NEW_BALANCE" -lt "$MIN_BALANCE" ]; then
        echo -e "${RED}❌ Still insufficient balance after airdrop${NC}"
        echo -e "${YELLOW}💡 Try manual airdrop: https://faucet.solana.com${NC}"
        exit 1
    fi
fi

echo -e "${BLUE}🚀 Step 6: Deploying Program${NC}"

# Update Anchor.toml with working RPC
sed -i.bak "s|cluster = \".*\"|cluster = \"${WORKING_RPC}\"|" Anchor.toml

echo -e "${BLUE}Building program...${NC}"
anchor build

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Build failed${NC}"
    exit 1
fi

echo -e "${BLUE}Deploying to devnet...${NC}"
anchor deploy --provider.cluster "${WORKING_RPC}"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}🎉 Deployment successful!${NC}"
    
    # Get program ID
    PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json)
    echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
    
    # Verify deployment
    echo -e "${BLUE}🔍 Verifying deployment...${NC}"
    solana program show $PROGRAM_ID --url "${WORKING_RPC}"
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Program verified on devnet${NC}"
        
        # Update Anchor.toml with new program ID
        sed -i.bak "s/psol_privacy_token = \".*\"/psol_privacy_token = \"$PROGRAM_ID\"/" Anchor.toml
        echo -e "${GREEN}✅ Updated Anchor.toml with new program ID${NC}"
        
        echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
        echo -e "${BLUE}📝 Next steps:${NC}"
        echo -e "   1. Test the program: ${YELLOW}anchor test --provider.cluster ${WORKING_RPC}${NC}"
        echo -e "   2. Initialize the program using a frontend or CLI"
        echo -e "   3. Program ID: ${YELLOW}${PROGRAM_ID}${NC}"
        echo -e "   4. Explorer: ${YELLOW}https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet${NC}"
        
    else
        echo -e "${RED}❌ Program verification failed${NC}"
    fi
    
else
    echo -e "${RED}❌ Deployment failed${NC}"
    echo -e "${YELLOW}💡 Troubleshooting:${NC}"
    echo -e "   1. Check program size: $(stat -c%s target/deploy/psol_privacy_token.so 2>/dev/null || echo 'unknown') bytes"
    echo -e "   2. Try deploying with more SOL"
    echo -e "   3. Check network connectivity"
fi

echo -e "\n${BLUE}=== Deployment Script Complete ===${NC}"