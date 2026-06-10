#!/bin/bash

# Multi-Relayer Setup Script
echo "🚀 Setting up multiple relayers for enhanced privacy and redundancy..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Please run this script from the helius-integration directory"
    exit 1
fi

# Ask user how many relayers they want
read -p "How many relayers would you like to set up? (default: 3): " RELAYER_COUNT
RELAYER_COUNT=${RELAYER_COUNT:-3}

echo "📝 Generating $RELAYER_COUNT relayer keypairs..."

# Generate multiple relayers
node generate-multiple-relayers.js $RELAYER_COUNT

echo ""
echo "✅ Multi-relayer setup complete!"
echo ""
echo "📋 Next steps:"
echo "   1. Fund each relayer address with SOL (minimum 0.1 SOL each)"
echo "   2. Update the .env files in the relayers/ directory with your API keys"
echo "   3. Choose your deployment method:"
echo ""
echo "🔧 Deployment Options:"
echo ""
echo "   Option A - Single Service with Pool Manager:"
echo "     • Copy relayer private keys to your main .env file"
echo "     • Use RELAYER_PRIVATE_KEY_1, RELAYER_PRIVATE_KEY_2, etc."
echo "     • Run: npm run pool-server"
echo ""
echo "   Option B - Multiple Independent Services:"
echo "     • Use the generated .env files in relayers/ directory"
echo "     • Run: cd relayers && ./start-all.sh"
echo ""
echo "   Option C - Docker Deployment:"
echo "     • Run: cd relayers && docker-compose up -d"
echo ""
echo "   Option D - Load Balanced Setup:"
echo "     • Deploy services using Option B or C"
echo "     • Set up nginx load balancer using generated config"
echo ""
echo "💡 Recommended for production: Option A (Pool Manager) for simplicity"
echo "💡 Recommended for high availability: Option D (Load Balanced)"
echo ""
echo "📊 Monitor your relayers at:"
echo "   • Health: http://localhost:3001/health"
echo "   • Stats: http://localhost:3001/api/pool/stats"
echo ""
echo "🔐 Security reminders:"
echo "   • Keep private keys secure and backed up"
echo "   • Monitor relayer balances regularly"
echo "   • Set up alerts for unhealthy relayers"
echo "   • Use strong admin keys for pool management"