/**
 * Frontend Fee Protection System
 * Validates relayer fees before allowing transactions
 */
import { useState, useEffect } from 'react';

class RelayerFeeProtection {
    constructor() {
        // Maximum allowed relayer fee (0.5% = 50 basis points)
        this.MAX_RELAYER_FEE_BP = 50;
        
        // Trusted relayer list with their maximum fees
        this.trustedRelayers = new Map([
            ['HeliusRelayer123...', { maxFeeBp: 25, name: 'Helius Privacy Relayer' }],
            ['OctaneRelayer456...', { maxFeeBp: 30, name: 'Octane Gasless Relayer' }],
            ['JitoRelayer789...', { maxFeeBp: 50, name: 'Jito MEV Protection Relayer' }]
        ]);
        
        // Fee warning thresholds
        this.WARNING_THRESHOLD_BP = 25; // Warn if fee > 0.25%
    }
    
    /**
     * Validate relayer fee before transaction
     */
    validateRelayerFee(transactionAmount, relayerFee, relayerPubkey) {
        // Calculate fee percentage
        const feeBasisPoints = Math.floor((relayerFee / transactionAmount) * 10000);
        
        // Check against absolute maximum
        if (feeBasisPoints > this.MAX_RELAYER_FEE_BP) {
            throw new Error(
                `Relayer fee too high: ${feeBasisPoints} basis points (${(feeBasisPoints/100).toFixed(2)}%). ` +
                `Maximum allowed: ${this.MAX_RELAYER_FEE_BP} basis points (${(this.MAX_RELAYER_FEE_BP/100).toFixed(2)}%)`
            );
        }
        
        // Check against trusted relayer limits
        const trustedRelayer = this.trustedRelayers.get(relayerPubkey);
        if (trustedRelayer && feeBasisPoints > trustedRelayer.maxFeeBp) {
            throw new Error(
                `${trustedRelayer.name} fee exceeds their limit: ${feeBasisPoints} basis points. ` +
                `Maximum for this relayer: ${trustedRelayer.maxFeeBp} basis points`
            );
        }
        
        // Warning for high fees
        if (feeBasisPoints > this.WARNING_THRESHOLD_BP) {
            console.warn(
                `⚠️ High relayer fee: ${feeBasisPoints} basis points (${(feeBasisPoints/100).toFixed(2)}%)`
            );
        }
        
        return {
            isValid: true,
            feeBasisPoints,
            feePercentage: feeBasisPoints / 100,
            warning: feeBasisPoints > this.WARNING_THRESHOLD_BP,
            trustedRelayer: !!trustedRelayer
        };
    }
    
    /**
     * Calculate maximum allowed fee for a transaction
     */
    calculateMaxAllowedFee(transactionAmount) {
        return Math.floor((transactionAmount * this.MAX_RELAYER_FEE_BP) / 10000);
    }
    
    /**
     * Get fee breakdown for user display
     */
    getFeeBreakdown(transactionAmount, protocolFee, relayerFee, relayerPubkey) {
        const validation = this.validateRelayerFee(transactionAmount, relayerFee, relayerPubkey);
        const trustedRelayer = this.trustedRelayers.get(relayerPubkey);
        
        return {
            transaction: {
                amount: transactionAmount,
                amountSOL: transactionAmount / 1e9
            },
            protocol: {
                fee: protocolFee,
                feeSOL: protocolFee / 1e9,
                percentage: (protocolFee / transactionAmount) * 100
            },
            relayer: {
                fee: relayerFee,
                feeSOL: relayerFee / 1e9,
                percentage: validation.feePercentage,
                name: trustedRelayer?.name || 'Unknown Relayer',
                trusted: validation.trustedRelayer,
                warning: validation.warning
            },
            total: {
                fees: protocolFee + relayerFee,
                feesSOL: (protocolFee + relayerFee) / 1e9,
                userReceives: transactionAmount - protocolFee,
                userReceivesSOL: (transactionAmount - protocolFee) / 1e9
            }
        };
    }
    
