const { 
    Connection, 
    PublicKey, 
    Keypair, 
    Transaction,
    SystemProgram,
    LAMPORTS_PER_SOL,
    ComputeBudgetProgram
} = require('@solana/web3.js');
const { searcherClient } = require('jito-ts/dist/sdk/block-engine/searcher');
const bs58 = require('bs58');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

/**
 * Complete Jito MEV Protection Relayer Service
 * Provides MEV protection with fee protection and profitability management
 */
class JitoRelayerService {
    constructor() {
        // Initialize Solana connection
        this.connection = new Connection(process.env.SOLANA_RPC_URL, {
            commitment: process.env.SOLANA_COMMITMENT || 'confirmed'
        });
        
        // Initialize Jito searcher client
        this.jitoClient = searcherClient(process.env.JITO_BLOCK_ENGINE_URL);
        
        // Initialize relayer keypair
        this.relayerKeypair = Keypair.fromSecretKey(
            bs58.decode(process.env.JITO_RELAYER_PRIVATE_KEY)
        );
        
        // Protocol configuration
        this.programId = new PublicKey(process.env.PSOL_PROGRAM_ID);
        
        // Fee protection configuration
        this.feeProtection = {
            maxPriorityFee: parseInt(process.env.MAX_PRIORITY_FEE) || 50000,
            standardFee: parseInt(process.env.STANDARD_USER_FEE) || 5000,
            relayerAbsorbsExtra: process.env.RELAYER_ABSORBS_EXTRA === 'true',
            dynamicPricing: process.env.DYNAMIC_PRICING === 'true',
        };
        
        // Tiered pricing configuration
        this.pricingTiers = {
            basic: {
                maxTransactionValue: parseInt(process.env.BASIC_MAX_VALUE) || 100000000,
                serviceFeeBasicPoints: parseInt(process.env.BASIC_SERVICE_FEE_BP) || 0,
                mevProtection: false,
                description: 'Basic execution for small transactions'
            },
            standard: {
                maxTransactionValue: parseInt(process.env.STANDARD_MAX_VALUE) || 1000000000,
                serviceFeeBasicPoints: parseInt(process.env.STANDARD_SERVICE_FEE_BP) || 30,
                mevProtection: true,
                maxPriorityFeeAbsorbed: 15000,
                description: 'MEV protection for medium transactions'
            },
            premium: {
                maxTransactionValue: parseInt(process.env.PREMIUM_MAX_VALUE) || 10000000000,
                serviceFeeBasicPoints: parseInt(process.env.PREMIUM_SERVICE_FEE_BP) || 45,
                mevProtection: true,
                maxPriorityFeeAbsorbed: 35000,
                description: 'Priority MEV protection for large transactions'
            },
            enterprise: {
                maxTransactionValue: Infinity,
                serviceFeeBasicPoints: parseInt(process.env.ENTERPRISE_SERVICE_FEE_BP) || 50,
                mevProtection: true,
                maxPriorityFeeAbsorbed: 75000,
                description: 'Enterprise-grade execution with maximum protection'
            }
        };
        
        // Profitability protection
        this.profitabilityProtection = {
            maxDailyLoss: parseInt(process.env.MAX_DAILY_LOSS) || 100000,
            maxLossPerTransaction: parseInt(process.env.MAX_LOSS_PER_TRANSACTION) || 10000,
            circuitBreakerEnabled: process.env.CIRCUIT_BREAKER_ENABLED === 'true',
            currentDailyLoss: 0,
            lastReset: Date.now(),
            circuitOpen: false
        };
        
        // Statistics tracking
        this.stats = {
            totalTransactions: 0,
            successfulTransactions: 0,
            failedTransactions: 0,
            totalFeesCollected: 0,
            totalPriorityFeesAbsorbed: 0,
            profitMargin: 0,
            tierStats: new Map()
        };
        
        // Initialize tier stats
        for (const tierName of Object.keys(this.pricingTiers)) {
            this.stats.tierStats.set(tierName, {
                transactions: 0,
                revenue: 0,
                costs: 0,
                profit: 0
            });
        }
        
        console.log('🚀 Jito MEV Protection Relayer Initialized');
        console.log('🔑 Relayer Public Key:', this.relayerKeypair.publicKey.toString());
        console.log('🛡️ MEV Protection: Enabled with fee protection');
        console.log('💰 Tiered Pricing: 4 tiers (Basic to Enterprise)');
        console.log('🔒 Circuit Breaker: Enabled for profitability protection');
    }
    
