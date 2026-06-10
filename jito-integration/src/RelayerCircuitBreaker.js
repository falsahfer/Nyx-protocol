/**
 * Circuit Breaker System for Relayer Profitability
 * Automatically switches execution methods based on profitability
 */

class RelayerCircuitBreaker {
    constructor() {
        this.thresholds = {
            maxLossPerTransaction: 10000,    // 10k lamports max loss
            maxDailyLoss: 100000,           // 100k lamports max daily loss
            profitabilityWindow: 100,        // Evaluate every 100 transactions
            emergencyStopLoss: 500000       // 500k lamports emergency stop
        };
        
        this.state = {
            currentDailyLoss: 0,
            transactionCount: 0,
            circuitOpen: false,
            lastReset: Date.now()
        };
    }
    
    /**
     * Decide execution method based on profitability
     */
    async routeTransaction(userTransaction, networkConditions) {
        // Reset daily counters if needed
        this.resetDailyCountersIfNeeded();
        
        // Check if circuit breaker is open
        if (this.state.circuitOpen) {
            console.log('🔴 Circuit breaker OPEN - using standard execution only');
            return { method: 'standard', reason: 'Circuit breaker protection' };
        }
        
        // Estimate costs for Jito execution
        const jitoCost = await this.estimateJitoCost(userTransaction, networkConditions);
        const jitoRevenue = await this.estimateJitoRevenue(userTransaction);
        const jitoProfit = jitoRevenue - jitoCost;
        
        // Decision logic
        if (jitoProfit >= 0) {
            // Profitable - use Jito
            return {
                method: 'jito',
                reason: 'Profitable MEV protection',
                profit: jitoProfit,
                userFee: jitoRevenue
            };
        } else if (Math.abs(jitoProfit) <= this.thresholds.maxLossPerTransaction) {
            // Small loss - check daily budget
            if (this.state.currentDailyLoss + Math.abs(jitoProfit) <= this.thresholds.maxDailyLoss) {
                // Within daily loss budget - absorb the loss
                this.state.currentDailyLoss += Math.abs(jitoProfit);
                return {
                    method: 'jito',
                    reason: 'Small loss absorbed for user experience',
                    profit: jitoProfit,
                    userFee: jitoRevenue
                };
            } else {
                // Would exceed daily loss budget - use standard
                return {
                    method: 'standard',
                    reason: 'Daily loss budget exceeded',
                    wouldBeLoss: Math.abs(jitoProfit)
                };
            }
        } else {
            // Large loss - use standard execution
            return {
                method: 'standard',
                reason: 'Loss too large for MEV protection',
                wouldBeLoss: Math.abs(jitoProfit)
            };
        }
    }
    
    /**
     * Update circuit breaker state after transaction
     */
    updateState(transactionResult) {
        this.state.transactionCount++;
        
        if (transactionResult.method === 'jito' && transactionResult.profit < 0) {
            this.state.currentDailyLoss += Math.abs(transactionResult.profit);
        }
        
        // Check for emergency stop
        if (this.state.currentDailyLoss >= this.thresholds.emergencyStopLoss) {
            this.openCircuitBreaker('Emergency stop - excessive losses');
        }
        
        // Evaluate profitability every N transactions
        if (this.state.transactionCount % this.thresholds.profitabilityWindow === 0) {
            this.evaluateProfitability();
        }
    }
    
    /**
     * Open circuit breaker (stop using Jito)
     */
    openCircuitBreaker(reason) {
        this.state.circuitOpen = true;
        console.log(`🔴 CIRCUIT BREAKER OPENED: ${reason}`);
        console.log(`   Daily loss: ${this.state.currentDailyLoss} lamports`);
        console.log(`   Switching to standard execution only`);
        
        // Auto-close after 1 hour
        setTimeout(() => {
            this.closeCircuitBreaker('Auto-reset after 1 hour');
        }, 60 * 60 * 1000);
    }
    
    /**
     * Close circuit breaker (resume Jito usage)
     */
    closeCircuitBreaker(reason) {
        this.state.circuitOpen = false;
        console.log(`🟢 CIRCUIT BREAKER CLOSED: ${reason}`);
        console.log(`   Resuming MEV protection when profitable`);
    }
    
    /**
     * Reset daily counters at midnight
     */
    resetDailyCountersIfNeeded() {
        const now = Date.now();
        const lastReset = this.state.lastReset;
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        if (now - lastReset >= oneDayMs) {
            console.log('🔄 Resetting daily loss counters');
            this.state.currentDailyLoss = 0;
            this.state.lastReset = now;
            
            // Auto-close circuit breaker on daily reset
            if (this.state.circuitOpen) {
                this.closeCircuitBreaker('Daily reset');
            }
        }
    }
    
    /**
     * Evaluate overall profitability and adjust strategy
     */
    evaluateProfitability() {
        const dailyLossPercent = (this.state.currentDailyLoss / this.thresholds.maxDailyLoss) * 100;
        
        console.log(`📊 Profitability check (${this.state.transactionCount} transactions):`);
        console.log(`   Daily loss: ${this.state.currentDailyLoss} lamports (${dailyLossPercent.toFixed(1)}% of budget)`);
        
        if (dailyLossPercent > 80) {
            console.log('⚠️ Approaching daily loss limit - being more conservative');
            // Could adjust thresholds here
        } else if (dailyLossPercent < 20) {
            console.log('✅ Well within loss budget - can be more aggressive');
            // Could increase loss tolerance
        }
    }
    
    // Helper methods
    async estimateJitoCost(userTransaction, networkConditions) {
        // Estimate priority fee needed for MEV protection
        return networkConditions.suggestedPriorityFee || 10000;
    }
    
    async estimateJitoRevenue(userTransaction) {
        // Estimate service fee we can charge
        const transactionValue = await this.estimateTransactionValue(userTransaction);
        
        if (transactionValue <= 0.1) return 0;      // No fee for small transactions
        if (transactionValue <= 1.0) return 3000;   // 3k lamports for medium
        if (transactionValue <= 10.0) return 8000;  // 8k lamports for large
        return 15000;                               // 15k lamports for enterprise
    }
    
    async estimateTransactionValue(userTransaction) {
        // Placeholder - analyze transaction to estimate value
        return 0.5;
    }
}

module.exports = RelayerCircuitBreaker;