const HeliusRelayerService = require('./src/HeliusRelayerService');

async function testRelayerService() {
    console.log('🧪 Testing Helius Relayer Service...\n');
    
    try {
        // Initialize the relayer service
        const relayer = new HeliusRelayerService();
        
        console.log('1️⃣ Checking relayer status...');
        const status = await relayer.checkRelayerStatus();
        console.log('Status:', status);
        console.log('');
        
        if (!status.isReady) {
            console.log('⚠️  Relayer needs funding! Send some SOL to:', status.publicKey);
            console.log('   Minimum recommended: 0.1 SOL for transaction fees');
            return;
        }
        
        console.log('2️⃣ Getting relayer statistics...');
        const stats = await relayer.getRelayerStats();
        console.log('Stats:', stats);
        console.log('');
        
        console.log('3️⃣ Testing Helius RPC connection...');
        const latestBlockhash = await relayer.connection.getLatestBlockhash();
        console.log('Latest blockhash:', latestBlockhash.blockhash);
        console.log('');
        
        console.log('✅ All tests passed! Helius Relayer Service is ready.');
        console.log('');
        console.log('🚀 Next steps:');
        console.log('   - Integrate with your pSOL program');
        console.log('   - Set up API endpoints for transaction relaying');
        console.log('   - Implement frontend integration');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('');
        console.log('🔧 Troubleshooting:');
        console.log('   - Check your .env file configuration');
        console.log('   - Verify HELIUS_API_KEY is valid');
        console.log('   - Ensure RELAYER_PRIVATE_KEY is properly formatted');
        console.log('   - Fund the relayer account with SOL');
    }
}

// Run the test
testRelayerService();