    /**
     * Check relayer status including balances and health
     */
    async checkRelayerStatus() {
        try {
            const relayerPubkey = this.relayerKeypair.publicKey;
            
            // Check SOL balance
            const solBalance = await this.connection.getBalance(relayerPubkey);
            const solBalanceFormatted = solBalance / LAMPORTS_PER_SOL;
            
            // Check network conditions
            const networkConditions = await this.getNetworkConditions();
            
            // Check profitability status
            const profitabilityStatus = this.getProfitabilityStatus();
            
            const isHealthy = solBalanceFormatted >= 0.05 && !this.profitabilityProtection.circuitOpen;
            
            return {
                publicKey: relayerPubkey.toString(),
                solBalance: solBalanceFormatted,
                isHealthy,
                mevProtection: true,
                networkConditions,
                profitabilityStatus,
                circuitBreakerStatus: {
                    open: this.profitabilityProtection.circuitOpen,
                    dailyLoss: this.profitabilityProtection.currentDailyLoss,
                    maxDailyLoss: this.profitabilityProtection.maxDailyLoss
                },
                supportedTiers: Object.keys(this.pricingTiers)
            };
        } catch (error) {
            console.error('❌ Error checking relayer status:', error);
            throw error;
        }
    }
    
    /**
     * Process MEV-protected transaction with full fee and profitability protection
     */
    async processMevProtectedTransaction(userTransaction, options = {}) {
        const startTime = Date.now();
        
        try {
            console.log('🛡️ Processing MEV-protected transaction...');
            
            // Check circuit breaker
            if (this.profitabilityProtection.circuitOpen) {
                throw new Error('Circuit breaker open - using fallback execution');
            }
            
            // Reset daily counters if needed
            this.resetDailyCountersIfNeeded();
            
            // Validate transaction
            await this.validateTransaction(userTransaction);
            
            // Determine pricing tier
            const transactionValue = await this.estimateTransactionValue(userTransaction);
            const tier = this.determinePricingTier(transactionValue);
            
            console.log(`💰 Selected tier: ${tier.name} for ${transactionValue} SOL transaction`);
            
            // Calculate fees and profitability
            const networkConditions = await this.getNetworkConditions();
            const pricing = await this.calculateProfitablePricing(tier, networkConditions, transactionValue);
            
            console.log('💰 Pricing breakdown:');
            console.log(`   User pays: ${pricing.totalUserFee} lamports`);
            console.log(`   Service fee: ${pricing.serviceFee} lamports`);
            console.log(`   Priority fee absorbed: ${pricing.priorityFeeAbsorbed} lamports`);
            console.log(`   Relayer profit: ${pricing.relayerProfit} lamports`);
            
            // Check profitability
            if (pricing.relayerProfit < -this.profitabilityProtection.maxLossPerTransaction) {
                return await this.handleUnprofitableTransaction(tier, pricing, userTransaction);
            }
            
            // Prepare and submit transaction
            const protectedTx = await this.prepareProtectedTransaction(userTransaction, pricing, tier);
            const bundleResult = await this.submitJitoBundle(protectedTx, pricing);
            
            console.log('✅ MEV-protected transaction submitted:', bundleResult.signature);
            
            // Update statistics
            this.updateStats(tier.name, pricing, true, Date.now() - startTime);
            
            // Monitor transaction
            this.monitorTransaction(bundleResult.signature).catch(console.error);
            
            return {
                signature: bundleResult.signature,
                bundleId: bundleResult.bundleId,
                relayer: this.relayerKeypair.publicKey.toString(),
                tier: tier.name,
                mevProtection: tier.tier.mevProtection,
                feeBreakdown: {
                    userPaid: pricing.totalUserFee,
                    serviceFee: pricing.serviceFee,
                    priorityFeeAbsorbed: pricing.priorityFeeAbsorbed,
                    relayerProfit: pricing.relayerProfit,
                    savings: Math.max(0, networkConditions.suggestedPriorityFee - pricing.priorityFeeAbsorbed)
                },
                processingTime: Date.now() - startTime,
                networkCongestion: networkConditions.congestionLevel
            };
            
        } catch (error) {
            console.error('❌ Error processing MEV-protected transaction:', error);
            
            // Update failure stats
            this.updateStats('unknown', { relayerProfit: 0 }, false, Date.now() - startTime);
            
            throw error;
        }
    }
    