    /**
     * Present fee information to user for approval
     */
    async presentFeeApproval(feeBreakdown) {
        const { transaction, protocol, relayer, total } = feeBreakdown;
        
        console.log('💰 Transaction Fee Breakdown:');
        console.log(`   Transaction Amount: ${transaction.amountSOL} SOL`);
        console.log(`   Protocol Fee: ${protocol.feeSOL} SOL (${protocol.percentage.toFixed(2)}%)`);
        console.log(`   Relayer Fee: ${relayer.feeSOL} SOL (${relayer.percentage.toFixed(2)}%)`);
        console.log(`   Total Fees: ${total.feesSOL} SOL`);
        console.log(`   You Receive: ${total.userReceivesSOL} SOL`);
        
        if (relayer.warning) {
            console.warn(`⚠️ High relayer fee: ${relayer.percentage.toFixed(2)}%`);
        }
        
        if (!relayer.trusted) {
            console.warn(`⚠️ Unknown relayer: ${relayer.name}`);
        }
        
        // In a real UI, this would show a modal for user confirmation
        return {
            approved: true, // User would click approve/reject
            feeBreakdown
        };
    }
}

/**
 * React Hook for Fee Protection
 */
const useFeeProtection = () => {
    const [feeProtection] = useState(() => new RelayerFeeProtection());
    
    const validateAndPresentFees = async (
        transactionAmount,
        protocolFee,
        relayerFee,
        relayerPubkey
    ) => {
        try {
            // Validate fees
            feeProtection.validateRelayerFee(transactionAmount, relayerFee, relayerPubkey);
            
            // Get breakdown
            const breakdown = feeProtection.getFeeBreakdown(
                transactionAmount,
                protocolFee,
                relayerFee,
                relayerPubkey
            );
            
            // Present to user
            const approval = await feeProtection.presentFeeApproval(breakdown);
            
            return approval;
            
        } catch (error) {
            throw new Error(`Fee validation failed: ${error.message}`);
        }
    };
    
    return {
        feeProtection,
        validateAndPresentFees,
        maxRelayerFeeBp: feeProtection.MAX_RELAYER_FEE_BP
    };
};

/**
 * Fee Protection Component
 */
const FeeProtectionDisplay = ({ 
    transactionAmount, 
    protocolFee, 
    relayerFee, 
    relayerPubkey,
    onApprove,
    onReject 
}) => {
    const { feeProtection } = useFeeProtection();
    const [breakdown, setBreakdown] = useState(null);
    const [error, setError] = useState(null);
    
    useEffect(() => {
        try {
            const feeBreakdown = feeProtection.getFeeBreakdown(
                transactionAmount,
                protocolFee,
                relayerFee,
                relayerPubkey
            );
            setBreakdown(feeBreakdown);
            setError(null);
        } catch (err) {
            setError(err.message);
        }
    }, [transactionAmount, protocolFee, relayerFee, relayerPubkey]);
    
    if (error) {
        return (
            <div className="fee-error">
                <h3>❌ Invalid Fee Structure</h3>
                <p>{error}</p>
                <button onClick={onReject}>Reject Transaction</button>
            </div>
        );
    }
    
    if (!breakdown) return <div>Loading fee breakdown...</div>;
    
    return (
        <div className="fee-breakdown">
            <h3>💰 Transaction Fee Breakdown</h3>
            
            <div className="fee-item">
                <span>Transaction Amount:</span>
                <span>{breakdown.transaction.amountSOL} SOL</span>
            </div>
            
            <div className="fee-item">
                <span>Nyx Protocol Fee:</span>
                <span>{breakdown.protocol.feeSOL} SOL ({breakdown.protocol.percentage.toFixed(2)}%)</span>
            </div>
            
            <div className={`fee-item ${breakdown.relayer.warning ? 'warning' : ''}`}>
                <span>Relayer Service Fee:</span>
                <span>
                    {breakdown.relayer.feeSOL} SOL ({breakdown.relayer.percentage.toFixed(2)}%)
                    {breakdown.relayer.warning && ' ⚠️'}
                </span>
            </div>
            
            <div className="fee-item total">
                <span><strong>You Receive:</strong></span>
                <span><strong>{breakdown.total.userReceivesSOL} SOL</strong></span>
            </div>
            
            {breakdown.relayer.warning && (
                <div className="warning-message">
                    ⚠️ This relayer is charging a high fee ({breakdown.relayer.percentage.toFixed(2)}%).
                    Maximum allowed is {feeProtection.MAX_RELAYER_FEE_BP / 100}%.
                </div>
            )}
            
            {!breakdown.relayer.trusted && (
                <div className="warning-message">
                    ⚠️ This is not a verified relayer. Proceed with caution.
                </div>
            )}
            
            <div className="fee-actions">
                <button onClick={() => onApprove(breakdown)} className="approve-btn">
                    Approve Transaction
                </button>
                <button onClick={onReject} className="reject-btn">
                    Reject
                </button>
            </div>
        </div>
    );
};

// Export for use in your application
export {
    RelayerFeeProtection,
    useFeeProtection,
    FeeProtectionDisplay
};