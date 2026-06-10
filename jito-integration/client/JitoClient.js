/**
 * Frontend client for Jito MEV Protection Service
 * Provides MEV protection with tiered pricing and fee protection
 */

class JitoClient {
    constructor(baseUrl = 'http://localhost:3003') {
        this.baseUrl = baseUrl;
    }
    
    /**
     * Check if Jito service is healthy
     */
    async checkHealth() {
        try {
            const response = await fetch(`${this.baseUrl}/health`);
            return await response.json();
        } catch (error) {
            console.error('Jito health check failed:', error);
            throw new Error('Jito service unavailable');
        }
    }
    
    /**
     * Get pricing tiers and fee information
     */
    async getPricingInfo() {
        try {
            const response = await fetch(`${this.baseUrl}/api/jito/pricing`);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to get pricing info:', error);
            throw error;
        }
    }
    
    /**
     * Estimate MEV-protected transaction cost
     * @param {Transaction} transaction - Solana transaction object
     * @param {string} preferredTier - Optional preferred pricing tier
     */
    async estimateTransactionCost(transaction, preferredTier = null) {
        try {
            const serializedTx = transaction.serialize({
                requireAllSignatures: false,
                verifySignatures: false
            }).toString('base64');
            
            const response = await fetch(`${this.baseUrl}/api/jito/estimate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    transaction: serializedTx,
                    preferredTier
                })
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to estimate transaction cost:', error);
            throw error;
        }
    }
    
    /**
     * Process MEV-protected transaction
     * @param {Transaction} transaction - User's transaction
     * @param {Object} options - Processing options
     */
    async processMevProtectedTransaction(transaction, options = {}) {
        try {
            const serializedTx = transaction.serialize({
                requireAllSignatures: false,
                verifySignatures: false
            }).toString('base64');
            
            const response = await fetch(`${this.baseUrl}/api/jito/transaction`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    transaction: serializedTx,
                    options
                })
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to process MEV-protected transaction:', error);
            throw error;
        }
    }
    
    /**
     * Get current network conditions
     */
    async getNetworkConditions() {
        try {
            const response = await fetch(`${this.baseUrl}/api/jito/network`);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to get network conditions:', error);
            throw error;
        }
    }
    
    /**
     * Get Jito service statistics
     */
    async getServiceStats() {
        try {
            const response = await fetch(`${this.baseUrl}/api/jito/stats`);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to get service stats:', error);
            throw error;
        }
    }
    
    /**
     * Get transaction status
     * @param {string} signature - Transaction signature
     */
    async getTransactionStatus(signature) {
        try {
            const response = await fetch(`${this.baseUrl}/api/transaction/${signature}`);
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error);
            }
            
            return data.data;
        } catch (error) {
            console.error('Failed to get transaction status:', error);
            throw error;
        }
    }
    
    /**
     * Wait for transaction confirmation
     * @param {string} signature - Transaction signature
     * @param {number} timeout - Timeout in milliseconds
     */
    async waitForConfirmation(signature, timeout = 30000) {
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeout) {
            try {
                const status = await this.getTransactionStatus(signature);
                
                if (status.status && status.status.confirmationStatus) {
                    const confirmationStatus = status.status.confirmationStatus;
                    
                    if (confirmationStatus === 'confirmed' || confirmationStatus === 'finalized') {
                        return status;
                    }
                    
                    if (status.status.err) {
                        throw new Error(`Transaction failed: ${JSON.stringify(status.status.err)}`);
                    }
                }
                
                await new Promise(resolve => setTimeout(resolve, 2000));
                
            } catch (error) {
                if (Date.now() - startTime >= timeout) {
                    throw new Error('Transaction confirmation timeout');
                }
                
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }
        
        throw new Error('Transaction confirmation timeout');
    }
}

// React Hook for Jito Integration
const useJito = () => {
    const [jito] = useState(() => new JitoClient());
    const [pricingInfo, setPricingInfo] = useState(null);
    const [networkConditions, setNetworkConditions] = useState(null);
    const [isHealthy, setIsHealthy] = useState(false);
    const [loading, setLoading] = useState(false);
    
    useEffect(() => {
        const initialize = async () => {
            try {
                setLoading(true);
                
                // Check health
                const health = await jito.checkHealth();
                setIsHealthy(health.status === 'healthy');
                
                // Get pricing info
                const pricing = await jito.getPricingInfo();
                setPricingInfo(pricing);
                
                // Get network conditions
                const network = await jito.getNetworkConditions();
                setNetworkConditions(network);
                
            } catch (error) {
                console.error('Failed to initialize Jito:', error);
                setIsHealthy(false);
            } finally {
                setLoading(false);
            }
        };
        
        initialize();
        
        // Update network conditions every 30 seconds
        const interval = setInterval(async () => {
            try {
                const network = await jito.getNetworkConditions();
                setNetworkConditions(network);
            } catch (error) {
                console.error('Failed to update network conditions:', error);
            }
        }, 30000);
        
        return () => clearInterval(interval);
    }, [jito]);
    
    const sendMevProtectedTransaction = async (transaction, preferredTier = null) => {
        try {
            setLoading(true);
            
            // Get cost estimate
            const estimate = await jito.estimateTransactionCost(transaction, preferredTier);
            
            // Process MEV-protected transaction
            const result = await jito.processMevProtectedTransaction(transaction, {
                preferredTier
            });
            
            // Wait for confirmation
            const confirmation = await jito.waitForConfirmation(result.signature);
            
            return {
                ...result,
                estimate,
                confirmation
            };
            
        } catch (error) {
            console.error('MEV-protected transaction failed:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    };
    
    return {
        jito,
        pricingInfo,
        networkConditions,
        isHealthy,
        loading,
        sendMevProtectedTransaction
    };
};

// MEV Protection Component
const MevProtectionButton = ({ transaction, onSuccess, onError }) => {
    const { sendMevProtectedTransaction, pricingInfo, networkConditions, isHealthy, loading } = useJito();
    const [selectedTier, setSelectedTier] = useState('standard');
    const wallet = useWallet(); // Assuming you're using @solana/wallet-adapter-react
    
    const handleMevProtectedTransaction = async () => {
        try {
            const result = await sendMevProtectedTransaction(transaction, selectedTier);
            onSuccess?.(result);
        } catch (error) {
            onError?.(error);
        }
    };
    
    if (!isHealthy) {
        return <div>MEV protection unavailable</div>;
    }
    
    return (
        <div className="mev-protection">
            <div className="tier-selection">
                <label>Protection Level:</label>
                <select 
                    value={selectedTier} 
                    onChange={(e) => setSelectedTier(e.target.value)}
                    disabled={loading}
                >
                    {pricingInfo && Object.entries(pricingInfo.tiers).map(([tierName, tier]) => (
                        <option key={tierName} value={tierName}>
                            {tierName.charAt(0).toUpperCase() + tierName.slice(1)} 
                            ({tier.serviceFeeBasicPoints / 100}% fee)
                        </option>
                    ))}
                </select>
            </div>
            
            {networkConditions && (
                <div className="network-status">
                    <span>Network: {networkConditions.congestionLevel}</span>
                    <span>Priority Fee: {networkConditions.suggestedPriorityFee} lamports</span>
                </div>
            )}
            
            <button 
                onClick={handleMevProtectedTransaction}
                disabled={loading || !wallet.connected}
                className="mev-protect-btn"
            >
                {loading ? 'Processing...' : `MEV Protect (${selectedTier})`}
            </button>
        </div>
    );
};

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { JitoClient, useJito, MevProtectionButton };
} else if (typeof window !== 'undefined') {
    window.JitoClient = JitoClient;
    window.useJito = useJito;
    window.MevProtectionButton = MevProtectionButton;
}