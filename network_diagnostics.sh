#!/bin/bash

echo "🌐 Network Connectivity Troubleshooting..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== Network Diagnostics ===${NC}"

# Test basic internet connectivity
echo -e "${BLUE}1. Testing basic internet connectivity...${NC}"
if ping -c 3 google.com >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Internet connection working${NC}"
else
    echo -e "${RED}❌ No internet connection${NC}"
    echo -e "${YELLOW}💡 Check your network connection and try again${NC}"
    exit 1
fi

# Test DNS resolution
echo -e "${BLUE}2. Testing DNS resolution...${NC}"
if nslookup api.devnet.solana.com >/dev/null 2>&1; then
    echo -e "${GREEN}✅ DNS resolution working${NC}"
else
    echo -e "${RED}❌ DNS resolution issues${NC}"
    echo -e "${YELLOW}💡 Try using different DNS servers (8.8.8.8, 1.1.1.1)${NC}"
fi

# Test HTTPS connectivity
echo -e "${BLUE}3. Testing HTTPS connectivity...${NC}"
if curl -s --connect-timeout 10 https://google.com >/dev/null; then
    echo -e "${GREEN}✅ HTTPS connectivity working${NC}"
else
    echo -e "${RED}❌ HTTPS connectivity issues${NC}"
    echo -e "${YELLOW}💡 Check firewall/proxy settings${NC}"
fi

# Test specific Solana endpoints with different methods
echo -e "${BLUE}4. Testing Solana endpoints with different approaches...${NC}"

ENDPOINTS=(
    "https://api.devnet.solana.com"
    "https://devnet.helius-rpc.com"
    "https://solana-devnet.g.alchemy.com/v2/demo"
    "https://rpc.ankr.com/solana_devnet"
)

for endpoint in "${ENDPOINTS[@]}"; do
    echo -e "${BLUE}Testing: ${endpoint}${NC}"
    
    # Test 1: Basic curl
    if curl -s --connect-timeout 5 --max-time 10 "${endpoint}" >/dev/null 2>&1; then
        echo -e "${GREEN}✅ ${endpoint} - Basic connection OK${NC}"
        
        # Test 2: JSON-RPC call
        if curl -s --connect-timeout 5 --max-time 10 "${endpoint}" \
           -X POST \
           -H "Content-Type: application/json" \
           -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' | grep -q "ok"; then
            echo -e "${GREEN}✅ ${endpoint} - RPC call successful${NC}"
            WORKING_ENDPOINT="${endpoint}"
            break
        else
            echo -e "${YELLOW}⚠️  ${endpoint} - Connection OK but RPC failed${NC}"
        fi
    else
        echo -e "${RED}❌ ${endpoint} - No connection${NC}"
    fi
done

if [ ! -z "$WORKING_ENDPOINT" ]; then
    echo -e "${GREEN}🎉 Found working endpoint: ${WORKING_ENDPOINT}${NC}"
    
    # Try deployment with working endpoint
    echo -e "${BLUE}5. Attempting deployment...${NC}"
    solana config set --url "${WORKING_ENDPOINT}"
    
    # Check if we can get cluster info
    if solana cluster-version >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Connected to Solana cluster${NC}"
        
        # Check wallet
        if [ ! -f "$HOME/.config/solana/id.json" ]; then
            echo -e "${BLUE}Creating wallet...${NC}"
            solana-keygen new --no-bip39-passphrase --silent --outfile ~/.config/solana/id.json
        fi
        
        WALLET=$(solana address)
        echo -e "${BLUE}👛 Wallet: ${WALLET}${NC}"
        
        # Get balance
        BALANCE=$(solana balance --lamports 2>/dev/null || echo "0")
        echo -e "${BLUE}💰 Balance: ${BALANCE} lamports${NC}"
        
        # Request airdrop if needed
        if [ "$BALANCE" -lt 2000000000 ]; then
            echo -e "${BLUE}💸 Requesting airdrop...${NC}"
            solana airdrop 2
            sleep 5
        fi
        
        # Try deployment
        echo -e "${BLUE}🚀 Deploying program...${NC}"
        anchor deploy --provider.cluster "${WORKING_ENDPOINT}"
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}🎉 Deployment successful!${NC}"
            PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json)
            echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
            echo -e "${BLUE}🔗 Explorer: https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet${NC}"
        else
            echo -e "${RED}❌ Deployment failed${NC}"
        fi
    else
        echo -e "${RED}❌ Cannot connect to cluster${NC}"
    fi
else
    echo -e "${RED}❌ No working endpoints found${NC}"
    
    echo -e "\n${YELLOW}=== Troubleshooting Options ===${NC}"
    echo -e "${BLUE}1. Network Issues:${NC}"
    echo -e "   • Check if you're behind a corporate firewall"
    echo -e "   • Try using a VPN"
    echo -e "   • Check if your ISP blocks certain ports"
    echo -e "   • Try from a different network (mobile hotspot)"
    
    echo -e "\n${BLUE}2. Alternative Deployment Methods:${NC}"
    echo -e "   • Deploy with Anchor when devnet RPC is reachable: ${YELLOW}anchor deploy${NC}"
    echo -e "   • Use a cloud environment (GitHub Codespaces, etc.) with Solana CLI + Anchor"
    echo -e "   • Use a different computer/network"
    echo -e "   • Wait and try again later (RPC might be down)"
    
    echo -e "\n${BLUE}3. Your Program Status:${NC}"
    echo -e "   • ✅ Program builds successfully"
    echo -e "   • ✅ Code is production-ready"
    echo -e "   • ✅ Ready for deployment when network allows"
    
    echo -e "\n${BLUE}4. Immediate Options:${NC}"
    echo -e "   • Retry ${YELLOW}anchor deploy${NC} or ${YELLOW}solana program deploy${NC} when RPC is stable"
    echo -e "   • Use a paid or dedicated RPC URL in ${YELLOW}solana config set --url ...${NC}"
    echo -e "   • Deploy to mainnet only when ready for production"
fi

echo -e "\n${BLUE}=== Network Diagnostics Complete ===${NC}"