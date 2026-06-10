const { Connection, PublicKey, Keypair, Transaction } = require('@solana/web3.js');
const { Helius } = require('helius-sdk');
const bs58 = require('bs58');
require('dotenv').config();

/**
 * Enhanced Relayer Pool Manager
 * Manages multiple relayer keypairs for load distribution and redundancy
 */
class RelayerPoolManager {
    constructor() {
        // Initialize Helius SDK
        this.helius = new Helius(process.env.HELIUS_API_KEY);
        
        // Initialize Solana connection
        this.connection = new Connection(process.env.HELIUS_RPC_URL, {
            commitment: process.env.SOLANA_COMMITMENT || 'confirmed'
        });
        
        // Initialize relayer pool
        this.relayers = this.initializeRelayerPool();
        this.currentRelayerIndex = 0;
        
        // Protocol configuration
        this.programId = new PublicKey(process.env.PSOL_PROGRAM_ID);
        this.feeRateBp = parseInt(process.env.RELAYER_FEE_RATE_BP);
        this.minAmount = parseInt(process.env.MIN_TRANSACTION_AMOUNT);
        this.maxAmount = parseInt(process.env.MAX_TRANSACTION_AMOUNT);
        
        // Performance tracking
        this.stats = {
            totalTransactions: 0,
            successfulTransactions: 0,
            failedTransactions: 0,
            relayerStats: new Map()
        };
        
        console.log('🚀 Relayer Pool Manager Initialized');
        console.log(`📊 Pool Size: ${this.relayers.length} relayers`);
        console.log('🔑 Relayer Public Keys:');
        this.relayers.forEach((relayer, index) => {
            console.log(`   ${index + 1}. ${relayer.publicKey.toString()}`);
        });
    }
    
    /**
     * Initialize relayer pool from environment variables
     */
    initializeRelayerPool() {
        const relayers = [];
        
        // Primary relayer (existing)
        if (process.env.RELAYER_PRIVATE_KEY) {
            const primaryKeypair = Keypair.fromSecretKey(
                bs58.decode(process.env.RELAYER_PRIVATE_KEY)
            );
            relayers.push({
                id: 'primary',
                keypair: primaryKeypair,
                publicKey: primaryKeypair.publicKey,
                isHealthy: true,
                transactionCount: 0,
                successCount: 0,
                lastUsed: 0
            });
        }
        
        // Additional relayers
        let index = 1;
        while (process.env[`RELAYER_PRIVATE_KEY_${index}`]) {
            const keypair = Keypair.fromSecretKey(
                bs58.decode(process.env[`RELAYER_PRIVATE_KEY_${index}`])
            );
            relayers.push({
                id: `relayer_${index}`,
                keypair,
                publicKey: keypair.publicKey,
                isHealthy: true,
                transactionCount: 0,
                successCount: 0,
                lastUsed: 0
            });
            index++;
        }
        
        if (relayers.length === 0) {
            throw new Error('No relayer private keys found in environment variables');
        }
        
        return relayers;
    }
    
    /**
     * Get the best available relayer using round-robin with health checks
     */
    async getBestRelayer() {
        // Filter healthy relayers
        const healthyRelayers = this.relayers.filter(r => r.isHealthy);
        
        if (healthyRelayers.length === 0) {
            // If no healthy relayers, check all and try to recover
            await this.checkAllRelayerHealth();
            const recoveredRelayers = this.relayers.filter(r => r.isHealthy);
            
            if (recoveredRelayers.length === 0) {
                throw new Error('No healthy relayers available');
            }
            
            return recoveredRelayers[0];
        }
        
        // Use round-robin among healthy relayers
        const relayer = healthyRelayers[this.currentRelayerIndex % healthyRelayers.length];
        this.currentRelayerIndex++;
        
        return relayer;
    }
    