    /**
     * Determine appropriate pricing tier based on transaction value
     */
    determinePricingTier(transactionValue) {
        const transactionValueLamports = transactionValue * LAMPORTS_PER_SOL;
        
        for (const [tierName, tier] of Object.entries(this.pricingTiers)) {
            if (transactionValueLamports <= tier.maxTransactionValue) {
                return { name: tierName, tier };
            }
        }
        
        // Default to enterprise tier
        return { name: 'enterprise', tier: this.pricingTiers.enterprise };
    }
    
    /**
     * Calculate profitable pricing structure
     */
    async calculateProfitablePricing(tier, networkConditions, transactionValue) {
        const transactionValueLamports = transactionValue * LAMPORTS_PER_SOL;
        
        // Calculate service fee
        const serviceFee = Math.floor((transactionValueLamports * tier.tier.serviceFeeBasicPoints) / 10000);
        
        // Calculate total user fee (standard + service)
        const totalUserFee = this.feeProtection.standardFee + serviceFee;
        
        // Determine priority fee to absorb
        const suggestedPriorityFee = networkConditions.suggestedPriorityFee;
        const maxAbsorption = tier.tier.maxPriorityFeeAbsorbed || suggestedPriorityFee;
        const priorityFeeAbsorbed = Math.min(suggestedPriorityFee, maxAbsorption);
        
        // Calculate relayer profit/loss
        const relayerProfit = serviceFee - priorityFeeAbsorbed;
        
        return {
            serviceFee,
            totalUserFee,
            priorityFeeAbsorbed,
            relayerProfit,
            breakEven: relayerProfit >= 0,
            tier: tier.name
        };
    }
    
    /**
     * Handle unprofitable transactions
     */
    async handleUnprofitableTransaction(tier, pricing, userTransaction) {
        const loss = Math.abs(pricing.relayerProfit);
        
        console.log(`⚠️ Transaction would result in ${loss} lamports loss`);
        
        // Check if we can absorb the loss within daily budget
        if (this.profitabilityProtection.currentDailyLoss + loss <= this.profitabilityProtection.maxDailyLoss) {
            console.log('💸 Absorbing loss within daily budget');
            this.profitabilityProtection.currentDailyLoss += loss;
            
            // Continue with transaction but mark as subsidized
            return await this.processSubsidizedTransaction(userTransaction, tier, pricing);
        }
        
        // Loss too large - trigger circuit breaker or fallback
        if (loss > this.profitabilityProtection.maxLossPerTransaction * 2) {
            this.openCircuitBreaker('Large loss detected');
        }
        
        // Fallback to standard execution
        console.log('🔄 Falling back to standard execution');
        throw new Error('Transaction unprofitable - use standard relayer');
    }
    
    /**
     * Process subsidized transaction (absorb loss for user experience)
     */
    async processSubsidizedTransaction(userTransaction, tier, pricing) {
        console.log('🎁 Processing subsidized transaction');
        
        // Continue with normal MEV protection but absorb the loss
        const protectedTx = await this.prepareProtectedTransaction(userTransaction, pricing, tier);
        const bundleResult = await this.submitJitoBundle(protectedTx, pricing);
        
        return {
            signature: bundleResult.signature,
            subsidized: true,
            subsidyAmount: Math.abs(pricing.relayerProfit),
            message: 'Transaction subsidized for user experience'
        };
    }
    
    /**
     * Prepare transaction with MEV protection and fee structure
     */
    async prepareProtectedTransaction(userTransaction, pricing, tier) {
        const tx = Transaction.from(userTransaction);
        
        // Set fee payer to relayer
        tx.feePayer = this.relayerKeypair.publicKey;
        
        // Get recent blockhash
        const { blockhash } = await this.connection.getLatestBlockhash();
        tx.recentBlockhash = blockhash;
        
        // Add priority fee instruction if needed
        if (pricing.priorityFeeAbsorbed > 0) {
            const priorityFeeIx = ComputeBudgetProgram.setComputeUnitPrice({
                microLamports: pricing.priorityFeeAbsorbed
            });
            tx.instructions.unshift(priorityFeeIx);
        }
        
        // Add service fee collection if applicable
        if (pricing.serviceFee > 0) {
            const feeCollectionIx = SystemProgram.transfer({
                fromPubkey: this.getUserPublicKey(tx), // Extract from transaction
                toPubkey: new PublicKey(process.env.FEE_COLLECTION_WALLET),
                lamports: pricing.serviceFee
            });
            tx.instructions.unshift(feeCollectionIx);
        }
        
        return tx;
    }
    
