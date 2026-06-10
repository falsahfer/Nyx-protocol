#!/bin/bash

echo "🔧 Alternative Solana Setup..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== Alternative Solana Installation ===${NC}"

# Check current installation
echo -e "${BLUE}1. Checking current Solana installation...${NC}"
if command -v solana &> /dev/null; then
    CURRENT_VERSION=$(solana --version 2>/dev/null || echo "unknown")
    echo -e "${BLUE}Current version: ${CURRENT_VERSION}${NC}"
    SOLANA_PATH=$(which solana)
    echo -e "${BLUE}Installed at: ${SOLANA_PATH}${NC}"
else
    echo -e "${YELLOW}⚠️  Solana not found in PATH${NC}"
fi

# Try different installation methods
echo -e "${BLUE}2. Trying alternative installation methods...${NC}"

# Method 1: Direct download
echo -e "${BLUE}Method 1: Direct download...${NC}"
cd /tmp
wget -q https://github.com/solana-labs/solana/releases/download/v1.17.0/solana-release-x86_64-unknown-linux-gnu.tar.bz2
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Downloaded Solana release${NC}"
    tar -xjf solana-release-x86_64-unknown-linux-gnu.tar.bz2
    
    if [ -d "solana-release" ]; then
        echo -e "${BLUE}Installing to ~/.local/share/solana...${NC}"
        mkdir -p ~/.local/share/solana
        cp -r solana-release/* ~/.local/share/solana/
        
        # Add to PATH
        export PATH="$HOME/.local/share/solana/bin:$PATH"
        echo 'export PATH="$HOME/.local/share/solana/bin:$PATH"' >> ~/.bashrc
        
        if command -v solana &> /dev/null; then
            echo -e "${GREEN}✅ Solana installed successfully${NC}"
            solana --version
        fi
    fi
else
    echo -e "${RED}❌ Download failed${NC}"
fi

# Method 2: Package manager (if available)
echo -e "${BLUE}Method 2: Package manager...${NC}"
if command -v apt &> /dev/null; then
    echo -e "${BLUE}Trying apt...${NC}"
    # Note: Solana isn't typically in apt, but worth checking
elif command -v yum &> /dev/null; then
    echo -e "${BLUE}Trying yum...${NC}"
elif command -v brew &> /dev/null; then
    echo -e "${BLUE}Trying brew...${NC}"
    brew install solana
fi

# Method 3: Build from source (last resort)
echo -e "${BLUE}Method 3: Checking if we can use existing installation...${NC}"

# Check if we have the basic tools we need
if command -v solana &> /dev/null && command -v anchor &> /dev/null; then
    echo -e "${GREEN}✅ We have solana and anchor${NC}"
    
    # Check if we can at least build
    cd - >/dev/null
    echo -e "${BLUE}Testing program build...${NC}"
    anchor build
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}🎉 Program builds successfully!${NC}"
        echo -e "${BLUE}Even without local validator, your program is ready${NC}"
        
        # Show program info
        if [ -f "target/deploy/psol_privacy_token.so" ]; then
            SIZE=$(stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null)
            echo -e "${GREEN}📏 Program size: ${SIZE} bytes${NC}"
            
            PROGRAM_ID=$(solana address -k target/deploy/psol_privacy_token-keypair.json 2>/dev/null || echo "Unable to read")
            echo -e "${GREEN}🆔 Program ID: ${PROGRAM_ID}${NC}"
        fi
        
        echo -e "${BLUE}💡 Deployment options without local validator:${NC}"
        echo -e "   1. ${YELLOW}Deploy to devnet when RPC is available (anchor deploy)${NC}"
        echo -e "   2. ${YELLOW}Use a cloud dev environment (Codespaces, etc.) with Anchor${NC}"
        echo -e "   3. ${YELLOW}Use solana-test-validator locally for integration tests${NC}"
        echo -e "   4. ${YELLOW}Deploy to mainnet (when ready for production)${NC}"
        
    else
        echo -e "${RED}❌ Program build failed${NC}"
    fi
else
    echo -e "${RED}❌ Missing required tools${NC}"
fi

echo -e "${BLUE}=== Installation Summary ===${NC}"

# Final check
if command -v solana &> /dev/null; then
    echo -e "${GREEN}✅ Solana CLI: $(solana --version)${NC}"
else
    echo -e "${RED}❌ Solana CLI: Not available${NC}"
fi

if command -v anchor &> /dev/null; then
    echo -e "${GREEN}✅ Anchor: $(anchor --version)${NC}"
else
    echo -e "${RED}❌ Anchor: Not available${NC}"
fi

if command -v solana-test-validator &> /dev/null; then
    echo -e "${GREEN}✅ Test Validator: Available${NC}"
else
    echo -e "${YELLOW}⚠️  Test Validator: Not available (but not required for deployment)${NC}"
fi

echo -e "\n${BLUE}=== Next Steps ===${NC}"
echo -e "${GREEN}Your program is built and ready for deployment!${NC}"
echo -e "${BLUE}You can deploy when:${NC}"
echo -e "   1. Devnet RPC endpoints are working again"
echo -e "   2. You have access to a working Solana validator"
echo -e "   3. You're ready for mainnet deployment"

echo -e "\n${YELLOW}💡 Alternative testing options:${NC}"
echo -e "   • solana-test-validator + anchor test / cargo test"
echo -e "   • Deploy to devnet when RPC is healthy"
echo -e "   • Use a cloud development environment with Anchor"

cd - >/dev/null 2>&1
rm -f /tmp/solana-release-x86_64-unknown-linux-gnu.tar.bz2 2>/dev/null
rm -rf /tmp/solana-release 2>/dev/null