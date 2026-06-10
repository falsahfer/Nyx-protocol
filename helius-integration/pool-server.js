const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const RelayerPoolManager = require('./src/RelayerPoolManager');

const app = express();
const PORT = process.env.PORT || 3001;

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
    points: 20, // Increased for pool
    duration: 60,
});

// Initialize relayer pool
let relayerPool;

async function initializeRelayerPool() {
    try {
        relayerPool = new RelayerPoolManager();
        
        // Check initial health
        await relayerPool.checkAllRelayerHealth();
        const stats = await relayerPool.getPoolStats();
        
        console.log('✅ Relayer pool initialized successfully');
        console.log(`📊 Pool stats: ${stats.healthyRelayers}/${stats.poolSize} healthy relayers`);
        
        if (stats.healthyRelayers === 0) {
            console.warn('⚠️  No healthy relayers! Fund the relayer accounts.');
        }
        
    } catch (error) {
        console.error('❌ Failed to initialize relayer pool:', error);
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
        if (!relayerPool) {
            return res.status(503).json({ status: 'Service unavailable' });
        }
        
        const stats = await relayerPool.getPoolStats();
        res.json({
            status: stats.healthyRelayers > 0 ? 'healthy' : 'degraded',
            pool: stats,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// Get detailed pool statistics
app.get('/api/pool/stats', rateLimitMiddleware, async (req, res) => {
    try {
        const stats = await relayerPool.getPoolStats();
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error getting pool stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get pool statistics'
        });
    }
});

// Get individual relayer stats
app.get('/api/relayer/:relayerId/stats', rateLimitMiddleware, async (req, res) => {
    try {
        const { relayerId } = req.params;
        const stats = await relayerPool.getPoolStats();
        const relayer = stats.relayers.find(r => r.id === relayerId);
        
        if (!relayer) {
            return res.status(404).json({
                success: false,
                error: 'Relayer not found'
            });
        }
        
        res.json({
            success: true,
            data: relayer
        });
    } catch (error) {
        console.error('Error getting relayer stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get relayer statistics'
        });
    }
});

// Relay transaction using pool
app.post('/api/relay/transaction', rateLimitMiddleware, async (req, res) => {
    try {
        const { transaction, userSignature, options = {} } = req.body;
        
        if (!transaction) {
            return res.status(400).json({
                success: false,
                error: 'Transaction data is required'
            });
        }
        
        // Convert base64 transaction to buffer if needed
        const txBuffer = Buffer.isBuffer(transaction) 
            ? transaction 
            : Buffer.from(transaction, 'base64');
        
        const result = await relayerPool.relayTransaction(txBuffer, userSignature, options);
        
        res.json({
            success: true,
            data: result
        });
        
    } catch (error) {
        console.error('Error relaying transaction:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to relay transaction'
        });
    }
});

// Force relay with specific relayer
app.post('/api/relay/transaction/:relayerId', rateLimitMiddleware, async (req, res) => {
    try {
        const { relayerId } = req.params;
        const { transaction, userSignature } = req.body;
        
        if (!transaction) {
            return res.status(400).json({
                success: false,
                error: 'Transaction data is required'
            });
        }
        
        // Find specific relayer
        const relayer = relayerPool.relayers.find(r => r.id === relayerId);
        if (!relayer) {
            return res.status(404).json({
                success: false,
                error: 'Relayer not found'
            });
        }
        
        if (!relayer.isHealthy) {
            return res.status(503).json({
                success: false,
                error: 'Relayer is not healthy'
            });
        }
        
        // Force use this specific relayer
        const originalGetBestRelayer = relayerPool.getBestRelayer;
        relayerPool.getBestRelayer = async () => relayer;
        
        try {
            const txBuffer = Buffer.isBuffer(transaction) 
                ? transaction 
                : Buffer.from(transaction, 'base64');
            
            const result = await relayerPool.relayTransaction(txBuffer, userSignature);
            
            res.json({
                success: true,
                data: result
            });
        } finally {
            // Restore original method
            relayerPool.getBestRelayer = originalGetBestRelayer;
        }
        
    } catch (error) {
        console.error('Error relaying with specific relayer:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to relay transaction'
        });
    }
});

// Add new relayer to pool (admin only)
app.post('/api/admin/relayer', async (req, res) => {
    try {
        // Simple admin check (enhance with proper auth)
        const adminKey = req.headers['x-admin-key'];
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized'
            });
        }
        
        const { privateKey, id } = req.body;
        
        if (!privateKey) {
            return res.status(400).json({
                success: false,
                error: 'Private key is required'
            });
        }
        
        const newRelayer = relayerPool.addRelayer(privateKey, id);
        
        res.json({
            success: true,
            data: {
                id: newRelayer.id,
                publicKey: newRelayer.publicKey.toString(),
                message: 'Relayer added successfully. Fund this address with SOL.'
            }
        });
        
    } catch (error) {
        console.error('Error adding relayer:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to add relayer'
        });
    }
});

// Remove relayer from pool (admin only)
app.delete('/api/admin/relayer/:relayerId', async (req, res) => {
    try {
        const adminKey = req.headers['x-admin-key'];
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized'
            });
        }
        
        const { relayerId } = req.params;
        const removed = relayerPool.removeRelayer(relayerId);
        
        res.json({
            success: true,
            data: {
                id: removed.id,
                publicKey: removed.publicKey.toString(),
                message: 'Relayer removed successfully'
            }
        });
        
    } catch (error) {
        console.error('Error removing relayer:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to remove relayer'
        });
    }
});

// Trigger health check for all relayers
app.post('/api/admin/health-check', async (req, res) => {
    try {
        const adminKey = req.headers['x-admin-key'];
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized'
            });
        }
        
        await relayerPool.checkAllRelayerHealth();
        const stats = await relayerPool.getPoolStats();
        
        res.json({
            success: true,
            data: stats,
            message: 'Health check completed'
        });
        
    } catch (error) {
        console.error('Error during health check:', error);
        res.status(500).json({
            success: false,
            error: 'Health check failed'
        });
    }
});

// Get transaction status
app.get('/api/transaction/:signature', rateLimitMiddleware, async (req, res) => {
    try {
        const { signature } = req.params;
        
        const status = await relayerPool.connection.getSignatureStatus(signature);
        
        res.json({
            success: true,
            data: {
                signature,
                status: status.value,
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

// Periodic health checks
setInterval(async () => {
    if (relayerPool) {
        try {
            await relayerPool.checkAllRelayerHealth();
        } catch (error) {
            console.error('Periodic health check failed:', error);
        }
    }
}, 60000); // Every minute

// Start server
async function startServer() {
    await initializeRelayerPool();
    
    app.listen(PORT, () => {
        console.log(`🚀 Enhanced Relayer Pool Server running on port ${PORT}`);
        console.log(`📡 Health check: http://localhost:${PORT}/health`);
        console.log(`📊 Pool stats: http://localhost:${PORT}/api/pool/stats`);
        console.log(`🔄 Relay endpoint: http://localhost:${PORT}/api/relay/transaction`);
        console.log(`⚙️  Admin endpoints available with X-Admin-Key header`);
    });
}

startServer().catch(console.error);