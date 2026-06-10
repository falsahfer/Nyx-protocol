const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const JitoRelayerService = require('./src/JitoRelayerService');

const app = express();
const PORT = process.env.PORT || 3003;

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
    points: parseInt(process.env.RATE_LIMIT_POINTS) || 25,
    duration: parseInt(process.env.RATE_LIMIT_DURATION) || 60,
});

// Initialize Jito service
let jitoService;

async function initializeJitoService() {
    try {
        jitoService = new JitoRelayerService();
        const status = await jitoService.checkRelayerStatus();
        
        if (!status.isHealthy) {
            console.warn('⚠️  Jito relayer needs attention!');
            if (status.solBalance < 0.05) {
                console.warn('   - Low SOL balance, fund the account');
            }
            if (status.circuitBreakerStatus.open) {
                console.warn('   - Circuit breaker is open');
            }
        }
        
        console.log('✅ Jito MEV Protection service initialized successfully');
        console.log(`📊 Supported tiers: ${status.supportedTiers.join(', ')}`);
        
    } catch (error) {
        console.error('❌ Failed to initialize Jito service:', error);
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
        if (!jitoService) {
            return res.status(503).json({ status: 'Service unavailable' });
        }
        
        const status = await jitoService.checkRelayerStatus();
        res.json({
            status: status.isHealthy ? 'healthy' : 'degraded',
            jito: status,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// Get pricing tiers and fee information
app.get('/api/jito/pricing', rateLimitMiddleware, async (req, res) => {
    try {
        const pricingInfo = {
            tiers: jitoService.pricingTiers,
            feeProtection: {
                maxRelayerFee: '0.5%',
                standardUserFee: jitoService.feeProtection.standardFee,
                relayerAbsorbsPriorityFees: jitoService.feeProtection.relayerAbsorbsExtra
            },
            mevProtection: {
                enabled: true,
                bundleTimeout: parseInt(process.env.BUNDLE_TIMEOUT) || 30000,
                maxRetries: parseInt(process.env.MAX_RETRIES) || 3
            },
            relayerPublicKey: jitoService.relayerKeypair.publicKey.toString()
        };
        
        res.json({
            success: true,
            data: pricingInfo
        });
    } catch (error) {
        console.error('Error getting pricing info:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get pricing information'
        });
    }
});

// Estimate transaction cost with MEV protection
app.post('/api/jito/estimate', rateLimitMiddleware, async (req, res) => {
    try {
        const { transaction, preferredTier } = req.body;
        
        if (!transaction) {
            return res.status(400).json({
                success: false,
                error: 'Transaction data is required'
            });
        }
        
        const txBuffer = Buffer.isBuffer(transaction) 
            ? transaction 
            : Buffer.from(transaction, 'base64');
        
        // Estimate transaction value
        const transactionValue = await jitoService.estimateTransactionValue(txBuffer);
        
        // Determine tier
        const tier = preferredTier 
            ? { name: preferredTier, tier: jitoService.pricingTiers[preferredTier] }
            : jitoService.determinePricingTier(transactionValue);
        
        // Get network conditions
        const networkConditions = await jitoService.getNetworkConditions();
        
        // Calculate pricing
        const pricing = await jitoService.calculateProfitablePricing(tier, networkConditions, transactionValue);
        
        const estimate = {
            transactionValue,
            tier: tier.name,
            mevProtection: tier.tier.mevProtection,
            networkConditions,
            pricing: {
                standardFee: jitoService.feeProtection.standardFee,
                serviceFee: pricing.serviceFee,
                totalUserFee: pricing.totalUserFee,
                priorityFeeAbsorbed: pricing.priorityFeeAbsorbed,
                relayerProfit: pricing.relayerProfit,
                breakEven: pricing.breakEven
            },
            formattedCosts: {
                userPaysSOL: pricing.totalUserFee / 1e9,
                serviceFeeSOL: pricing.serviceFee / 1e9,
                priorityFeeAbsorbedSOL: pricing.priorityFeeAbsorbed / 1e9
            }
        };
        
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

// Process MEV-protected transaction
app.post('/api/jito/transaction', rateLimitMiddleware, async (req, res) => {
    try {
        const { transaction, options = {} } = req.body;
        
        if (!transaction) {
            return res.status(400).json({
                success: false,
                error: 'Transaction data is required'
            });
        }
        
        const txBuffer = Buffer.isBuffer(transaction) 
            ? transaction 
            : Buffer.from(transaction, 'base64');
        
        const result = await jitoService.processMevProtectedTransaction(txBuffer, options);
        
        res.json({
            success: true,
            data: result
        });
        
    } catch (error) {
        console.error('Error processing MEV-protected transaction:', error);
        
        // Check if it's a circuit breaker error
        if (error.message.includes('Circuit breaker')) {
            res.status(503).json({
                success: false,
                error: 'MEV protection temporarily unavailable',
                fallback: 'Use standard relayer',
                circuitBreaker: true
            });
        } else {
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to process MEV-protected transaction'
            });
        }
    }
});

// Get Jito service statistics
app.get('/api/jito/stats', rateLimitMiddleware, async (req, res) => {
    try {
        const status = await jitoService.checkRelayerStatus();
        const profitabilityStatus = jitoService.getProfitabilityStatus();
        
        const stats = {
            ...status,
            profitability: profitabilityStatus,
            performance: {
                totalTransactions: jitoService.stats.totalTransactions,
                successRate: jitoService.stats.totalTransactions > 0 
                    ? ((jitoService.stats.successfulTransactions / jitoService.stats.totalTransactions) * 100).toFixed(2) + '%'
                    : '0%',
                avgProfitPerTransaction: profitabilityStatus.profitPerTransaction.toFixed(0) + ' lamports'
            },
            tierBreakdown: Object.fromEntries(jitoService.stats.tierStats)
        };
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error getting Jito stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get Jito statistics'
        });
    }
});

// Get network conditions
app.get('/api/jito/network', rateLimitMiddleware, async (req, res) => {
    try {
        const networkConditions = await jitoService.getNetworkConditions();
        
        res.json({
            success: true,
            data: {
                ...networkConditions,
                recommendation: jitoService.getNetworkRecommendation(networkConditions),
                timestamp: new Date().toISOString()
            }
        });
    } catch (error) {
        console.error('Error getting network conditions:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get network conditions'
        });
    }
});

// Get transaction status
app.get('/api/transaction/:signature', rateLimitMiddleware, async (req, res) => {
    try {
        const { signature } = req.params;
        
        const status = await jitoService.connection.getSignatureStatus(signature);
        
        res.json({
            success: true,
            data: {
                signature,
                status: status.value,
                mevProtected: true,
                timestamp: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('Error getting transaction status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get transaction status'
        });
    }
});

// Admin endpoint to manage circuit breaker
app.post('/api/admin/circuit-breaker', async (req, res) => {
    try {
        const adminKey = req.headers['x-admin-key'];
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized'
            });
        }
        
        const { action, reason } = req.body;
        
        if (action === 'open') {
            jitoService.openCircuitBreaker(reason || 'Manual admin action');
        } else if (action === 'close') {
            jitoService.closeCircuitBreaker(reason || 'Manual admin action');
        } else {
            return res.status(400).json({
                success: false,
                error: 'Invalid action. Use "open" or "close"'
            });
        }
        
        res.json({
            success: true,
            data: {
                action,
                reason,
                circuitBreakerOpen: jitoService.profitabilityProtection.circuitOpen
            }
        });
        
    } catch (error) {
        console.error('Error managing circuit breaker:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to manage circuit breaker'
        });
    }
});

