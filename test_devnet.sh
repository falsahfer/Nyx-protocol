#!/bin/bash

# 🧪 pSOL Privacy Token - Devnet Testing Script
# =============================================

echo "🧪 pSOL Privacy Token - Devnet Testing"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

# Configuration
PROGRAM_ID="Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY"
DEVNET_URL="https://api.devnet.solana.com"

echo ""
echo "📋 STEP 1: Pre-Test Setup"
echo "========================="

# Ensure we're on devnet
solana config set --url $DEVNET_URL
print_status "Connected to devnet"

# Check wallet balance
balance=$(solana balance | cut -d' ' -f1)
if (( $(echo "$balance < 5" | bc -l) )); then
    print_warning "Low balance ($balance SOL). Requesting airdrop..."
    solana airdrop 5
    sleep 5
fi

wallet_address=$(solana address)
print_status "Wallet: $wallet_address"
print_status "Balance: $(solana balance)"

echo ""
echo "📋 STEP 2: Program Verification"
echo "==============================="

print_info "Checking if program is deployed..."
if solana program show $PROGRAM_ID &>/dev/null; then
    print_status "Program found on devnet: $PROGRAM_ID"
    
    # Get program info
    program_info=$(solana program show $PROGRAM_ID)
    echo "$program_info"
else
    print_error "Program not found on devnet. Deploy first with: ./deploy_devnet.sh"
    exit 1
fi

echo ""
echo "📋 STEP 3: Generate Test Accounts"
echo "================================="

# Create test accounts directory
mkdir -p test_accounts

# Generate test keypairs
print_info "Generating test keypairs..."

# Authority keypair (use main wallet)
authority_keypair="~/.config/solana/id.json"
authority_address=$wallet_address

# Test user keypair
if [[ ! -f "test_accounts/test_user.json" ]]; then
    solana-keygen new --no-bip39-passphrase --outfile test_accounts/test_user.json
fi
test_user_address=$(solana address -k test_accounts/test_user.json)

# Test relayer keypair
if [[ ! -f "test_accounts/test_relayer.json" ]]; then
    solana-keygen new --no-bip39-passphrase --outfile test_accounts/test_relayer.json
fi
test_relayer_address=$(solana address -k test_accounts/test_relayer.json)

print_status "Authority: $authority_address"
print_status "Test User: $test_user_address"
print_status "Test Relayer: $test_relayer_address"

# Fund test accounts
print_info "Funding test accounts..."
solana transfer --from ~/.config/solana/id.json $test_user_address 2 --allow-unfunded-recipient
solana transfer --from ~/.config/solana/id.json $test_relayer_address 5 --allow-unfunded-recipient

sleep 3

print_status "Test User Balance: $(solana balance -k test_accounts/test_user.json)"
print_status "Test Relayer Balance: $(solana balance -k test_accounts/test_relayer.json)"

echo ""
echo "📋 STEP 4: Create Test Script"
echo "============================="

# Create a comprehensive test script
cat > test_protocol.js << 'EOF'
const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, createMint, createAccount, mintTo } = require('@solana/spl-token');
const fs = require('fs');

// Program ID
const PROGRAM_ID = new PublicKey("Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY");

