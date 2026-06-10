const { Keypair } = require('@solana/web3.js');
const bs58 = require('bs58');
const fs = require('fs');

console.log('🔑 Generating Octane relayer keypair...\n');

// Generate new keypair
const keypair = Keypair.generate();
const privateKeyBase58 = bs58.encode(keypair.secretKey);
const publicKey = keypair.publicKey.toString();

console.log('✅ Keypair generated successfully!');
console.log('');
console.log('🔐 Private Key (Base58):');
console.log(privateKeyBase58);
console.log('');
console.log('🔑 Public Key:');
console.log(publicKey);
console.log('');

// Create complete .env file with your pSOL Program ID
const envConfig = `# Octane Gasless Relayer Configuration
# Generated on ${new Date().toISOString()}

# Solana Network Configuration
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
SOLANA_COMMITMENT=confirmed
SOLANA_NETWORK=mainnet-beta

# Octane Relayer Configuration
OCTANE_RELAYER_PRIVATE_KEY=${privateKeyBase58}
OCTANE_RELAYER_PUBLIC_KEY=${publicKey}

# pSOL Protocol Configuration
PSOL_PROGRAM_ID=HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4

# Fee Token Configuration (Mainnet addresses)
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
ADMIN_KEY=octane_admin_${Date.now()}

# Health Check Configuration
MIN_SOL_BALANCE=0.05
MIN_TOKEN_BALANCE=1000000
`;

// Save .env file
fs.writeFileSync('.env', envConfig);

console.log('📁 Configuration saved to .env file');
console.log('');
console.log('💰 IMPORTANT: Fund your relayer account with SOL:');
console.log(`   Address: ${publicKey}`);
console.log('   Minimum: 0.1 SOL for transaction fees');
console.log('   Command: solana transfer ' + publicKey + ' 0.1');
console.log('');
console.log('🧪 Optional: Fund with test tokens:');
console.log('   - Send some USDC for fee collection testing');
console.log('   - Send some USDT for multi-token testing');
console.log('');
console.log('✅ Octane setup complete! No API keys needed.');

// Save keypair info for reference
const keypairInfo = {
    privateKey: privateKeyBase58,
    publicKey,
    generated: new Date().toISOString(),
    programId: 'HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4'
};

fs.writeFileSync('octane-keypair-info.json', JSON.stringify(keypairInfo, null, 2));
console.log('📋 Keypair info saved to octane-keypair-info.json');