    /**
     * Submit transaction bundle to Jito
     */
    async submitJitoBundle(transaction, pricing) {
        try {
            // Sign transaction with relayer
            transaction.partialSign(this.relayerKeypair);
            
            // Create Jito bundle
            const bundleId = uuidv4();
            const bundle = {
                transactions: [transaction],
                uuid: bundleId
            };
            
            console.log(`📦 Submitting Jito bundle: ${bundleId}`);
            
            // Submit to Jito block engine
            const result = await this.jitoClient.sendBundle(bundle);
            
            return {
                signature: transaction.signature || result.signature,
                bundleId,
                slot: result.slot
            };
            
        } catch (error) {
            console.error('Error submitting Jito bundle:', error);
            throw error;
        }
    }
    
    /**
     * Get current network conditions
     */
    async getNetworkConditions() {
        try {
            // Get recent priority fees
            const recentFees = await this.connection.getRecentPrioritizationFees();
            
            if (!recentFees || recentFees.length === 0) {
                return {
                    suggestedPriorityFee: 0,
                    congestionLevel: 'low',
                    avgPriorityFee: 0
                };
            }
            
            // Calculate average and percentiles
            const fees = recentFees.map(f => f.prioritizationFee).sort((a, b) => a - b);
            const avgFee = fees.reduce((sum, fee) => sum + fee, 0) / fees.length;
            const p50Fee = fees[Math.floor(fees.length * 0.5)];
            const p75Fee = fees[Math.floor(fees.length * 0.75)];
            
            // Determine congestion level
            let congestionLevel;
            if (avgFee <= 1000) congestionLevel = 'low';
            else if (avgFee <= 5000) congestionLevel = 'moderate';
            else if (avgFee <= 15000) congestionLevel = 'high';
            else congestionLevel = 'extreme';
            
            return {
                suggestedPriorityFee: p75Fee, // Use 75th percentile for good inclusion
                congestionLevel,
                avgPriorityFee: avgFee,
                p50Fee,
                p75Fee
            };
            
        } catch (error) {
            console.error('Error getting network conditions:', error);
            return {
                suggestedPriorityFee: 5000, // Default fallback
                congestionLevel: 'unknown',
                avgPriorityFee: 5000
            };
        }
    }
    
    /**
     * Update service statistics
     */
    updateStats(tierName, pricing, success, processingTime) {
        this.stats.totalTransactions++;
        
        if (success) {
            this.stats.successfulTransactions++;
            this.stats.totalFeesCollected += pricing.serviceFee || 0;
        } else {
            this.stats.failedTransactions++;
        }
        
        this.stats.totalPriorityFeesAbsorbed += pricing.priorityFeeAbsorbed || 0;
        this.stats.profitMargin = this.stats.totalFeesCollected - this.stats.totalPriorityFeesAbsorbed;
        
        // Update tier-specific stats
        if (this.stats.tierStats.has(tierName)) {
            const tierStats = this.stats.tierStats.get(tierName);
            tierStats.transactions++;
            if (success) {
                tierStats.revenue += pricing.serviceFee || 0;
                tierStats.costs += pricing.priorityFeeAbsorbed || 0;
                tierStats.profit = tierStats.revenue - tierStats.costs;
            }
        }
        
        // Log profitability every 50 transactions
        if (this.stats.totalTransactions % 50 === 0) {
            this.logProfitabilityReport();
        }
    }
    
    /**
     * Log comprehensive profitability report
     */
    logProfitabilityReport() {
        const totalRevenue = this.stats.totalFeesCollected;
        const totalCosts = this.stats.totalPriorityFeesAbsorbed;
        const netProfit = totalRevenue - totalCosts;
        const profitPerTransaction = netProfit / this.stats.totalTransactions;
        
        console.log('\n📊 Jito Relayer Profitability Report:');
        console.log(`   Total transactions: ${this.stats.totalTransactions}`);
        console.log(`   Success rate: ${((this.stats.successfulTransactions / this.stats.totalTransactions) * 100).toFixed(1)}%`);
        console.log(`   Total revenue: ${totalRevenue} lamports`);
        console.log(`   Total costs: ${totalCosts} lamports`);
        console.log(`   Net profit: ${netProfit} lamports`);
        console.log(`   Profit per transaction: ${profitPerTransaction.toFixed(0)} lamports`);
        console.log(`   Daily loss: ${this.profitabilityProtection.currentDailyLoss} lamports`);
        
        // Tier breakdown
        console.log('\n📈 Tier Performance:');
        for (const [tierName, stats] of this.stats.tierStats) {
            if (stats.transactions > 0) {
                console.log(`   ${tierName}: ${stats.transactions} tx, ${stats.profit} lamports profit`);
            }
        }
        
        if (netProfit > 0) {
            console.log('✅ Relayer is profitable!');
        } else {
            console.log('⚠️ Relayer needs optimization');
        }
    }
    
