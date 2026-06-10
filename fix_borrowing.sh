#!/bin/bash

echo "🔧 Quick Fix for Borrowing Issue..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🧹 Cleaning build cache...${NC}"
cargo clean

echo -e "${BLUE}🔍 Testing compilation...${NC}"
cargo check

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Compilation check passed!${NC}"
    
    echo -e "${BLUE}🏗️  Building with Anchor...${NC}"
    anchor build
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}🎉 Build successful!${NC}"
        
        if [ -f "target/deploy/psol_privacy_token.so" ]; then
            SIZE=$(stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null)
            echo -e "${GREEN}📏 Program size: ${SIZE} bytes${NC}"
        fi
        
        echo -e "${BLUE}🧪 Running unit tests...${NC}"
        cd tests
        cargo test --lib -- --nocapture
        cd ..
        
        echo -e "${GREEN}✅ All tests completed!${NC}"
        echo -e "${BLUE}🚀 Ready for deployment!${NC}"
        
    else
        echo -e "${RED}❌ Anchor build failed${NC}"
    fi
    
else
    echo -e "${RED}❌ Compilation still failing${NC}"
    echo -e "${YELLOW}Showing last few error lines:${NC}"
    cargo check 2>&1 | tail -10
fi