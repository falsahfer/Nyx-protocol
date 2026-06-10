/**
 * Smart Fee Management for Jito Relayer
 * Automatically chooses best execution method based on network conditions
 */

class SmartFeeManager {
    constructor(jitoRelayer, standardRelayer) {
        this.jitoRelayer = jitoRelayer;
        this.standardRelayer = standardRelayer;
        
        // Fee thresholds for decision making
        this.thresholds = {
            lowCongestion: 1000,    // Use standard relayer
            moderateCongestion: 5000, // Use Jito with fee protection
            highCongestion: 10000,   // Use Jito, absorb extra costs
            extremeCongestion: 50000 // Warn user, use Jito
        };
    }
    
    /**
     * Intelligently route transaction based on network conditions
     */
    async routeTransaction(userTransaction, userPreferences = {}) {
        try {
            // Get current network conditions
            const networkState = await this.analyzeNetworkConditions();
            
            // Get user's fee tolerance
            const feePreference = userPreferences.feePreference || 'standard';
            const mevPreference = userPreferences.mevProtection || 'auto';
            
            // Make routing decision
            const routing = this.makeRoutingDecision(networkState, feePreference, mevPreference);
            
            console.log('🧠 Smart routing decision:');
            console.log(`   Network congestion: ${networkState.congestionLevel}`);
            console.log(`   Recommended route: ${routing.method}`);
            console.log(`   User will pay: ${routing.userFee} lamports`);
            console.log(`   Reason: ${routing.reason}`);
            
            // Execute via chosen method
            switch (routing.method) {
                case 'standard':
                    return await this.standardRelayer.processTransaction(userTransaction);
                    
                case 'jito_protected':
                    return await this.jitoRelayer.processMevProtectedTransaction(
                        userTransaction, 
                        { urgency: 'normal', feeProtection: true }
                    );
                    
                case 'jito_priority':
                    return await this.jitoRelayer.processMevProtectedTransaction(
                        userTransaction, 
                        { urgency: 'high', feeProtection: true }
                    );
                    
                case 'user_choice':
                    return await this.presentUserChoice(userTransaction, networkState);
                    
                default:
                    throw new Error('Invalid routing method');
            }
            
        } catch (error) {
            console.error('Error in smart routing:', error);
            // Fallback to standard relayer
            return await this.standardRelayer.processTransaction(userTransaction);
        }
    }
    
    /**
     * Analyze current network conditions
     */
    async analyzeNetworkConditions() {
        try {
            // Get recent priority fees
            const recentFees = await this.jitoRelayer.connection.getRecentPrioritizationFees();
            const avgPriorityFee = this.calculateAverageFee(recentFees);
            
            // Get slot information for congestion analysis
            const slotInfo = await this.jitoRelayer.connection.getSlot();
            const blockTime = await this.jitoRelayer.connection.getBlockTime(slotInfo);
            
            // Categorize congestion
            let congestionLevel;
            if (avgPriorityFee <= this.thresholds.lowCongestion) {
                congestionLevel = 'low';
            } else if (avgPriorityFee <= this.thresholds.moderateCongestion) {
                congestionLevel = 'moderate';
            } else if (avgPriorityFee <= this.thresholds.highCongestion) {
                congestionLevel = 'high';
            } else {
                congestionLevel = 'extreme';
            }
            
            return {
                avgPriorityFee,
                congestionLevel,
                currentSlot: slotInfo,
                blockTime,
                mevRisk: this.assessMevRisk(avgPriorityFee, congestionLevel)
            };
            
        } catch (error) {
            console.error('Error analyzing network conditions:', error);
            return {
                avgPriorityFee: 0,
                congestionLevel: 'unknown',
                mevRisk: 'low'
            };
        }
    }
    
    /**
     * Make intelligent routing decision
     */
    makeRoutingDecision(networkState, feePreference, mevPreference) {
        const { congestionLevel, avgPriorityFee, mevRisk } = networkState;
        
        // Force MEV protection if user always wants it
        if (mevPreference === 'always') {
            return {
                method: 'jito_protected',
                userFee: 5000, // Standard fee
                reason: 'User requested MEV protection'
            };
        }
        
        // Never use MEV protection if user doesn't want it
        if (mevPreference === 'never') {
            return {
                method: 'standard',
                userFee: 5000,
                reason: 'User declined MEV protection'
            };
        }
        
        // Auto-decision based on network conditions
        switch (congestionLevel) {
            case 'low':
                return {
                    method: 'standard',
                    userFee: 5000,
                    reason: 'Low congestion - standard execution is sufficient'
                };
                
            case 'moderate':
                if (mevRisk === 'high') {
                    return {
                        method: 'jito_protected',
                        userFee: 5000,
                        reason: 'Moderate congestion with MEV risk - using protected execution'
                    };
                }
                return {
                    method: 'standard',
                    userFee: 5000,
                    reason: 'Moderate congestion, low MEV risk - standard execution'
                };
                
            case 'high':
                return {
                    method: 'jito_protected',
                    userFee: 5000,
                    reason: 'High congestion - MEV protection recommended'
                };
                
            case 'extreme':
                if (feePreference === 'economy') {
                    return {
                        method: 'user_choice',
                        userFee: 5000,
                        reason: 'Extreme congestion - letting user choose'
                    };
                }
                return {
                    method: 'jito_priority',
                    userFee: 5000,
                    reason: 'Extreme congestion - priority execution needed'
                };
                
            default:
                return {
                    method: 'standard',
                    userFee: 5000,
                    reason: 'Unknown conditions - using safe default'
                };
        }
    }
    
    /**
     * Present choice to user when network is extremely congested
     */
    async presentUserChoice(userTransaction, networkState) {
        const options = {
            standard: {
                method: 'standard',
                estimatedTime: '30-60 seconds',
                userFee: 5000,
                mevProtection: false,
                description: 'Standard execution - may be slower due to congestion'
            },
            protected: {
                method: 'jito_protected',
                estimatedTime: '5-15 seconds',
                userFee: 5000,
                mevProtection: true,
                description: 'MEV-protected execution - faster, same price (relayer absorbs priority fees)'
            }
        };
        
        // In a real implementation, this would present options to the user
        // For now, default to protected execution
        console.log('🤔 Network extremely congested. Defaulting to MEV protection.');
        
        return await this.jitoRelayer.processMevProtectedTransaction(
            userTransaction, 
            { urgency: 'high', feeProtection: true }
        );
    }
    
    /**
     * Calculate average priority fee from recent data
     */
    calculateAverageFee(recentFees) {
        if (!recentFees || recentFees.length === 0) return 0;
        
        const fees = recentFees.map(f => f.prioritizationFee);
        return fees.reduce((sum, fee) => sum + fee, 0) / fees.length;
    }
    
    /**
     * Assess MEV risk based on network conditions
     */
    assessMevRisk(avgPriorityFee, congestionLevel) {
        // Higher priority fees often indicate MEV activity
        if (avgPriorityFee > 10000 || congestionLevel === 'extreme') {
            return 'high';
        } else if (avgPriorityFee > 5000 || congestionLevel === 'high') {
            return 'moderate';
        }
        return 'low';
    }
}

module.exports = SmartFeeManager;