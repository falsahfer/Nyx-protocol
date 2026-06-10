#!/bin/bash

echo "🔧 Fixing pSOL Privacy Token Build Issues..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Make all scripts executable
echo -e "${BLUE}📝 Making scripts executable...${NC}"
chmod +x *.sh
echo -e "${GREEN}✅ Scripts are now executable${NC}"

# Clean all build artifacts
echo -e "${BLUE}🧹 Cleaning build artifacts...${NC}"
cargo clean
rm -rf target/
rm -rf .anchor/
echo -e "${GREEN}✅ Build artifacts cleaned${NC}"

# Update Rust toolchain
echo -e "${BLUE}🦀 Updating Rust toolchain...${NC}"
rustup update
echo -e "${GREEN}✅ Rust toolchain updated${NC}"

# Check and fix Cargo.toml
echo -e "${BLUE}📦 Checking Cargo.toml...${NC}"
if [ -f "Cargo.toml" ]; then
    # Backup original
    cp Cargo.toml Cargo.toml.backup
    echo -e "${GREEN}✅ Cargo.toml backed up${NC}"
else
    echo -e "${RED}❌ Cargo.toml not found${NC}"
    exit 1
fi

# Check and fix Anchor.toml
echo -e "${BLUE}⚓ Checking Anchor.toml...${NC}"
if [ -f "Anchor.toml" ]; then
    # Backup original
    cp Anchor.toml Anchor.toml.backup
    echo -e "${GREEN}✅ Anchor.toml backed up${NC}"
else
    echo -e "${RED}❌ Anchor.toml not found${NC}"
    exit 1
fi

# Create necessary directories
echo -e "${BLUE}📁 Creating necessary directories...${NC}"
mkdir -p target/deploy
mkdir -p target/idl
mkdir -p .anchor
echo -e "${GREEN}✅ Directories created${NC}"

# Fix file permissions
echo -e "${BLUE}🔐 Fixing file permissions...${NC}"
find . -name "*.rs" -exec chmod 644 {} \;
find . -name "*.toml" -exec chmod 644 {} \;
find . -name "*.json" -exec chmod 644 {} \;
echo -e "${GREEN}✅ File permissions fixed${NC}"

# Update dependencies
echo -e "${BLUE}📦 Updating dependencies...${NC}"
cargo update
echo -e "${GREEN}✅ Dependencies updated${NC}"

# Try to build
echo -e "${BLUE}🏗️  Attempting to build...${NC}"
anchor build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}🎉 Build successful!${NC}"
    
    # Show program info
    if [ -f "target/deploy/psol_privacy_token.so" ]; then
        SIZE=$(stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null)
        echo -e "${GREEN}📏 Program size: ${SIZE} bytes${NC}"
    fi
    
    echo -e "${BLUE}✨ Next steps:${NC}"
    echo -e "   1. Run tests: ${YELLOW}./test_protocol.sh${NC}"
    echo -e "   2. Deploy to devnet: ${YELLOW}./deploy_devnet.sh${NC}"
    echo -e "   3. Test on devnet: ${YELLOW}anchor test --provider.cluster devnet${NC}"
    
else
    echo -e "${RED}❌ Build still failing${NC}"
    echo -e "${YELLOW}💡 Additional troubleshooting:${NC}"
    echo -e "   1. Check Rust version: ${BLUE}rustc --version${NC}"
    echo -e "   2. Check Anchor version: ${BLUE}anchor --version${NC}"
    echo -e "   3. Reinstall Anchor: ${BLUE}cargo install --git https://github.com/coral-xyz/anchor avm --locked --force${NC}"
    echo -e "   4. Check for syntax errors in src/lib.rs"
    echo -e "   5. Run diagnostic: ${BLUE}./diagnose_build.sh${NC}"
    
    # Show last few lines of build output for debugging
    echo -e "\n${BLUE}🔍 Last build output:${NC}"
    anchor build 2>&1 | tail -10
fi

echo -e "\n${BLUE}=== Fix Complete ===${NC}"