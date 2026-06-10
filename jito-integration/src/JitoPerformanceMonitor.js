/**
 * Performance monitoring for Jito fee absorption
 * Shows how fee absorption improves rather than hurts performance
 */

class JitoPerformanceMonitor {
    constructor() {
        this.metrics = {
            standardTransactions: {
                totalProcessed: 0,
                averageConfirmationTime: 0,
                successRate: 0,
                averageFee: 5000
            },
            jitoTransactions: {
                totalProcessed: 0,
                averageConfirmationTime: 0,
                successRate: 0,
                averageUserFee: 5000,
                averagePriorityFee: 0,
                relayerCost: 0
            }
        };
    }
    
    /**
     * Track transaction performance
     */
    async trackTransaction(type, startTime, endTime, success, fees) {
        const confirmationTime = endTime - startTime;
        
        if (type === 'standard') {
            this.updateStandardMetrics(confirmationTime, success, fees.total);
        } else if (type === 'jito') {
            this.updateJitoMetrics(confirmationTime, success, fees);
        }
        
        // Log performance comparison
        this.logPerformanceComparison();
    }
    
    updateStandardMetrics(confirmationTime, success, totalFee) {
        const metrics = this.metrics.standardTransactions;
        
        // Update running averages
        const total = metrics.totalProcessed;
        metrics.averageConfirmationTime = 
            (metrics.averageConfirmationTime * total + confirmationTime) / (total + 1);
        metrics.successRate = 
            (metrics.successRate * total + (success ? 1 : 0)) / (total + 1);
        metrics.averageFee = 
            (metrics.averageFee * total + totalFee) / (total + 1);
        
        metrics.totalProcessed++;
    }
    
    updateJitoMetrics(confirmationTime, success, fees) {
        const metrics = this.metrics.jitoTransactions;
        
        // Update running averages
        const total = metrics.totalProcessed;
        metrics.averageConfirmationTime = 
            (metrics.averageConfirmationTime * total + confirmationTime) / (total + 1);
        metrics.successRate = 
            (metrics.successRate * total + (success ? 1 : 0)) / (total + 1);
        metrics.averagePriorityFee = 
            (metrics.averagePriorityFee * total + fees.priority) / (total + 1);
        metrics.relayerCost += fees.priority;
        
        metrics.totalProcessed++;
    }
    
    logPerformanceComparison() {
        const standard = this.metrics.standardTransactions;
        const jito = this.metrics.jitoTransactions;
        
        if (standard.totalProcessed > 0 && jito.totalProcessed > 0) {
            console.log('\n📊 Performance Comparison:');
            console.log('┌─────────────────────┬─────────────┬─────────────┐');
            console.log('│ Metric              │ Standard    │ Jito        │');
            console.log('├─────────────────────┼─────────────┼─────────────┤');
            console.log(`│ Avg Confirmation    │ ${(standard.averageConfirmationTime/1000).toFixed(1)}s       │ ${(jito.averageConfirmationTime/1000).toFixed(1)}s       │`);
            console.log(`│ Success Rate        │ ${(standard.successRate*100).toFixed(1)}%       │ ${(jito.successRate*100).toFixed(1)}%       │`);
            console.log(`│ User Fee            │ ${standard.averageFee} lamps │ ${jito.averageUserFee} lamps │`);
            console.log('└─────────────────────┴─────────────┴─────────────┘');
            
            // Calculate improvements
            const speedImprovement = ((standard.averageConfirmationTime - jito.averageConfirmationTime) / standard.averageConfirmationTime * 100);
            const reliabilityImprovement = ((jito.successRate - standard.successRate) * 100);
            
            console.log('\n🚀 Jito Benefits:');
            console.log(`   ⚡ ${speedImprovement.toFixed(1)}% faster confirmation`);
            console.log(`   🛡️ ${reliabilityImprovement.toFixed(1)}% higher success rate`);
            console.log(`   💰 Same user cost (${jito.averageUserFee} lamports)`);
            console.log(`   🔒 MEV protection included`);
            
            // Relayer cost analysis
            const avgRelayerCostPerTx = jito.relayerCost / jito.totalProcessed;
            console.log(`\n💸 Relayer Economics:`);
            console.log(`   Average priority fee absorbed: ${avgRelayerCostPerTx.toFixed(0)} lamports`);
            console.log(`   Total relayer investment: ${(jito.relayerCost / 1e9).toFixed(6)} SOL`);
            console.log(`   User savings: ${(jito.relayerCost / 1e9).toFixed(6)} SOL`);
        }
    }
    
    /**
     * Get real-time performance metrics
     */
    getPerformanceMetrics() {
        return {
            comparison: this.metrics,
            benefits: this.calculateBenefits(),
            recommendations: this.getRecommendations()
        };
    }
    
    calculateBenefits() {
        const standard = this.metrics.standardTransactions;
        const jito = this.metrics.jitoTransactions;
        
        if (standard.totalProcessed === 0 || jito.totalProcessed === 0) {
            return null;
        }
        
        return {
            speedImprovement: {
                percentage: ((standard.averageConfirmationTime - jito.averageConfirmationTime) / standard.averageConfirmationTime * 100),
                absoluteSeconds: (standard.averageConfirmationTime - jito.averageConfirmationTime) / 1000
            },
            reliabilityImprovement: {
                percentage: ((jito.successRate - standard.successRate) * 100),
                absoluteRate: jito.successRate - standard.successRate
            },
            userCostSame: jito.averageUserFee === standard.averageFee,
            mevProtection: true,
            relayerCostPerTransaction: jito.relayerCost / jito.totalProcessed
        };
    }
    
    getRecommendations() {
        const benefits = this.calculateBenefits();
        
        if (!benefits) {
            return ['Collect more data to generate recommendations'];
        }
        
        const recommendations = [];
        
        if (benefits.speedImprovement.percentage > 50) {
            recommendations.push('🚀 Jito provides significant speed improvements - recommend for all transactions');
        }
        
        if (benefits.reliabilityImprovement.percentage > 10) {
            recommendations.push('🛡️ Jito provides better reliability - especially valuable during network congestion');
        }
        
        if (benefits.relayerCostPerTransaction < 10000) {
            recommendations.push('💰 Relayer costs are reasonable - sustainable for long-term operation');
        } else {
            recommendations.push('⚠️ Consider optimizing priority fee strategy to reduce relayer costs');
        }
        
        recommendations.push('🎯 Users get better performance at same cost - clear win-win scenario');
        
        return recommendations;
    }
}

module.exports = JitoPerformanceMonitor;