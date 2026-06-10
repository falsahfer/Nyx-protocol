const { Keypair } = require('@solana/web3.js');
const bs58 = require('bs58');

// Generate a new keypair for the relayer
const relayerKeypair = Keypair.generate();

console.log('🔑 Relayer Keypair Generated:');
console.log('Public Key:', relayerKeypair.publicKey.toString());
console.log('Private Key (Base58):', bs58.encode(relayerKeypair.secretKey));
console.log('');
console.log('⚠️  IMPORTANT: Save the private key securely!');
console.log('Add this to your .env file:');
console.log(`RELAYER_PRIVATE_KEY=${bs58.encode(relayerKeypair.secretKey)}`);
console.log('');
console.log('💰 Fund this relayer account with SOL for transaction fees');
console.log('💰 Register this relayer in your pSOL protocol');

// Also generate the relayer account address for registration
console.log('');
console.log('📝 Use this public key to register the relayer in your protocol:');
console.log(relayerKeypair.publicKey.toString());