async function main() {
    console.log("🧪 Starting pSOL Privacy Token Tests");
    console.log("===================================");

    // Setup provider
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    // Load program
    const program = anchor.workspace.PsolPrivacyToken;
    
    console.log("✅ Connected to program:", program.programId.toString());
    console.log("✅ Provider wallet:", provider.wallet.publicKey.toString());

    // Load test accounts
    const testUser = Keypair.fromSecretKey(
        new Uint8Array(JSON.parse(fs.readFileSync('test_accounts/test_user.json')))
    );
    const testRelayer = Keypair.fromSecretKey(
        new Uint8Array(JSON.parse(fs.readFileSync('test_accounts/test_relayer.json')))
    );

    console.log("✅ Test User:", testUser.publicKey.toString());
    console.log("✅ Test Relayer:", testRelayer.publicKey.toString());

    try {
        // Test 1: Initialize Program
        console.log("\n🧪 Test 1: Initialize Program");
        console.log("=============================");
        
        const [privacyVault] = PublicKey.findProgramAddressSync(
            [Buffer.from("privacy_vault")],
            program.programId
        );

        // Create mint for pSOL
        const mint = await createMint(
            provider.connection,
            provider.wallet.payer,
            privacyVault,
            null,
            9 // 9 decimals for SOL
        );

        console.log("✅ Created mint:", mint.toString());
        console.log("✅ Privacy vault PDA:", privacyVault.toString());

        // Initialize the program
        try {
            await program.methods
                .initialize(null) // No auditor
                .accounts({
                    authority: provider.wallet.publicKey,
                    privacyVault: privacyVault,
                    mint: mint,
                    tokenProgram: TOKEN_PROGRAM_ID,
                    systemProgram: SystemProgram.programId,
                    rent: anchor.web3.SYSVAR_RENT_PUBKEY,
                })
                .rpc();
            
            console.log("✅ Program initialized successfully");
        } catch (error) {
            if (error.message.includes("already in use")) {
                console.log("ℹ️  Program already initialized");
            } else {
                throw error;
            }
        }

        // Test 2: Initialize User Vault Registry
        console.log("\n🧪 Test 2: Initialize User Vault Registry");
        console.log("=========================================");

        const [userVaultRegistry] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_vault_registry")],
            program.programId
        );

        try {
            await program.methods
                .initializeUserVaultRegistry(new anchor.BN(1000)) // Max 1000 vaults
                .accounts({
                    registry: userVaultRegistry,
                    authority: provider.wallet.publicKey,
                    systemProgram: SystemProgram.programId,
                    rent: anchor.web3.SYSVAR_RENT_PUBKEY,
                })
                .rpc();
            
            console.log("✅ User vault registry initialized");
        } catch (error) {
            if (error.message.includes("already in use")) {
                console.log("ℹ️  User vault registry already initialized");
            } else {
                throw error;
            }
        }

        // Test 3: Initialize User Identity
        console.log("\n🧪 Test 3: Initialize User Identity");
        console.log("===================================");

        const [userIdentity] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_identity"), testUser.publicKey.toBuffer()],
            program.programId
        );

        try {
            await program.methods
                .initializeUserIdentity(null) // No additional data
                .accounts({
                    identity: userIdentity,
                    user: testUser.publicKey,
                    systemProgram: SystemProgram.programId,
                    rent: anchor.web3.SYSVAR_RENT_PUBKEY,
                })
                .signers([testUser])
                .rpc();
            
            console.log("✅ User identity initialized");
        } catch (error) {
            if (error.message.includes("already in use")) {
                console.log("ℹ️  User identity already initialized");
            } else {
                throw error;
            }
        }

        // Test 4: Initialize User Vault
        console.log("\n🧪 Test 4: Initialize User Vault");
        console.log("================================");

        const [userVault] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_vault"), testUser.publicKey.toBuffer(), mint.toBuffer()],
            program.programId
        );

        const [userVaultMetadata] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_vault_metadata"), userVault.toBuffer()],
            program.programId
        );

        const [vaultAuthority] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_vault_authority"), userVault.toBuffer()],
            program.programId
        );

        const [vaultTokenAccount] = PublicKey.findProgramAddressSync(
            [Buffer.from("user_vault_token"), userVault.toBuffer(), mint.toBuffer()],
            program.programId
        );

        // Create user token account
        const userTokenAccount = await createAccount(
            provider.connection,
            provider.wallet.payer,
            mint,
            testUser.publicKey
        );

        try {
            await program.methods
                .initializeUserVault("Test Vault", "A test vault for SOL")
                .accounts({
                    userVault: userVault,
                    registry: userVaultRegistry,
                    metadata: userVaultMetadata,
                    identity: userIdentity,
                    user: testUser.publicKey,
                    tokenMint: mint,
                    userTokenAccount: userTokenAccount,
                    vaultTokenAccount: vaultTokenAccount,
                    vaultAuthority: vaultAuthority,
                    systemProgram: SystemProgram.programId,
                    tokenProgram: TOKEN_PROGRAM_ID,
                    rent: anchor.web3.SYSVAR_RENT_PUBKEY,
                })
                .signers([testUser])
                .rpc();
            
            console.log("✅ User vault initialized");
        } catch (error) {
            if (error.message.includes("already in use")) {
                console.log("ℹ️  User vault already initialized");
            } else {
                throw error;
            }
        }

        // Test 5: Initialize Relayer Registry
        console.log("\n🧪 Test 5: Initialize Relayer Registry");
        console.log("=====================================");

        const [relayerRegistry] = PublicKey.findProgramAddressSync(
            [Buffer.from("relayer_registry")],
            program.programId
        );

        try {
            await program.methods
                .initializeRelayerRegistry(
                    50, // max relayers
                    new anchor.BN(LAMPORTS_PER_SOL), // min stake (1 SOL)
                    10, // default fee rate (0.1%)
                    true // direct fee transfer
                )
                .accounts({
                    relayerRegistry: relayerRegistry,
                    authority: provider.wallet.publicKey,
                    privacyVault: privacyVault,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();
            
            console.log("✅ Relayer registry initialized");
        } catch (error) {
            if (error.message.includes("already in use")) {
                console.log("ℹ️  Relayer registry already initialized");
            } else {
                throw error;
            }
        }

        console.log("\n🎉 All tests completed successfully!");
        console.log("===================================");
        console.log("✅ Program is ready for use on devnet");
        console.log("✅ User vault system is operational");
        console.log("✅ Relayer network is initialized");
        
        console.log("\n📊 Test Summary:");
        console.log("- Program ID:", program.programId.toString());
        console.log("- Privacy Vault:", privacyVault.toString());
        console.log("- User Vault Registry:", userVaultRegistry.toString());
        console.log("- Test User Vault:", userVault.toString());
        console.log("- Relayer Registry:", relayerRegistry.toString());

    } catch (error) {
        console.error("❌ Test failed:", error);
        process.exit(1);
    }
}

