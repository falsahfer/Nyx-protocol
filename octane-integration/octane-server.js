const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const OctaneRelayerService = require('./src/OctaneRelayerService');

const app = express();
const PORT = process.env.PORT || 3002;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const rateLimiter = new RateLimiterMemory({
    keyGenerator: (req) => req.ip,
    points: parseInt(process.env.RATE_LIMIT_POINTS) || 15,
    duration: parseInt(process.env.RATE_LIMIT_DURATION) || 60,
});

// Initialize Octane service
let octaneService;

async function initializeOctaneService() {
    try {
        octaneService = new OctaneRelayerService();
        const status = await octaneService.checkRelayerStatus();
        
        if (!status.isHealthy) {
            console.warn('⚠️  Octane relayer needs SOL funding!');
            console.warn('   Send SOL to:', status.publicKey);
        }
        
        // Check token accounts
        for (const [symbol, balance] of Object.entries(status.tokenBalances)) {
            if (balance.needsCreation) {
                console.log(`📝 Token account for ${symbol} will be created on first use`);
            } else {
                console.log(`💰 ${symbol} balance: ${balance.formatted}`);
            }
        }
        
        console.log('✅ Octane service initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize Octane service:', error);
        process.exit(1);
    }
}

// Rate limiting middleware
const rateLimitMiddleware = async (req, res, next) => {
    try {
        await rateLimiter.consume(req.ip);
        next();
    } catch (rejRes) {
        res.status(429).json({
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please try again later.',
            retryAfter: Math.round(rejRes.msBeforeNext / 1000)
        });
    }
};

