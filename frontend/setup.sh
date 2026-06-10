#!/bin/bash

# pSOL Frontend Setup Script
echo "🚀 Setting up pSOL Frontend..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the frontend directory."
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install additional required dependencies
echo "📦 Installing additional dependencies..."
npm install @tailwindcss/forms @tailwindcss/typography

# Create environment file
echo "🔧 Creating environment configuration..."
cat > .env.local << EOL
# Solana Configuration
REACT_APP_SOLANA_RPC_URL=https://api.devnet.solana.com
REACT_APP_PROGRAM_ID=Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY

# Relayer Service URLs
REACT_APP_HELIUS_RELAYER_URL=http://localhost:3001
REACT_APP_OCTANE_RELAYER_URL=http://localhost:3002
REACT_APP_JITO_RELAYER_URL=http://localhost:3003

# Network
REACT_APP_NETWORK=devnet
EOL

# Create PostCSS config
echo "🎨 Creating PostCSS configuration..."
cat > postcss.config.js << EOL
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
EOL

# Create .gitignore if it doesn't exist
if [ ! -f ".gitignore" ]; then
    echo "📝 Creating .gitignore..."
    cat > .gitignore << EOL
# Dependencies
node_modules/
/.pnp
.pnp.js

# Testing
/coverage

# Production
/build

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
EOL
fi

# Create public directory files if they don't exist
echo "🌐 Setting up public assets..."
mkdir -p public

# Create favicon
if [ ! -f "public/favicon.ico" ]; then
    echo "Creating placeholder favicon..."
    # This would normally be a real favicon file
    touch public/favicon.ico
fi

# Create manifest.json
cat > public/manifest.json << EOL
{
  "short_name": "pSOL",
  "name": "pSOL - Privacy-Enhanced Solana Protocol",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "64x64 32x32 24x24 16x16",
      "type": "image/x-icon"
    }
  ],
  "start_url": ".",
  "display": "standalone",
  "theme_color": "#9945FF",
  "background_color": "#1A1A2E"
}
EOL

# Create robots.txt
cat > public/robots.txt << EOL
User-agent: *
Disallow:
EOL

echo "✅ Frontend setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Optional: set REACT_APP_PROGRAM_ID in .env.local (default matches src/lib.rs declare_id!)"
echo "2. Start the relayer services (Helius, Octane, Jito)"
echo "3. Run 'npm start' to start the development server"
echo ""
echo "🔗 Useful commands:"
echo "  npm start          - Start development server"
echo "  npm run build      - Build for production"
echo "  npm test           - Run tests"
echo ""
echo "🌐 The app will be available at http://localhost:3000"
echo "📚 Make sure your relayer services are running on their respective ports"