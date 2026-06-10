const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { RateLimiterMemory } = require('rate-limiter-flexible');
const HeliusRelayerService = require('./src/HeliusRelayerService');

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
    points: 10, // Number of requests
    duration: 60, // Per 60 seconds
});

// Initialize relayer service
let relayerService;

async function initializeRelayer() {
    try {
        relayerService = new HeliusRelayerService();
        const status = await relayerService.checkRelayerStatus();
        
        if (!status.isReady) {
            console.warn('⚠️  Relayer account needs funding!');
            console.warn('   Send SOL to:', status.publicKey);
        }
        
        console.log('✅ Relayer service initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize relayer service:', error);
        process.exit(1);
    }
}\n\n// Rate limiting middleware\nconst rateLimitMiddleware = async (req, res, next) => {\n    try {\n        await rateLimiter.consume(req.ip);\n        next();\n    } catch (rejRes) {\n        res.status(429).json({\n            error: 'Too many requests',\n            message: 'Rate limit exceeded. Please try again later.',\n            retryAfter: Math.round(rejRes.msBeforeNext / 1000)\n        });\n    }\n};\n\n// Health check endpoint\napp.get('/health', async (req, res) => {\n    try {\n        if (!relayerService) {\n            return res.status(503).json({ status: 'Service unavailable' });\n        }\n        \n        const status = await relayerService.checkRelayerStatus();\n        res.json({\n            status: 'healthy',\n            relayer: status,\n            timestamp: new Date().toISOString()\n        });\n    } catch (error) {\n        res.status(500).json({\n            status: 'unhealthy',\n            error: error.message\n        });\n    }\n});\n\n// Get relayer statistics\napp.get('/api/relayer/stats', rateLimitMiddleware, async (req, res) => {\n    try {\n        const stats = await relayerService.getRelayerStats();\n        res.json({\n            success: true,\n            data: stats\n        });\n    } catch (error) {\n        console.error('Error getting relayer stats:', error);\n        res.status(500).json({\n            success: false,\n            error: 'Failed to get relayer statistics'\n        });\n    }\n});\n\n// Relay transaction endpoint\napp.post('/api/relay/transaction', rateLimitMiddleware, async (req, res) => {\n    try {\n        const { transaction, userSignature } = req.body;\n        \n        if (!transaction) {\n            return res.status(400).json({\n                success: false,\n                error: 'Transaction data is required'\n            });\n        }\n        \n        // Convert base64 transaction to buffer if needed\n        const txBuffer = Buffer.isBuffer(transaction) \n            ? transaction \n            : Buffer.from(transaction, 'base64');\n        \n        const result = await relayerService.relayTransaction(txBuffer, userSignature);\n        \n        res.json({\n            success: true,\n            data: result\n        });\n        \n    } catch (error) {\n        console.error('Error relaying transaction:', error);\n        res.status(500).json({\n            success: false,\n            error: error.message || 'Failed to relay transaction'\n        });\n    }\n});\n\n// Get transaction status\napp.get('/api/transaction/:signature', rateLimitMiddleware, async (req, res) => {\n    try {\n        const { signature } = req.params;\n        \n        const status = await relayerService.connection.getSignatureStatus(signature);\n        \n        res.json({\n            success: true,\n            data: {\n                signature,\n                status: status.value,\n                timestamp: new Date().toISOString()\n            }\n        });\n        \n    } catch (error) {\n        console.error('Error getting transaction status:', error);\n        res.status(500).json({\n            success: false,\n            error: 'Failed to get transaction status'\n        });\n    }\n});\n\n// Error handling middleware\napp.use((error, req, res, next) => {\n    console.error('Unhandled error:', error);\n    res.status(500).json({\n        success: false,\n        error: 'Internal server error'\n    });\n});\n\n// 404 handler\napp.use('*', (req, res) => {\n    res.status(404).json({\n        success: false,\n        error: 'Endpoint not found'\n    });\n});\n\n// Start server\nasync function startServer() {\n    await initializeRelayer();\n    \n    app.listen(PORT, () => {\n        console.log(`🚀 Helius Relayer API Server running on port ${PORT}`);\n        console.log(`📡 Health check: http://localhost:${PORT}/health`);\n        console.log(`📊 Stats endpoint: http://localhost:${PORT}/api/relayer/stats`);\n        console.log(`🔄 Relay endpoint: http://localhost:${PORT}/api/relay/transaction`);\n    });\n}\n\nstartServer().catch(console.error);