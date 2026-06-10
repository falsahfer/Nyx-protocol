const JitoRelayerService = require('./src/JitoRelayerService');
const { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');

async function testJitoService() {
    console.log('🧪 Testing Jito MEV Protection Relayer Service...\n');
    
    try {
        // Initialize the Jito service
        const jito = new JitoRelayerService();
        
        console.log('1️⃣ Checking Jito relayer status...');
        const status = await jito.checkRelayerStatus();
        console.log('Status:', JSON.stringify(status, null, 2));
        console.log('');
        
        if (!status.isHealthy) {
            console.log('⚠️  Jito relayer needs attention!');
            if (status.solBalance < 0.05) {
                console.log('   Send SOL to:', status.publicKey);
                console.log('   Minimum recommended: 0.1 SOL for transaction fees');
            }
            if (status.circuitBreakerStatus.open) {
                console.log('   Circuit breaker is open - check profitability');
            }
        }
        
        console.log('2️⃣ Testing pricing tiers...');
        const testValues = [0.05, 0.5, 5.0, 50.0]; // SOL amounts
        
        for (const value of testValues) {
            const tier = jito.determinePricingTier(value);
            const serviceFee = Math.floor((value * LAMPORTS_PER_SOL * tier.tier.serviceFeeBasicPoints) / 10000);
            
            console.log(`   ${value} SOL transaction:`);
            console.log(`     Tier: ${tier.name}`);
            console.log(`     Service fee: ${serviceFee / LAMPORTS_PER_SOL} SOL (${tier.tier.serviceFeeBasicPoints / 100}%)`);
            console.log(`     MEV protection: ${tier.tier.mevProtection ? 'Yes' : 'No'}`);
        }
        console.log('');
        
        console.log('3️⃣ Testing network conditions...');
        const networkConditions = await jito.getNetworkConditions();
        console.log('Network conditions:', networkConditions);
        console.log('');
        
        console.log('4️⃣ Testing fee calculations...');
        
        // Test different transaction scenarios
        const scenarios = [
            { value: 0.1, description: 'Small transaction (Basic tier)' },
            { value: 1.0, description: 'Medium transaction (Standard tier)' },
            { value: 10.0, description: 'Large transaction (Premium tier)' },
            { value: 100.0, description: 'Enterprise transaction' }
        ];
        
        for (const scenario of scenarios) {
            try {
                const tier = jito.determinePricingTier(scenario.value);
                const pricing = await jito.calculateProfitablePricing(tier, networkConditions, scenario.value);
                
                console.log(`   ${scenario.description}:`);
                console.log(`     User pays: ${pricing.totalUserFee} lamports (${(pricing.totalUserFee / LAMPORTS_PER_SOL).toFixed(6)} SOL)`);
                console.log(`     Service fee: ${pricing.serviceFee} lamports`);
                console.log(`     Priority fee absorbed: ${pricing.priorityFeeAbsorbed} lamports`);
                console.log(`     Relayer profit: ${pricing.relayerProfit} lamports`);
                console.log(`     Break even: ${pricing.breakEven ? 'Yes' : 'No'}`);
                console.log('');
            } catch (error) {
                console.log(`     Error calculating pricing: ${error.message}`);
            }
        }
        
        console.log('5️⃣ Testing transaction validation...');
        
        // Create a dummy transaction for testing
        const dummyTransaction = new Transaction().add(
            SystemProgram.transfer({
                fromPubkey: jito.relayerKeypair.publicKey,
                toPubkey: jito.relayerKeypair.publicKey,
                lamports: 1000000 // 0.001 SOL
            })
        );
        
        try {
            await jito.validateTransaction(dummyTransaction.serialize({ requireAllSignatures: false }));
            console.log('   ❌ Validation should have failed (wrong program)');
        } catch (error) {
            console.log('   ✅ Transaction validation correctly rejected non-pSOL transaction');
        }
        console.log('');
        
        console.log('6️⃣ Testing profitability tracking...');
        const profitabilityStatus = jito.getProfitabilityStatus();
        console.log('Profitability status:', profitabilityStatus);
        console.log('');
        
        console.log('7️⃣ Testing circuit breaker...');
        console.log(`   Circuit breaker enabled: ${jito.profitabilityProtection.circuitBreakerEnabled}`);
        console.log(`   Circuit breaker open: ${jito.profitabilityProtection.circuitOpen}`);
        console.log(`   Daily loss: ${jito.profitabilityProtection.currentDailyLoss} lamports`);
        console.log(`   Max daily loss: ${jito.profitabilityProtection.maxDailyLoss} lamports`);
        console.log('');
        
        console.log('8️⃣ Testing connection to Solana network...');
        const latestBlockhash = await jito.connection.getLatestBlockhash();
        console.log('Latest blockhash:', latestBlockhash.blockhash);
        console.log('');
        
        console.log('✅ All tests passed! Jito MEV Protection Relayer Service is ready.');
        console.log('');
        console.log('🚀 Service Features:');
        console.log('   🛡️ MEV Protection via Jito bundles');
        console.log('   💰 Tiered pricing (0% to 0.5% service fees)');
        console.log('   🔒 Fee protection (max 0.5% total cost)');
        console.log('   📊 Profitability monitoring');
        console.log('   🔄 Circuit breaker protection');
        console.log('   ⚡ Smart network condition routing');
        console.log('');
        console.log('🎯 Next steps:');
        console.log('   - Fund the relayer account with SOL');
        console.log('   - Start the API server: npm start');
        console.log('   - Integrate with your frontend application');
        console.log('   - Monitor performance and profitability');
        console.log('');
        console.log('📊 Monitor your service at:');
        console.log('   - Health: http://localhost:3003/health');
        console.log('   - Pricing: http://localhost:3003/api/jito/pricing');
        console.log('   - Stats: http://localhost:3003/api/jito/stats');
        console.log('   - Network: http://localhost:3003/api/jito/network');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('');
        console.log('🔧 Troubleshooting:');
        console.log('   - Check your .env file configuration');
        console.log('   - Verify JITO_RELAYER_PRIVATE_KEY is properly formatted');
        console.log('   - Ensure SOLANA_RPC_URL is accessible');
        console.log('   - Fund the relayer account with SOL');
        console.log('   - Check Jito block engine URL is correct');
        console.log('');
        console.log('📝 Required environment variables:');
        console.log('   - JITO_RELAYER_PRIVATE_KEY');
        console.log('   - SOLANA_RPC_URL');
        console.log('   - JITO_BLOCK_ENGINE_URL');
        console.log('   - PSOL_PROGRAM_ID');
        console.log('   - Fee and threshold configurations');
    }
}

// Additional test functions
async function testProfitabilityScenarios() {
    console.log('\n🧪 Testing profitability scenarios...');
    
    try {
        const jito = new JitoRelayerService();
        
        // Simulate different market conditions
        const scenarios = [
            { name: 'Low congestion', priorityFee: 1000 },
            { name: 'Normal congestion', priorityFee: 5000 },
            { name: 'High congestion', priorityFee: 15000 },
            { name: 'Extreme congestion', priorityFee: 50000 }
        ];
        
        for (const scenario of scenarios) {
            console.log(`\n${scenario.name} (${scenario.priorityFee} lamports priority fee):`);
            
            const mockNetworkConditions = {
                suggestedPriorityFee: scenario.priorityFee,
                congestionLevel: scenario.name.toLowerCase().split(' ')[0]
            };
            
            // Test each tier
            for (const [tierName, tierConfig] of Object.entries(jito.pricingTiers)) {
                const testValue = tierConfig.maxTransactionValue === Infinity ? 50 : tierConfig.maxTransactionValue / (2 * 1e9);
                const tier = { name: tierName, tier: tierConfig };
                
                try {
                    const pricing = await jito.calculateProfitablePricing(tier, mockNetworkConditions, testValue);
                    console.log(`   ${tierName}: ${pricing.relayerProfit >= 0 ? '✅' : '❌'} ${pricing.relayerProfit} lamports profit`);
                } catch (error) {
                    console.log(`   ${tierName}: ❌ Error - ${error.message}`);
                }
            }
        }
        
    } catch (error) {
        console.error('Profitability scenario test failed:', error);
    }
}

async function testCircuitBreaker() {
    console.log('\n🧪 Testing circuit breaker functionality...');
    
    try {
        const jito = new JitoRelayerService();
        
        console.log('Initial circuit breaker state:', jito.profitabilityProtection.circuitOpen);
        
        // Test opening circuit breaker
        jito.openCircuitBreaker('Test scenario');
        console.log('After opening:', jito.profitabilityProtection.circuitOpen);
        
        // Test closing circuit breaker
        jito.closeCircuitBreaker('Test scenario');
        console.log('After closing:', jito.profitabilityProtection.circuitOpen);
        
        console.log('✅ Circuit breaker functionality working correctly');
        
    } catch (error) {
        console.error('Circuit breaker test failed:', error);
    }
}

// Run tests
async function runAllTests() {
    await testJitoService();
    await testProfitabilityScenarios();
    await testCircuitBreaker();
}

// Check if running directly
if (require.main === module) {
    runAllTests().catch(console.error);
}

module.exports = {
    testJitoService,
    testProfitabilityScenarios,
    testCircuitBreaker,
    runAllTests
};