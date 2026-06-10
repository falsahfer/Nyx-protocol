#!/bin/bash

echo "🔧 Comprehensive Fix for pSOL Privacy Token..."

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🧹 Step 1: Deep Clean${NC}"
cargo clean
rm -rf target/
rm -rf .anchor/
rm -rf node_modules/
rm -f Cargo.lock

echo -e "${BLUE}🦀 Step 2: Update Rust Toolchain${NC}"
rustup update stable
rustup default stable

echo -e "${BLUE}⚓ Step 3: Update Anchor${NC}"
# Remove old anchor installation
cargo uninstall anchor-cli 2>/dev/null || true

# Install latest Anchor
echo "Installing Anchor CLI..."
cargo install --git https://github.com/coral-xyz/anchor avm --locked --force
avm install latest
avm use latest

echo -e "${BLUE}📦 Step 4: Update Dependencies${NC}"
# Update Cargo.toml with exact compatible versions
cat > Cargo.toml << 'EOF'
[package]
name = "psol-privacy-token"
version = "0.1.0"
description = "pSOL Privacy Token - Advanced privacy protocol for Solana"
edition = "2021"
license = "MIT"

[lib]
crate-type = ["cdylib", "lib"]
name = "psol_privacy_token"

[features]
no-entrypoint = []
no-idl = []
no-log-ix-name = []
cpi = ["no-entrypoint"]
default = []

[dependencies]
anchor-lang = { version = "0.29.0", features = ["init-if-needed"] }
anchor-spl = "0.29.0"

[dev-dependencies]
anchor-client = "0.29.0"
solana-program-test = "1.17.0"
solana-sdk = "1.17.0"
tokio = { version = "1.0", features = ["full"] }

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.dev]
overflow-checks = true
EOF

echo -e "${GREEN}✅ Updated Cargo.toml${NC}"

# Update Anchor.toml
cat > Anchor.toml << 'EOF'
[features]
seeds = false
skip-lint = false

[programs.devnet]
psol_privacy_token = "Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"

[registry]
url = "https://api.apr.dev"

[provider]
cluster = "devnet"
wallet = "~/.config/solana/id.json"

[scripts]
test = "yarn run ts-mocha -p ./tsconfig.json -t 1000000 tests/**/*.ts"

[test]
startup_wait = 5000
shutdown_wait = 2000
upgradeable = false

[[test.genesis]]
address = "Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"
program = "target/deploy/psol_privacy_token.so"

[test.validator]
url = "https://api.devnet.solana.com"

[[test.validator.clone]]
address = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
EOF

echo -e "${GREEN}✅ Updated Anchor.toml${NC}"

echo -e "${BLUE}🔧 Step 5: Fix Test Dependencies${NC}"
cat > tests/Cargo.toml << 'EOF'
[package]
name = "psol-privacy-token-tests"
version = "0.1.0"
edition = "2021"

[dependencies]
anchor-lang = { version = "0.29.0", features = ["init-if-needed"] }
anchor-client = "0.29.0"
solana-program-test = "1.17.0"
solana-sdk = "1.17.0"
tokio = { version = "1.0", features = ["full"] }
psol-privacy-token = { path = ".." }

[profile.dev]
overflow-checks = true
EOF

echo -e "${GREEN}✅ Updated tests/Cargo.toml${NC}"

echo -e "${BLUE}🔄 Step 6: Generate New Cargo.lock${NC}"
cargo generate-lockfile

echo -e "${BLUE}🏗️  Step 7: Build with Verbose Output${NC}"
echo "Building program..."
anchor build --verbose

if [ $? -eq 0 ]; then
    echo -e "${GREEN}🎉 Build Successful!${NC}"
    
    # Show program info
    if [ -f "target/deploy/psol_privacy_token.so" ]; then
        SIZE=$(stat -f%z "target/deploy/psol_privacy_token.so" 2>/dev/null || stat -c%s "target/deploy/psol_privacy_token.so" 2>/dev/null)
        echo -e "${GREEN}📏 Program size: ${SIZE} bytes${NC}"
    fi
    
    echo -e "${BLUE}🧪 Running Tests...${NC}"
    cd tests
    cargo test --lib -- --nocapture
    cd ..
    
    echo -e "${GREEN}✅ All fixes applied successfully!${NC}"
    echo -e "${BLUE}📝 Next steps:${NC}"
    echo -e "   1. Test deployment: ${YELLOW}./deploy_devnet.sh${NC}"
    echo -e "   2. Run full tests: ${YELLOW}anchor test${NC}"
    
else
    echo -e "${RED}❌ Build still failing${NC}"
    echo -e "${YELLOW}🔍 Checking specific errors...${NC}"
    
    # Show detailed error information
    echo -e "${BLUE}Rust version:${NC}"
    rustc --version
    
    echo -e "${BLUE}Anchor version:${NC}"
    anchor --version
    
    echo -e "${BLUE}Last build errors:${NC}"
    anchor build 2>&1 | tail -20
    
    echo -e "${YELLOW}💡 Manual steps to try:${NC}"
    echo -e "   1. ${BLUE}rustup toolchain install stable${NC}"
    echo -e "   2. ${BLUE}rustup default stable${NC}"
    echo -e "   3. ${BLUE}cargo install --git https://github.com/coral-xyz/anchor anchor-cli --locked${NC}"
    echo -e "   4. ${BLUE}solana-install init 1.17.0${NC}"
fi

echo -e "\n${BLUE}=== Fix Complete ===${NC}"