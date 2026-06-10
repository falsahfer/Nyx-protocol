const { 
    Connection, 
    PublicKey, 
    Keypair, 
    Transaction, 
    SystemProgram,
    LAMPORTS_PER_SOL 
} = require('@solana/web3.js');
const { 
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
    getAssociatedTokenAddress,
    createAssociatedTokenAccountInstruction,
    createTransferInstruction,
    getAccount
} = require('@solana/spl-token');
const bs58 = require('bs58');
const Decimal = require('decimal.js');
require('dotenv').config();

/**
 * Octane Gasless Transaction Relayer Service
 * Enables users to pay transaction fees with SPL tokens instead of SOL
 */
class OctaneRelayerService {
    constructor() {
        // Initialize Solana connection
        this.connection = new Connection(process.env.SOLANA_RPC_URL, {
            commitment: process.env.SOLANA_COMMITMENT || 'confirmed'
        });
        
        // Initialize relayer keypair
        this.relayerKeypair = Keypair.fromSecretKey(
            bs58.decode(process.env.OCTANE_RELAYER_PRIVATE_KEY)
        );
        
        // Protocol configuration
        this.programId = new PublicKey(process.env.PSOL_PROGRAM_ID);
        
        // Supported fee tokens
        this.supportedTokens = new Map([
            ['USDC', {
                mint: new PublicKey(process.env.USDC_MINT),
                decimals: parseInt(process.env.USDC_DECIMALS),
                minFee: parseInt(process.env.MIN_USDC_FEE),
                maxAmount: parseInt(process.env.MAX_USDC_AMOUNT)
            }],
            ['USDT', {
                mint: new PublicKey(process.env.USDT_MINT),
                decimals: parseInt(process.env.USDT_DECIMALS),
                minFee: parseInt(process.env.MIN_USDT_FEE),
                maxAmount: parseInt(process.env.MAX_USDT_AMOUNT)
            }]
        ]);
        
        // Fee configuration
        this.feeRateBp = parseInt(process.env.OCTANE_FEE_RATE_BP);
        this.maxRetries = parseInt(process.env.MAX_RETRIES) || 3;
        this.retryDelay = parseInt(process.env.RETRY_DELAY_MS) || 2000;
        
        // Statistics
        this.stats = {
            totalTransactions: 0,
            successfulTransactions: 0,
            failedTransactions: 0,
            totalFeesCollected: new Map(),
            tokenStats: new Map()
        };
        
        // Initialize token stats
        for (const [symbol] of this.supportedTokens) {
            this.stats.totalFeesCollected.set(symbol, 0);
            this.stats.tokenStats.set(symbol, {
                transactions: 0,
                successes: 0,
                failures: 0,
                totalFees: 0
            });
        }
        
        console.log('🚀 Octane Relayer Service Initialized');
        console.log('🔑 Relayer Public Key:', this.relayerKeypair.publicKey.toString());
        console.log('💰 Supported Fee Tokens:', Array.from(this.supportedTokens.keys()).join(', '));
        console.log('📊 Fee Rate:', this.feeRateBp, 'basis points');
    }
    
    /**
     * Check relayer status including SOL and token balances
     */
    async checkRelayerStatus() {
        try {
            const relayerPubkey = this.relayerKeypair.publicKey;
            
            // Check SOL balance
            const solBalance = await this.connection.getBalance(relayerPubkey);
            const solBalanceFormatted = solBalance / LAMPORTS_PER_SOL;
            
            // Check token balances
            const tokenBalances = new Map();
            
            for (const [symbol, config] of this.supportedTokens) {
                try {
                    const ata = await getAssociatedTokenAddress(
                        config.mint,
                        relayerPubkey
                    );
                    
                    const account = await getAccount(this.connection, ata);
                    const balance = Number(account.amount);
                    const formattedBalance = new Decimal(balance)
                        .div(new Decimal(10).pow(config.decimals))
                        .toNumber();
                    
                    tokenBalances.set(symbol, {
                        raw: balance,
                        formatted: formattedBalance,
                        ata: ata.toString()
                    });
                } catch (error) {
                    // ATA doesn't exist yet
                    tokenBalances.set(symbol, {
                        raw: 0,
                        formatted: 0,
                        ata: null,
                        needsCreation: true
                    });
                }
            }
            
            const isHealthy = solBalanceFormatted >= parseFloat(process.env.MIN_SOL_BALANCE || '0.05');
            
            if (!isHealthy) {
                console.warn('⚠️  Low SOL balance! Relayer needs SOL for transaction fees');
            }
            
            return {
                publicKey: relayerPubkey.toString(),
                solBalance: solBalanceFormatted,
                tokenBalances: Object.fromEntries(tokenBalances),
                isHealthy,
                supportedTokens: Array.from(this.supportedTokens.keys())
            };
        } catch (error) {
            console.error('❌ Error checking relayer status:', error);
            throw error;
        }
    }
    
