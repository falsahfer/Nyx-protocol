const { Connection, PublicKey, Keypair, Transaction } = require('@solana/web3.js');
const { Helius } = require('helius-sdk');
const bs58 = require('bs58');
require('dotenv').config();

class HeliusRelayerService {
    constructor() {
        // Initialize Helius SDK
        this.helius = new Helius(process.env.HELIUS_API_KEY);
        
        // Initialize Solana connection with Helius RPC
        this.connection = new Connection(process.env.HELIUS_RPC_URL, {
            commitment: process.env.SOLANA_COMMITMENT || 'confirmed'
        });
        
        // Initialize relayer keypair
        this.relayerKeypair = Keypair.fromSecretKey(
            bs58.decode(process.env.RELAYER_PRIVATE_KEY)
        );
        
        // Protocol configuration
        this.programId = new PublicKey(process.env.PSOL_PROGRAM_ID);
        this.feeRateBp = parseInt(process.env.RELAYER_FEE_RATE_BP);
        this.minAmount = parseInt(process.env.MIN_TRANSACTION_AMOUNT);
        this.maxAmount = parseInt(process.env.MAX_TRANSACTION_AMOUNT);
        
        console.log('🚀 Helius Relayer Service Initialized');
        console.log('📡 RPC URL:', process.env.HELIUS_RPC_URL);
        console.log('🔑 Relayer Public Key:', this.relayerKeypair.publicKey.toString());
        console.log('💰 Fee Rate:', this.feeRateBp, 'basis points');
    }
    
    /**
     * Check relayer account balance and status
     */
    async checkRelayerStatus() {
        try {
            const balance = await this.connection.getBalance(this.relayerKeypair.publicKey);
            const balanceSOL = balance / 1e9;
            
            console.log('💰 Relayer Balance:', balanceSOL, 'SOL');
            
            if (balanceSOL < 0.1) {
                console.warn('⚠️  Low relayer balance! Fund the account for transaction fees');
            }
            
            return {
                publicKey: this.relayerKeypair.publicKey.toString(),
                balance: balanceSOL,
                isReady: balanceSOL >= 0.01
            };
        } catch (error) {
            console.error('❌ Error checking relayer status:', error);
            throw error;
        }
    }
    
    /**
     * Relay a transaction for privacy
     */
    async relayTransaction(userTransaction, userSignature) {
        try {
            console.log('🔄 Processing relay transaction...');
            
            // Validate transaction
            await this.validateTransaction(userTransaction);
            
            // Add relayer signature
            const transaction = Transaction.from(userTransaction);
            transaction.partialSign(this.relayerKeypair);
            
            // Submit via Helius for enhanced delivery
            const signature = await this.helius.rpc.sendTransaction(transaction, {
                skipPreflight: false,
                preflightCommitment: 'confirmed',
                maxRetries: 3
            });
            
            console.log('✅ Transaction relayed successfully:', signature);
            
            // Monitor transaction status
            await this.monitorTransaction(signature);
            
            return {
                signature,
                relayer: this.relayerKeypair.publicKey.toString(),
                status: 'submitted'
            };
            
        } catch (error) {
            console.error('❌ Error relaying transaction:', error);
            throw error;
        }
    }
    
    /**
     * Validate transaction before relaying
     */
    async validateTransaction(transaction) {
        // Validate transaction structure
        if (!transaction || !Buffer.isBuffer(transaction)) {
            throw new Error('Invalid transaction format');
        }
        
        // Parse transaction
        const tx = Transaction.from(transaction);
        
        // Validate program ID
        const hasValidProgram = tx.instructions.some(ix => 
            ix.programId.equals(this.programId)
        );
        
        if (!hasValidProgram) {
            throw new Error('Transaction does not interact with pSOL protocol');
        }
        
        // Additional validation logic here
        console.log('✅ Transaction validation passed');
    }
    
    /**
     * Monitor transaction confirmation
     */
    async monitorTransaction(signature) {
        try {
            console.log('👀 Monitoring transaction:', signature);
            
            const confirmation = await this.connection.confirmTransaction(signature, 'confirmed');
            
            if (confirmation.value.err) {
                console.error('❌ Transaction failed:', confirmation.value.err);
                throw new Error(`Transaction failed: ${confirmation.value.err}`);
            }
            
            console.log('✅ Transaction confirmed successfully');
            return confirmation;
            
        } catch (error) {
            console.error('❌ Error monitoring transaction:', error);
            throw error;
        }
    }
    
    /**
     * Get relayer statistics
     */
    async getRelayerStats() {
        try {
            const status = await this.checkRelayerStatus();
            
            // Get recent transaction history
            const signatures = await this.connection.getSignaturesForAddress(
                this.relayerKeypair.publicKey,
                { limit: 100 }
            );
            
            const recentTransactions = signatures.length;
            const successfulTxs = signatures.filter(sig => !sig.err).length;
            const successRate = recentTransactions > 0 ? (successfulTxs / recentTransactions) * 100 : 0;
            
            return {
                ...status,
                recentTransactions,
                successfulTransactions: successfulTxs,
                successRate: successRate.toFixed(2) + '%',
                feeRate: this.feeRateBp + ' basis points'
            };
            
        } catch (error) {
            console.error('❌ Error getting relayer stats:', error);
            throw error;
        }
    }
}

module.exports = HeliusRelayerService;