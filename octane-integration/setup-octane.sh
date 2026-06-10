#!/bin/bash

echo "🚀 Setting up Octane Relayer (No API keys needed!)"
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Please run this script from the octane-integration directory"
    exit 1
fi

echo "1️⃣ Generating Octane relayer keypair..."
node generate-octane-keypair.js

echo ""
echo "2️⃣ Creating environment configuration..."

# Create .env file with the generated keypair
if [ -f "octane-keypair-*.env" ]; then
    KEYPAIR_FILE=$(ls octane-keypair-*.env | head -1)
    echo "Found keypair file: $KEYPAIR_FILE"
    
    # Extract the keys from the generated file
    PRIVATE_KEY=$(grep "OCTANE_RELAYER_PRIVATE_KEY=" "$KEYPAIR_FILE" | cut -d'=' -f2)
    PUBLIC_KEY=$(grep "OCTANE_RELAYER_PUBLIC_KEY=" "$KEYPAIR_FILE" | cut -d'=' -f2)
    
    # Create complete .env file
    cat > .env << EOF
# Octane Gasless Relayer Configuration
# Generated on $(date)

# Solana Network Configuration
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_COMMITMENT=confirmed
SOLANA_NETWORK=mainnet-beta

# Octane Relayer Configuration
OCTANE_RELAYER_PRIVATE_KEY=$PRIVATE_KEY
OCTANE_RELAYER_PUBLIC_KEY=$PUBLIC_KEY

# pSOL Protocol Configuration (UPDATE THIS!)
PSOL_PROGRAM_ID=your_psol_program_id_here

# Fee Token Configuration (Mainnet addresses - no keys needed)
USDC_MINT=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
USDC_DECIMALS=6
USDT_MINT=Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB
USDT_DECIMALS=6

# Fee Configuration
OCTANE_FEE_RATE_BP=100
MIN_USDC_FEE=10000
MIN_USDT_FEE=10000
MAX_USDC_AMOUNT=1000000000
MAX_USDT_AMOUNT=1000000000

# Server Configuration
PORT=3002
ALLOWED_ORIGINS=http://localhost:3000,https://your-frontend-domain.com

# Rate Limiting
RATE_LIMIT_POINTS=15
RATE_LIMIT_DURATION=60

# Security
ENABLE_SIGNATURE_VERIFICATION=true
MAX_TRANSACTION_SIZE=1048576
ADMIN_KEY=your_secure_admin_key_here

# Health Check Configuration
MIN_SOL_BALANCE=0.05
MIN_TOKEN_BALANCE=1000000
EOF

    echo "✅ .env file created successfully!"
    echo ""
    echo "3️⃣ What you need to do next:"
    echo ""
    echo "📝 REQUIRED: Update your pSOL Program ID in .env:"
    echo "   PSOL_PROGRAM_ID=your_actual_program_id"
    echo ""
    echo "💰 REQUIRED: Fund your relayer account with SOL:"
    echo "   Address: $PUBLIC_KEY"
    echo "   Minimum: 0.1 SOL for transaction fees"
    echo "   Command: solana transfer $PUBLIC_KEY 0.1"
    echo ""
    echo "🔧 OPTIONAL: Improve RPC performance:"
    echo "   - Use Helius RPC if you have an API key"
    echo "   - Use QuickNode, Alchemy, or other paid RPC"
    echo ""
    echo "🧪 OPTIONAL: Fund with test tokens:"
    echo "   - Send some USDC to test fee collection"
    echo "   - Send some USDT for multi-token testing"
    echo ""
    echo "✅ No API keys required - Octane uses standard Solana infrastructure!"
    
else
    echo "❌ Keypair generation failed. Please run manually:"
    echo "   node generate-octane-keypair.js"
fi