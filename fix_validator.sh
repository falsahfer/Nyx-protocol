#!/bin/bash

echo "🔧 Fixing Test Validator Issues..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== Validator Troubleshooting ===${NC}"

# Step 1: Kill any existing validators
echo -e "${BLUE}1. Cleaning up existing processes...${NC}"
pkill -f solana-test-validator 2>/dev/null || true
pkill -f solana-validator 2>/dev/null || true
sleep 3

# Step 2: Check port availability
echo -e "${BLUE}2. Checking port availability...${NC}"
if lsof -i :8899 >/dev/null 2>&1; then
    echo -e "${YELLOW}⚠️  Port 8899 is in use${NC}"
    PROCESS=$(lsof -i :8899 | tail -n 1)
    echo -e "${YELLOW}Process using port: ${PROCESS}${NC}"
    
    # Try to kill it
    PID=$(lsof -t -i :8899)
    if [ ! -z "$PID" ]; then
        echo -e "${BLUE}Killing process $PID...${NC}"
        kill -9 $PID 2>/dev/null || true
        sleep 2
    fi
else
    echo -e "${GREEN}✅ Port 8899 is available${NC}"
fi

# Step 3: Clean up old ledger data
echo -e "${BLUE}3. Cleaning up old ledger data...${NC}"
rm -rf /tmp/test-ledger 2>/dev/null || true
rm -rf ~/.config/solana/test-ledger 2>/dev/null || true
rm -rf ./test-ledger 2>/dev/null || true

# Step 4: Check disk space
echo -e "${BLUE}4. Checking disk space...${NC}"
DISK_USAGE=$(df /tmp | tail -1 | awk '{print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 90 ]; then
    echo -e "${RED}❌ Low disk space: ${DISK_USAGE}% used${NC}"
    echo -e "${YELLOW}💡 Free up some space and try again${NC}"
else
    echo -e "${GREEN}✅ Disk space OK: ${DISK_USAGE}% used${NC}"
fi

# Step 5: Check Solana installation
echo -e "${BLUE}5. Checking Solana installation...${NC}"
SOLANA_VERSION=$(solana --version 2>/dev/null || echo "not found")
echo -e "${BLUE}Solana version: ${SOLANA_VERSION}${NC}"

if ! command -v solana-test-validator &> /dev/null; then
    echo -e "${RED}❌ solana-test-validator not found${NC}"
    echo -e "${YELLOW}💡 Reinstalling Solana CLI...${NC}"
    
    # Reinstall Solana
    sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
    export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
    
    if command -v solana-test-validator &> /dev/null; then
        echo -e "${GREEN}✅ solana-test-validator installed${NC}"
    else
        echo -e "${RED}❌ Failed to install solana-test-validator${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ solana-test-validator found${NC}"
fi

# Step 6: Try starting validator with verbose output
echo -e "${BLUE}6. Starting validator with detailed logging...${NC}"

# Create a clean ledger directory
mkdir -p /tmp/test-ledger-clean

echo -e "${BLUE}Starting validator...${NC}"
solana-test-validator \
    --ledger /tmp/test-ledger-clean \
    --reset \
    --quiet \
    --log /tmp/validator.log &

VALIDATOR_PID=$!
echo -e "${BLUE}Validator PID: $VALIDATOR_PID${NC}"

# Wait and check
sleep 8

if ps -p $VALIDATOR_PID > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Validator started successfully!${NC}"
    
    # Test connection
    solana config set --url localhost >/dev/null 2>&1
    sleep 2
    
    if solana cluster-version >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Connected to validator${NC}"
        
        # Get some SOL
        echo -e "${BLUE}Getting test SOL...${NC}"
        solana airdrop 2 >/dev/null 2>&1
        BALANCE=$(solana balance 2>/dev/null || echo "0 SOL")
        echo -e "${GREEN}💰 Balance: ${BALANCE}${NC}"
        
        echo -e "${GREEN}🎉 Validator is working correctly!${NC}"
        echo -e "${BLUE}You can now deploy with: ${YELLOW}anchor deploy${NC}"
        
    else
        echo -e "${RED}❌ Cannot connect to validator${NC}"
    fi
    
    # Keep validator running for a bit
    echo -e "${BLUE}Validator will run for 30 seconds for testing...${NC}"
    sleep 30
    
    # Clean shutdown
    kill $VALIDATOR_PID 2>/dev/null
    
else
    echo -e "${RED}❌ Validator failed to start${NC}"
    
    # Show logs
    echo -e "${YELLOW}Checking logs...${NC}"
    if [ -f "/tmp/validator.log" ]; then
        echo -e "${BLUE}Last 20 lines of validator log:${NC}"
        tail -20 /tmp/validator.log
    fi
    
    # Check system resources
    echo -e "${BLUE}System resources:${NC}"
    echo -e "Memory: $(free -h | grep Mem | awk '{print $3 "/" $2}')"
    echo -e "CPU: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)% used"
    
    # Common solutions
    echo -e "${YELLOW}💡 Common solutions:${NC}"
    echo -e "   1. Restart your terminal/shell"
    echo -e "   2. Update Solana: ${BLUE}solana-install update${NC}"
    echo -e "   3. Check system resources (RAM/CPU)"
    echo -e "   4. Try a different port: ${BLUE}solana-test-validator --rpc-port 8900${NC}"
    echo -e "   5. Reboot your system if all else fails"
fi

# Cleanup
pkill -f solana-test-validator 2>/dev/null || true

echo -e "${BLUE}=== Troubleshooting Complete ===${NC}"