    /**
     * Calculate fee for a transaction in the specified token
     */
    calculateFee(amount, tokenSymbol) {
        const tokenConfig = this.supportedTokens.get(tokenSymbol);
        if (!tokenConfig) {
            throw new Error(`Unsupported token: ${tokenSymbol}`);
        }
        
        // Calculate percentage fee
        const percentageFee = Math.floor((amount * this.feeRateBp) / 10000);
        
        // Ensure minimum fee
        const fee = Math.max(percentageFee, tokenConfig.minFee);
        
        return fee;
    }
    
    /**
     * Estimate transaction cost in tokens
     */
    async estimateTransactionCost(transaction, tokenSymbol) {
        try {
            const tokenConfig = this.supportedTokens.get(tokenSymbol);
            if (!tokenConfig) {
                throw new Error(`Unsupported token: ${tokenSymbol}`);
            }
            
            // Get recent blockhash for fee estimation
            const { blockhash } = await this.connection.getLatestBlockhash();
            
            // Create a copy of the transaction for simulation
            const tx = Transaction.from(transaction);
            tx.recentBlockhash = blockhash;
            tx.feePayer = this.relayerKeypair.publicKey;
            
            // Estimate SOL fee
            const feeCalculator = await this.connection.getFeeForMessage(
                tx.compileMessage(),
                'confirmed'
            );
            
            const solFee = feeCalculator.value || 5000; // Default 5000 lamports
            
            // Convert SOL fee to token amount (simplified - in production, use price oracle)
            // For now, assume 1 SOL = 100 USDC (update with real price feed)
            const solToTokenRate = 100; // This should come from a price oracle
            const tokenFeeForSol = Math.ceil(
                (solFee / LAMPORTS_PER_SOL) * solToTokenRate * Math.pow(10, tokenConfig.decimals)
            );
            
            // Add relayer service fee
            const serviceFee = this.calculateFee(tokenFeeForSol, tokenSymbol);
            
            const totalFee = tokenFeeForSol + serviceFee;
            
            return {
                solFee,
                tokenFeeForSol,
                serviceFee,
                totalFee,
                tokenSymbol,
                formattedTotalFee: new Decimal(totalFee)
                    .div(new Decimal(10).pow(tokenConfig.decimals))
                    .toNumber()
            };
        } catch (error) {
            console.error('❌ Error estimating transaction cost:', error);
            throw error;
        }
    }
    