    /**
     * Check health of all relayers
     */
    async checkAllRelayerHealth() {
        console.log('🔍 Checking health of all relayers...');
        
        const healthChecks = this.relayers.map(async (relayer) => {
            try {\n                const balance = await this.connection.getBalance(relayer.publicKey);\n                const balanceSOL = balance / 1e9;\n                \n                relayer.isHealthy = balanceSOL >= 0.01; // Minimum 0.01 SOL\n                relayer.balance = balanceSOL;\n                \n                if (!relayer.isHealthy) {\n                    console.warn(`⚠️  Relayer ${relayer.id} unhealthy: ${balanceSOL} SOL`);\n                } else {\n                    console.log(`✅ Relayer ${relayer.id} healthy: ${balanceSOL} SOL`);\n                }\n                \n            } catch (error) {\n                console.error(`❌ Health check failed for ${relayer.id}:`, error.message);\n                relayer.isHealthy = false;\n                relayer.balance = 0;\n            }\n        });\n        \n        await Promise.all(healthChecks);\n    }\n    \n    /**\n     * Relay transaction using the best available relayer\n     */\n    async relayTransaction(userTransaction, userSignature, options = {}) {\n        const startTime = Date.now();\n        let selectedRelayer;\n        \n        try {\n            console.log('🔄 Processing relay transaction with pool...');\n            \n            // Get best relayer\n            selectedRelayer = await this.getBestRelayer();\n            console.log(`🎯 Selected relayer: ${selectedRelayer.id}`);\n            \n            // Validate transaction\n            await this.validateTransaction(userTransaction);\n            \n            // Add relayer signature\n            const transaction = Transaction.from(userTransaction);\n            transaction.partialSign(selectedRelayer.keypair);\n            \n            // Submit via Helius\n            const signature = await this.helius.rpc.sendTransaction(transaction, {\n                skipPreflight: false,\n                preflightCommitment: 'confirmed',\n                maxRetries: 3\n            });\n            \n            console.log(`✅ Transaction relayed successfully: ${signature}`);\n            \n            // Update stats\n            this.updateRelayerStats(selectedRelayer, true, Date.now() - startTime);\n            \n            // Monitor transaction\n            this.monitorTransaction(signature).catch(console.error);\n            \n            return {\n                signature,\n                relayer: selectedRelayer.id,\n                relayerPublicKey: selectedRelayer.publicKey.toString(),\n                status: 'submitted',\n                processingTime: Date.now() - startTime\n            };\n            \n        } catch (error) {\n            console.error('❌ Error relaying transaction:', error);\n            \n            if (selectedRelayer) {\n                this.updateRelayerStats(selectedRelayer, false, Date.now() - startTime);\n                \n                // Mark relayer as unhealthy if it's a balance/network issue\n                if (error.message.includes('insufficient') || error.message.includes('balance')) {\n                    selectedRelayer.isHealthy = false;\n                    console.warn(`⚠️  Marking relayer ${selectedRelayer.id} as unhealthy`);\n                }\n            }\n            \n            throw error;\n        }\n    }\n    \n    /**\n     * Update relayer performance statistics\n     */\n    updateRelayerStats(relayer, success, processingTime) {\n        relayer.transactionCount++;\n        relayer.lastUsed = Date.now();\n        \n        if (success) {\n            relayer.successCount++;\n            this.stats.successfulTransactions++;\n        } else {\n            this.stats.failedTransactions++;\n        }\n        \n        this.stats.totalTransactions++;\n        \n        // Store detailed stats\n        if (!this.stats.relayerStats.has(relayer.id)) {\n            this.stats.relayerStats.set(relayer.id, {\n                transactions: 0,\n                successes: 0,\n                failures: 0,\n                avgProcessingTime: 0,\n                totalProcessingTime: 0\n            });\n        }\n        \n        const relayerStats = this.stats.relayerStats.get(relayer.id);\n        relayerStats.transactions++;\n        relayerStats.totalProcessingTime += processingTime;\n        relayerStats.avgProcessingTime = relayerStats.totalProcessingTime / relayerStats.transactions;\n        \n        if (success) {\n            relayerStats.successes++;\n        } else {\n            relayerStats.failures++;\n        }\n    }\n    \n    /**\n     * Validate transaction before relaying\n     */\n    async validateTransaction(transaction) {\n        if (!transaction || !Buffer.isBuffer(transaction)) {\n            throw new Error('Invalid transaction format');\n        }\n        \n        const tx = Transaction.from(transaction);\n        \n        const hasValidProgram = tx.instructions.some(ix => \n            ix.programId.equals(this.programId)\n        );\n        \n        if (!hasValidProgram) {\n            throw new Error('Transaction does not interact with pSOL protocol');\n        }\n        \n        console.log('✅ Transaction validation passed');\n    }\n    \n    /**\n     * Monitor transaction confirmation\n     */\n    async monitorTransaction(signature) {\n        try {\n            console.log('👀 Monitoring transaction:', signature);\n            \n            const confirmation = await this.connection.confirmTransaction(signature, 'confirmed');\n            \n            if (confirmation.value.err) {\n                console.error('❌ Transaction failed:', confirmation.value.err);\n                throw new Error(`Transaction failed: ${confirmation.value.err}`);\n            }\n            \n            console.log('✅ Transaction confirmed successfully');\n            return confirmation;\n            \n        } catch (error) {\n            console.error('❌ Error monitoring transaction:', error);\n            throw error;\n        }\n    }\n    \n    /**\n     * Get comprehensive pool statistics\n     */\n    async getPoolStats() {\n        await this.checkAllRelayerHealth();\n        \n        const healthyRelayers = this.relayers.filter(r => r.isHealthy).length;\n        const totalBalance = this.relayers.reduce((sum, r) => sum + (r.balance || 0), 0);\n        \n        const relayerDetails = this.relayers.map(relayer => {\n            const stats = this.stats.relayerStats.get(relayer.id) || {\n                transactions: 0,\n                successes: 0,\n                failures: 0,\n                avgProcessingTime: 0\n            };\n            \n            return {\n                id: relayer.id,\n                publicKey: relayer.publicKey.toString(),\n                isHealthy: relayer.isHealthy,\n                balance: relayer.balance || 0,\n                transactions: stats.transactions,\n                successRate: stats.transactions > 0 \n                    ? ((stats.successes / stats.transactions) * 100).toFixed(2) + '%'\n                    : '0%',\n                avgProcessingTime: Math.round(stats.avgProcessingTime) + 'ms',\n                lastUsed: relayer.lastUsed ? new Date(relayer.lastUsed).toISOString() : 'Never'\n            };\n        });\n        \n        return {\n            poolSize: this.relayers.length,\n            healthyRelayers,\n            totalBalance: totalBalance.toFixed(4) + ' SOL',\n            totalTransactions: this.stats.totalTransactions,\n            successRate: this.stats.totalTransactions > 0 \n                ? ((this.stats.successfulTransactions / this.stats.totalTransactions) * 100).toFixed(2) + '%'\n                : '0%',\n            relayers: relayerDetails\n        };\n    }\n    \n    /**\n     * Add a new relayer to the pool\n     */\n    addRelayer(privateKey, id) {\n        try {\n            const keypair = Keypair.fromSecretKey(bs58.decode(privateKey));\n            \n            const newRelayer = {\n                id: id || `relayer_${this.relayers.length}`,\n                keypair,\n                publicKey: keypair.publicKey,\n                isHealthy: true,\n                transactionCount: 0,\n                successCount: 0,\n                lastUsed: 0\n            };\n            \n            this.relayers.push(newRelayer);\n            console.log(`✅ Added new relayer: ${newRelayer.id} (${newRelayer.publicKey.toString()})`);\n            \n            return newRelayer;\n        } catch (error) {\n            console.error('❌ Failed to add relayer:', error);\n            throw error;\n        }\n    }\n    \n    /**\n     * Remove a relayer from the pool\n     */\n    removeRelayer(relayerId) {\n        const index = this.relayers.findIndex(r => r.id === relayerId);\n        \n        if (index === -1) {\n            throw new Error(`Relayer ${relayerId} not found`);\n        }\n        \n        const removed = this.relayers.splice(index, 1)[0];\n        console.log(`🗑️  Removed relayer: ${removed.id}`);\n        \n        return removed;\n    }\n}\n\nmodule.exports = RelayerPoolManager;