main().catch(console.error);
EOF

print_status "Test script created: test_protocol.js"

echo ""
echo "📋 STEP 5: Install Dependencies"
echo "==============================="

# Create package.json if it doesn't exist
if [[ ! -f "package.json" ]]; then
    print_info "Creating package.json..."
    cat > package.json << EOF
{
  "name": "psol-privacy-token-tests",
  "version": "1.0.0",
  "description": "Tests for pSOL Privacy Token Protocol",
  "main": "test_protocol.js",
  "scripts": {
    "test": "node test_protocol.js",
    "test-devnet": "anchor test --provider.cluster devnet"
  },
  "dependencies": {
    "@coral-xyz/anchor": "^0.28.0",
    "@solana/web3.js": "^1.87.6",
    "@solana/spl-token": "^0.3.8"
  }
}
EOF
fi

# Install dependencies
if command -v npm &> /dev/null; then
    print_info "Installing Node.js dependencies..."
    npm install
    print_status "Dependencies installed"
elif command -v yarn &> /dev/null; then
    print_info "Installing Node.js dependencies with Yarn..."
    yarn install
    print_status "Dependencies installed"
else
    print_warning "Neither npm nor yarn found. Install Node.js dependencies manually:"
    echo "npm install @coral-xyz/anchor @solana/web3.js @solana/spl-token"
fi

echo ""
echo "📋 STEP 6: Run Tests"
echo "==================="

print_info "Running protocol tests..."

if command -v node &> /dev/null; then
    if node test_protocol.js; then
        print_status "All tests passed!"
    else
        print_error "Some tests failed. Check the output above."
    fi
else
    print_warning "Node.js not found. Install Node.js to run the test script."
    print_info "You can still test manually using Solana CLI commands."
fi

echo ""
echo "🎉 DEVNET TESTING SETUP COMPLETE!"
echo "================================="
print_status "Your pSOL Privacy Token protocol is ready for testing on devnet!"

echo ""
echo "📊 Testing Summary:"
echo "- Network: Devnet"
echo "- Program ID: $PROGRAM_ID"
echo "- Authority: $authority_address"
echo "- Test User: $test_user_address"
echo "- Test Relayer: $test_relayer_address"

echo ""
echo "🔗 Useful Links:"
echo "- Solana Explorer: https://explorer.solana.com/address/$PROGRAM_ID?cluster=devnet"
echo "- Your Wallet: https://explorer.solana.com/address/$authority_address?cluster=devnet"

echo ""
echo "🚀 Next Steps:"
echo "1. Run: node test_protocol.js (to test programmatically)"
echo "2. Run: anchor test --provider.cluster devnet (to run Anchor tests)"
echo "3. Test frontend integration with devnet"
echo "4. Monitor transactions: solana logs $PROGRAM_ID"
echo "5. Check account states on Solana Explorer"

echo ""
echo "💡 Manual Testing Commands:"
echo "- Check program: solana program show $PROGRAM_ID"
echo "- View logs: solana logs $PROGRAM_ID"
echo "- Check balance: solana balance"
echo "- Get more SOL: solana airdrop 5"