    /**
     * Get current profitability status
     */
    getProfitabilityStatus() {
        const totalRevenue = this.stats.totalFeesCollected;
        const totalCosts = this.stats.totalPriorityFeesAbsorbed;
        const netProfit = totalRevenue - totalCosts;
        
        return {
            totalTransactions: this.stats.totalTransactions,
            totalRevenue,
            totalCosts,
            netProfit,
            profitPerTransaction: this.stats.totalTransactions > 0 ? netProfit / this.stats.totalTransactions : 0,
            isProfitable: netProfit > 0,
            dailyLoss: this.profitabilityProtection.currentDailyLoss,
            circuitBreakerOpen: this.profitabilityProtection.circuitOpen
        };
    }
    
    /**
     * Circuit breaker management
     */
    openCircuitBreaker(reason) {
        this.profitabilityProtection.circuitOpen = true;
        console.log(`🔴 CIRCUIT BREAKER OPENED: ${reason}`);
        console.log('   Switching to fallback execution mode');
        
        // Auto-close after 1 hour
        setTimeout(() => {
            this.closeCircuitBreaker('Auto-reset after 1 hour');
        }, 60 * 60 * 1000);
    }
    
    closeCircuitBreaker(reason) {
        this.profitabilityProtection.circuitOpen = false;
        console.log(`🟢 CIRCUIT BREAKER CLOSED: ${reason}`);
    }
    
    /**
     * Reset daily counters at midnight
     */
    resetDailyCountersIfNeeded() {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        if (now - this.profitabilityProtection.lastReset >= oneDayMs) {
            console.log('🔄 Resetting daily profitability counters');
            this.profitabilityProtection.currentDailyLoss = 0;
            this.profitabilityProtection.lastReset = now;
            
            if (this.profitabilityProtection.circuitOpen) {
                this.closeCircuitBreaker('Daily reset');
            }
        }
    }
    
    /**
     * Validate transaction before processing
     */
    async validateTransaction(transaction) {
        if (!transaction || !Buffer.isBuffer(transaction)) {
            throw new Error('Invalid transaction format');
        }
        
        const tx = Transaction.from(transaction);
        
        // Validate program interaction
        const hasValidProgram = tx.instructions.some(ix => 
            ix.programId.equals(this.programId)
        );
        
        if (!hasValidProgram) {
            throw new Error('Transaction does not interact with pSOL protocol');
        }
        
        console.log('✅ Transaction validation passed');
    }
    
    /**
     * Monitor transaction confirmation
     */
    async monitorTransaction(signature) {
        try {
            console.log('👀 Monitoring MEV-protected transaction:', signature);
            
            const confirmation = await this.connection.confirmTransaction(signature, 'confirmed');
            
            if (confirmation.value.err) {
                console.error('❌ MEV-protected transaction failed:', confirmation.value.err);
                throw new Error(`Transaction failed: ${confirmation.value.err}`);
            }
            
            console.log('✅ MEV-protected transaction confirmed successfully');
            return confirmation;
            
        } catch (error) {
            console.error('❌ Error monitoring MEV-protected transaction:', error);
            throw error;
        }
    }
    
    // Helper methods
    async estimateTransactionValue(transaction) {
        // Analyze transaction to estimate value
        // This is a simplified implementation
        const tx = Transaction.from(transaction);
        
        // Look for transfer instructions to estimate value
        for (const instruction of tx.instructions) {
            if (instruction.programId.equals(SystemProgram.programId)) {
                // This might be a SOL transfer - decode to get amount
                // Simplified: assume 0.5 SOL average
                return 0.5;
            }
        }
        
        return 0.1; // Default small transaction
    }
    
    getUserPublicKey(transaction) {
        // Extract user public key from transaction
        // This is a simplified implementation
        return transaction.signatures[0]?.publicKey || this.relayerKeypair.publicKey;
    }
}

module.exports = JitoRelayerService;