    /**
     * Process gasless transaction with token fee payment
     */
    async processGaslessTransaction(userTransaction, feePayment) {\n        const startTime = Date.now();\n        let tokenSymbol;\n        \n        try {\n            console.log('🔄 Processing gasless transaction...');\n            \n            // Validate fee payment\n            const validation = await this.validateFeePayment(feePayment);\n            tokenSymbol = validation.tokenSymbol;\n            \n            // Validate user transaction\n            await this.validateTransaction(userTransaction);\n            \n            // Create combined transaction\n            const combinedTx = await this.createCombinedTransaction(\n                userTransaction, \n                feePayment, \n                validation\n            );\n            \n            // Sign and submit transaction\n            combinedTx.partialSign(this.relayerKeypair);\n            \n            const signature = await this.connection.sendTransaction(combinedTx, {\n                skipPreflight: false,\n                preflightCommitment: 'confirmed',\n                maxRetries: this.maxRetries\n            });\n            \n            console.log('✅ Gasless transaction submitted:', signature);\n            \n            // Update statistics\n            this.updateStats(tokenSymbol, true, validation.feeAmount, Date.now() - startTime);\n            \n            // Monitor confirmation\n            this.monitorTransaction(signature).catch(console.error);\n            \n            return {\n                signature,\n                relayer: this.relayerKeypair.publicKey.toString(),\n                feeToken: tokenSymbol,\n                feeAmount: validation.feeAmount,\n                status: 'submitted',\n                processingTime: Date.now() - startTime\n            };\n            \n        } catch (error) {\n            console.error('❌ Error processing gasless transaction:', error);\n            \n            if (tokenSymbol) {\n                this.updateStats(tokenSymbol, false, 0, Date.now() - startTime);\n            }\n            \n            throw error;\n        }\n    }\n    \n    /**\n     * Validate fee payment structure and amount\n     */\n    async validateFeePayment(feePayment) {\n        const { tokenMint, amount, userTokenAccount, signature } = feePayment;\n        \n        if (!tokenMint || !amount || !userTokenAccount) {\n            throw new Error('Invalid fee payment structure');\n        }\n        \n        // Find token configuration\n        let tokenSymbol;\n        let tokenConfig;\n        \n        for (const [symbol, config] of this.supportedTokens) {\n            if (config.mint.toString() === tokenMint) {\n                tokenSymbol = symbol;\n                tokenConfig = config;\n                break;\n            }\n        }\n        \n        if (!tokenConfig) {\n            throw new Error(`Unsupported fee token: ${tokenMint}`);\n        }\n        \n        // Validate amount\n        if (amount < tokenConfig.minFee) {\n            throw new Error(`Fee amount too low. Minimum: ${tokenConfig.minFee}`);\n        }\n        \n        if (amount > tokenConfig.maxAmount) {\n            throw new Error(`Fee amount too high. Maximum: ${tokenConfig.maxAmount}`);\n        }\n        \n        // Verify user has sufficient balance\n        try {\n            const userAccount = await getAccount(\n                this.connection, \n                new PublicKey(userTokenAccount)\n            );\n            \n            if (Number(userAccount.amount) < amount) {\n                throw new Error('Insufficient token balance for fee payment');\n            }\n        } catch (error) {\n            throw new Error(`Error verifying user token balance: ${error.message}`);\n        }\n        \n        return {\n            tokenSymbol,\n            tokenConfig,\n            feeAmount: amount,\n            userTokenAccount: new PublicKey(userTokenAccount)\n        };\n    }\n    \n    /**\n     * Create combined transaction with user transaction + fee payment\n     */\n    async createCombinedTransaction(userTransaction, feePayment, validation) {\n        const tx = Transaction.from(userTransaction);\n        \n        // Get relayer's token account (create if needed)\n        const relayerTokenAccount = await this.getOrCreateRelayerTokenAccount(\n            validation.tokenConfig.mint\n        );\n        \n        // Add fee transfer instruction\n        const transferInstruction = createTransferInstruction(\n            validation.userTokenAccount,\n            relayerTokenAccount,\n            new PublicKey(feePayment.userAuthority), // User must sign this\n            validation.feeAmount,\n            [],\n            TOKEN_PROGRAM_ID\n        );\n        \n        // Add fee transfer as first instruction\n        tx.instructions.unshift(transferInstruction);\n        \n        // Set fee payer\n        tx.feePayer = this.relayerKeypair.publicKey;\n        \n        // Get recent blockhash\n        const { blockhash } = await this.connection.getLatestBlockhash();\n        tx.recentBlockhash = blockhash;\n        \n        return tx;\n    }\n    \n    /**\n     * Get or create relayer's token account for fee collection\n     */\n    async getOrCreateRelayerTokenAccount(tokenMint) {\n        const relayerPubkey = this.relayerKeypair.publicKey;\n        const ata = await getAssociatedTokenAddress(tokenMint, relayerPubkey);\n        \n        try {\n            // Check if account exists\n            await getAccount(this.connection, ata);\n            return ata;\n        } catch (error) {\n            // Account doesn't exist, create it\n            console.log(`🏗️  Creating token account for ${tokenMint.toString()}`);\n            \n            const createAtaIx = createAssociatedTokenAccountInstruction(\n                relayerPubkey, // payer\n                ata, // ata\n                relayerPubkey, // owner\n                tokenMint // mint\n            );\n            \n            const createTx = new Transaction().add(createAtaIx);\n            const { blockhash } = await this.connection.getLatestBlockhash();\n            createTx.recentBlockhash = blockhash;\n            createTx.feePayer = relayerPubkey;\n            \n            createTx.sign(this.relayerKeypair);\n            \n            const signature = await this.connection.sendTransaction(createTx);\n            await this.connection.confirmTransaction(signature, 'confirmed');\n            \n            console.log('✅ Token account created:', ata.toString());\n            return ata;\n        }\n    }\n    \n    /**\n     * Validate user transaction\n     */\n    async validateTransaction(transaction) {\n        if (!transaction || !Buffer.isBuffer(transaction)) {\n            throw new Error('Invalid transaction format');\n        }\n        \n        const tx = Transaction.from(transaction);\n        \n        // Validate program interaction\n        const hasValidProgram = tx.instructions.some(ix => \n            ix.programId.equals(this.programId)\n        );\n        \n        if (!hasValidProgram) {\n            throw new Error('Transaction does not interact with pSOL protocol');\n        }\n        \n        console.log('✅ Transaction validation passed');\n    }\n    \n    /**\n     * Monitor transaction confirmation\n     */\n    async monitorTransaction(signature) {\n        try {\n            console.log('👀 Monitoring gasless transaction:', signature);\n            \n            const confirmation = await this.connection.confirmTransaction(signature, 'confirmed');\n            \n            if (confirmation.value.err) {\n                console.error('❌ Gasless transaction failed:', confirmation.value.err);\n                throw new Error(`Transaction failed: ${confirmation.value.err}`);\n            }\n            \n            console.log('✅ Gasless transaction confirmed successfully');\n            return confirmation;\n            \n        } catch (error) {\n            console.error('❌ Error monitoring gasless transaction:', error);\n            throw error;\n        }\n    }\n    \n    /**\n     * Update service statistics\n     */\n    updateStats(tokenSymbol, success, feeAmount, processingTime) {\n        this.stats.totalTransactions++;\n        \n        if (success) {\n            this.stats.successfulTransactions++;\n            this.stats.totalFeesCollected.set(\n                tokenSymbol,\n                this.stats.totalFeesCollected.get(tokenSymbol) + feeAmount\n            );\n        } else {\n            this.stats.failedTransactions++;\n        }\n        \n        const tokenStats = this.stats.tokenStats.get(tokenSymbol);\n        tokenStats.transactions++;\n        \n        if (success) {\n            tokenStats.successes++;\n            tokenStats.totalFees += feeAmount;\n        } else {\n            tokenStats.failures++;\n        }\n    }\n    \n    /**\n     * Get comprehensive service statistics\n     */\n    async getServiceStats() {\n        try {\n            const status = await this.checkRelayerStatus();\n            \n            const tokenStatsFormatted = {};\n            for (const [symbol, stats] of this.stats.tokenStats) {\n                const config = this.supportedTokens.get(symbol);\n                tokenStatsFormatted[symbol] = {\n                    ...stats,\n                    successRate: stats.transactions > 0 \n                        ? ((stats.successes / stats.transactions) * 100).toFixed(2) + '%'\n                        : '0%',\n                    totalFeesFormatted: new Decimal(stats.totalFees)\n                        .div(new Decimal(10).pow(config.decimals))\n                        .toNumber()\n                };\n            }\n            \n            return {\n                ...status,\n                totalTransactions: this.stats.totalTransactions,\n                successfulTransactions: this.stats.successfulTransactions,\n                failedTransactions: this.stats.failedTransactions,\n                overallSuccessRate: this.stats.totalTransactions > 0 \n                    ? ((this.stats.successfulTransactions / this.stats.totalTransactions) * 100).toFixed(2) + '%'\n                    : '0%',\n                tokenStats: tokenStatsFormatted,\n                feeRateBp: this.feeRateBp\n            };\n            \n        } catch (error) {\n            console.error('❌ Error getting service stats:', error);\n            throw error;\n        }\n    }\n}\n\nmodule.exports = OctaneRelayerService;