// Health check endpoint
app.get('/health', async (req, res) => {
    try {
        if (!octaneService) {
            return res.status(503).json({ status: 'Service unavailable' });
        }
        
        const status = await octaneService.checkRelayerStatus();
        res.json({
            status: status.isHealthy ? 'healthy' : 'degraded',
            octane: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// Get supported tokens and fee information
app.get('/api/octane/tokens', rateLimitMiddleware, async (req, res) => {
    try {
        const supportedTokens = {};
        
        for (const [symbol, config] of octaneService.supportedTokens) {
            supportedTokens[symbol] = {
                mint: config.mint.toString(),
                decimals: config.decimals,
                minFee: config.minFee,
                maxAmount: config.maxAmount,
                formattedMinFee: config.minFee / Math.pow(10, config.decimals)
            };
        }
        
        res.json({
            success: true,
            data: {
                supportedTokens,
                feeRateBp: octaneService.feeRateBp,
                relayerPublicKey: octaneService.relayerKeypair.publicKey.toString()
            }
        });
    } catch (error) {
        console.error('Error getting supported tokens:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get supported tokens'
        });
    }
});

// Estimate transaction cost
app.post('/api/octane/estimate', rateLimitMiddleware, async (req, res) => {
    try {
        const { transaction, tokenSymbol } = req.body;
        
        if (!transaction || !tokenSymbol) {
            return res.status(400).json({
                success: false,
                error: 'Transaction and tokenSymbol are required'
            });
        }
        
        const txBuffer = Buffer.isBuffer(transaction) 
            ? transaction 
            : Buffer.from(transaction, 'base64');
        
        const estimate = await octaneService.estimateTransactionCost(txBuffer, tokenSymbol);
        
        res.json({
            success: true,
            data: estimate
        });
        
    } catch (error) {
        console.error('Error estimating transaction cost:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to estimate transaction cost'
        });
    }
});

// Process gasless transaction
app.post('/api/octane/transaction', rateLimitMiddleware, async (req, res) => {
    try {
        const { transaction, feePayment } = req.body;
        
        if (!transaction || !feePayment) {
            return res.status(400).json({
                success: false,
                error: 'Transaction and feePayment are required'
            });
        }
        
        // Validate fee payment structure
        const requiredFields = ['tokenMint', 'amount', 'userTokenAccount', 'userAuthority'];
        for (const field of requiredFields) {
            if (!feePayment[field]) {\n                return res.status(400).json({\n                    success: false,\n                    error: `feePayment.${field} is required`\n                });\n            }\n        }\n        \n        const txBuffer = Buffer.isBuffer(transaction) \n            ? transaction \n            : Buffer.from(transaction, 'base64');\n        \n        const result = await octaneService.processGaslessTransaction(txBuffer, feePayment);\n        \n        res.json({\n            success: true,\n            data: result\n        });\n        \n    } catch (error) {\n        console.error('Error processing gasless transaction:', error);\n        res.status(500).json({\n            success: false,\n            error: error.message || 'Failed to process gasless transaction'\n        });\n    }\n});\n\n// Get Octane service statistics\napp.get('/api/octane/stats', rateLimitMiddleware, async (req, res) => {\n    try {\n        const stats = await octaneService.getServiceStats();\n        res.json({\n            success: true,\n            data: stats\n        });\n    } catch (error) {\n        console.error('Error getting Octane stats:', error);\n        res.status(500).json({\n            success: false,\n            error: 'Failed to get Octane statistics'\n        });\n    }\n});\n\n// Get transaction status\napp.get('/api/transaction/:signature', rateLimitMiddleware, async (req, res) => {\n    try {\n        const { signature } = req.params;\n        \n        const status = await octaneService.connection.getSignatureStatus(signature);\n        \n        res.json({\n            success: true,\n            data: {\n                signature,\n                status: status.value,\n                timestamp: new Date().toISOString()\n            }\n        });\n        \n    } catch (error) {\n        console.error('Error getting transaction status:', error);\n        res.status(500).json({\n            success: false,\n            error: 'Failed to get transaction status'\n        });\n    }\n});\n\n// Calculate fee for amount\napp.post('/api/octane/calculate-fee', rateLimitMiddleware, async (req, res) => {\n    try {\n        const { amount, tokenSymbol } = req.body;\n        \n        if (!amount || !tokenSymbol) {\n            return res.status(400).json({\n                success: false,\n                error: 'Amount and tokenSymbol are required'\n            });\n        }\n        \n        const fee = octaneService.calculateFee(amount, tokenSymbol);\n        const tokenConfig = octaneService.supportedTokens.get(tokenSymbol);\n        \n        res.json({\n            success: true,\n            data: {\n                amount,\n                tokenSymbol,\n                fee,\n                formattedFee: fee / Math.pow(10, tokenConfig.decimals),\n                feeRateBp: octaneService.feeRateBp\n            }\n        });\n        \n    } catch (error) {\n        console.error('Error calculating fee:', error);\n        res.status(500).json({\n            success: false,\n            error: error.message || 'Failed to calculate fee'\n        });\n    }\n});\n\n// Admin endpoint to withdraw collected fees\napp.post('/api/admin/withdraw-fees', async (req, res) => {\n    try {\n        const adminKey = req.headers['x-admin-key'];\n        if (adminKey !== process.env.ADMIN_KEY) {\n            return res.status(401).json({\n                success: false,\n                error: 'Unauthorized'\n            });\n        }\n        \n        const { tokenSymbol, amount, destination } = req.body;\n        \n        if (!tokenSymbol || !amount || !destination) {\n            return res.status(400).json({\n                success: false,\n                error: 'tokenSymbol, amount, and destination are required'\n            });\n        }\n        \n        // Implementation for fee withdrawal would go here\n        // This is a placeholder for the admin functionality\n        \n        res.json({\n            success: true,\n            message: 'Fee withdrawal functionality - implement based on your requirements'\n        });\n        \n    } catch (error) {\n        console.error('Error withdrawing fees:', error);\n        res.status(500).json({\n            success: false,\n            error: 'Failed to withdraw fees'\n        });\n    }\n});\n\n// Error handling middleware\napp.use((error, req, res, next) => {\n    console.error('Unhandled error:', error);\n    res.status(500).json({\n        success: false,\n        error: 'Internal server error'\n    });\n});\n\n// 404 handler\napp.use('*', (req, res) => {\n    res.status(404).json({\n        success: false,\n        error: 'Endpoint not found'\n    });\n});\n\n// Start server\nasync function startServer() {\n    await initializeOctaneService();\n    \n    app.listen(PORT, () => {\n        console.log(`🚀 Octane Gasless Relayer Server running on port ${PORT}`);\n        console.log(`📡 Health check: http://localhost:${PORT}/health`);\n        console.log(`💰 Supported tokens: http://localhost:${PORT}/api/octane/tokens`);\n        console.log(`📊 Stats: http://localhost:${PORT}/api/octane/stats`);\n        console.log(`🔄 Gasless transactions: http://localhost:${PORT}/api/octane/transaction`);\n    });\n}\n\nstartServer().catch(console.error);