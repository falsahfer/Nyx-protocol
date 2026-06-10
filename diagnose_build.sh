#!/bin/bash

echo "🔧 Diagnosing pSOL Privacy Token Build Issues..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== System Information ===${NC}"

# Check Rust installation
echo -e "${BLUE}🦀 Rust Version:${NC}"
if command -v rustc &> /dev/null; then
    rustc --version
    cargo --version
    echo -e "${GREEN}✅ Rust is installed${NC}"
else
    echo -e "${RED}❌ Rust not found${NC}"
    echo -e "${YELLOW}💡 Install Rust: curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh${NC}"
fi

# Check Solana CLI
echo -e "\n${BLUE}⚡ Solana CLI:${NC}"
if command -v solana &> /dev/null; then
    solana --version
    echo -e "${GREEN}✅ Solana CLI is installed${NC}"
else
    echo -e "${RED}❌ Solana CLI not found${NC}"
    echo -e "${YELLOW}💡 Install Solana CLI: sh -c \"\$(curl -sSfL https://release.solana.com/stable/install)\"${NC}"
fi

# Check Anchor
echo -e "\n${BLUE}⚓ Anchor Framework:${NC}"
if command -v anchor &> /dev/null; then
    anchor --version
    echo -e "${GREEN}✅ Anchor is installed${NC}"
else
    echo -e "${RED}❌ Anchor not found${NC}"
    echo -e "${YELLOW}💡 Install Anchor: cargo install --git https://github.com/coral-xyz/anchor avm --locked --force${NC}"
fi

echo -e "\n${BLUE}=== Project Structure ===${NC}"

# Check project files
FILES=(
    "Cargo.toml"
    "Anchor.toml"
    "src/lib.rs"
    "tests/Cargo.toml"
)

for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "${GREEN}✅ $file exists${NC}"
    else
        echo -e "${RED}❌ $file missing${NC}"
    fi
done

# Check target directory
if [ -d "target" ]; then
    echo -e "${GREEN}✅ target directory exists${NC}"
    if [ -f "target/deploy/psol_privacy_token.so" ]; then
        SIZE=$(stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null)
        echo -e "${GREEN}✅ Program binary exists (${SIZE} bytes)${NC}"
    else
        echo -e "${YELLOW}⚠️  Program binary not found${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  target directory not found${NC}"
fi

echo -e "\n${BLUE}=== Dependency Check ===${NC}"

# Check Cargo.toml dependencies
if [ -f "Cargo.toml" ]; then
    echo -e "${BLUE}📦 Main dependencies:${NC}"
    grep -A 10 "\[dependencies\]" Cargo.toml | grep -E "(anchor-lang|anchor-spl|solana-program)" || echo -e "${YELLOW}⚠️  No Anchor dependencies found${NC}"
fi

if [ -f "tests/Cargo.toml" ]; then
    echo -e "\n${BLUE}🧪 Test dependencies:${NC}"
    grep -A 10 "\[dependencies\]" tests/Cargo.toml | grep -E "(anchor-lang|solana-program-test)" || echo -e "${YELLOW}⚠️  No test dependencies found${NC}"
fi

echo -e "\n${BLUE}=== Build Diagnostics ===${NC}"

# Try basic cargo check
echo -e "${BLUE}🔍 Running cargo check...${NC}"
cargo check 2>&1 | head -20

# Check for common issues
echo -e "\n${BLUE}=== Common Issues Check ===${NC}"

# Check for version mismatches
if grep -q "anchor-lang.*0.29" Cargo.toml && grep -q "solana-program.*1.17" Cargo.toml; then
    echo -e "${GREEN}✅ Anchor and Solana versions are compatible${NC}"
else
    echo -e "${YELLOW}⚠️  Potential version mismatch detected${NC}"
fi

# Check for missing features
if grep -q "no-entrypoint" Cargo.toml; then
    echo -e "${GREEN}✅ Anchor features configured${NC}"
else
    echo -e "${YELLOW}⚠️  Anchor features might be missing${NC}"
fi

echo -e "\n${BLUE}=== Recommendations ===${NC}"

echo -e "${YELLOW}💡 If you're experiencing build issues, try:${NC}"
echo -e "   1. ${BLUE}cargo clean${NC} - Clean build artifacts"
echo -e "   2. ${BLUE}anchor clean${NC} - Clean Anchor artifacts"
echo -e "   3. ${BLUE}rustup update${NC} - Update Rust toolchain"
echo -e "   4. ${BLUE}cargo update${NC} - Update dependencies"
echo -e "   5. ${BLUE}anchor build${NC} - Build with Anchor"

echo -e "\n${YELLOW}🔧 For 'No such file or directory' errors:${NC}"
echo -e "   1. Check that all required files exist"
echo -e "   2. Ensure proper file permissions"
echo -e "   3. Verify project structure matches Anchor conventions"
echo -e "   4. Make sure you're in the project root directory"

echo -e "\n${GREEN}🎯 Quick Fix Commands:${NC}"
echo -e "   ${BLUE}chmod +x *.sh${NC}                    # Make scripts executable"
echo -e "   ${BLUE}cargo clean && anchor build${NC}      # Clean rebuild"
echo -e "   ${BLUE}rm -rf target && anchor build${NC}    # Force clean rebuild"

echo -e "\n${BLUE}=== Diagnosis Complete ===${NC}"