// Admin endpoint to get detailed profitability report
app.get('/api/admin/profitability', async (req, res) => {
    try {
        const adminKey = req.headers['x-admin-key'];
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized'
            });
        }
        
        const profitabilityStatus = jitoService.getProfitabilityStatus();
        const detailedStats = {
            ...profitabilityStatus,
            tierBreakdown: Object.fromEntries(jitoService.stats.tierStats),
            circuitBreaker: jitoService.profitabilityProtection,
            recommendations: jitoService.getProfitabilityRecommendations()
        };
        
        res.json({
            success: true,
            data: detailedStats
        });
        
    } catch (error) {
        console.error('Error getting profitability report:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get profitability report'
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

// Periodic health checks and profitability monitoring
setInterval(async () => {
    if (jitoService) {
        try {
            // Reset daily counters if needed
            jitoService.resetDailyCountersIfNeeded();
            
            // Check profitability and circuit breaker
            const profitabilityStatus = jitoService.getProfitabilityStatus();
            if (profitabilityStatus.dailyLoss > jitoService.profitabilityProtection.maxDailyLoss * 0.8) {
                console.warn('⚠️ Approaching daily loss limit');
            }
            
        } catch (error) {
            console.error('Periodic health check failed:', error);
        }
    }
}, 60000); // Every minute

// Start server
async function startServer() {
    await initializeJitoService();
    
    app.listen(PORT, () => {
        console.log(`🚀 Jito MEV Protection Relayer Server running on port ${PORT}`);
        console.log(`📡 Health check: http://localhost:${PORT}/health`);
        console.log(`💰 Pricing info: http://localhost:${PORT}/api/jito/pricing`);
        console.log(`📊 Stats: http://localhost:${PORT}/api/jito/stats`);
        console.log(`🛡️ MEV protection: http://localhost:${PORT}/api/jito/transaction`);
        console.log(`🌐 Network conditions: http://localhost:${PORT}/api/jito/network`);
    });
}

startServer().catch(console.error);