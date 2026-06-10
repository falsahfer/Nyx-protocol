/**
 * Unified Relayer Manager
 * Smart routing and management for all three relayer services
 */

import { HeliusRelayerClient } from '../helius-integration/client/HeliusRelayerClient';
import { OctaneClient } from '../octane-integration/client/OctaneClient';
import { JitoClient } from '../jito-integration/client/JitoClient';
import { RelayerFeeProtection } from './RelayerFeeProtection';
import { useState, useEffect } from 'react';

class UnifiedRelayerManager {
    constructor(config = {}) {
        // Initialize all relayer clients
        this.helius = new HeliusRelayerClient(config.heliusUrl || 'http://localhost:3001');
        this.octane = new OctaneClient(config.octaneUrl || 'http://localhost:3002');
        this.jito = new JitoClient(config.jitoUrl || 'http://localhost:3003');
        
        // Initialize fee protection
        this.feeProtection = new RelayerFeeProtection();
        
        // Service health status
        this.serviceHealth = {
            helius: false,
            octane: false,
            jito: false
        };
        
        // User preferences
        this.defaultPreferences = {
            privacy: 'medium',      // low, medium, high
            gasless: false,         // prefer gasless transactions
            mevProtection: 'auto',  // auto, always, never
            maxFee: 0.5,           // maximum fee percentage
            preferredService: null  // null for auto-selection
        };
    }
    
    /**
     * Initialize all services and check health
     */
    async initialize() {
        console.log('🚀 Initializing Unified Relayer Manager...');
        
        // Check health of all services
        await this.checkAllServicesHealth();
        
        console.log('✅ Relayer Manager initialized');
        console.log('📊 Service Status:', this.serviceHealth);
        
        return this.serviceHealth;
    }
    
    /**
     * Check health of all relayer services
     */
    async checkAllServicesHealth() {
        const healthChecks = [
            this.checkServiceHealth('helius', this.helius),
            this.checkServiceHealth('octane', this.octane),
            this.checkServiceHealth('jito', this.jito)
        ];
        
        await Promise.allSettled(healthChecks);
    }
    
    /**
     * Check health of individual service
     */
    async checkServiceHealth(serviceName, client) {
        try {
            const health = await client.checkHealth();
            this.serviceHealth[serviceName] = health.status === 'healthy';
            console.log(`✅ ${serviceName} service: healthy`);
        } catch (error) {
            this.serviceHealth[serviceName] = false;
            console.log(`❌ ${serviceName} service: unavailable`);
        }
    }
    
    /**
     * Smart relayer selection based on transaction and user preferences
     */
    async selectOptimalRelayer(transaction, userPreferences = {}) {
        const prefs = { ...this.defaultPreferences, ...userPreferences };
        
        // Analyze transaction
        const analysis = await this.analyzeTransaction(transaction);
        
        console.log('🧠 Smart Relayer Selection:');
        console.log('   Transaction value:', analysis.value, 'SOL');
        console.log('   User preferences:', prefs);
        
        // Selection logic
        const selection = await this.makeSelectionDecision(analysis, prefs);
        
        console.log('🎯 Selected relayer:', selection.service, 'for', selection.reason);
        
        return selection;
    }
    
    /**
     * Analyze transaction to determine optimal routing
     */
    async analyzeTransaction(transaction) {
        // Estimate transaction value (simplified)
        const value = await this.estimateTransactionValue(transaction);
        
        // Determine transaction type
        const type = this.determineTransactionType(transaction);
        
        // Check if MEV protection would be beneficial
        const mevRisk = this.assessMevRisk(value, type);
        
        return {
            value,
            type,
            mevRisk,
            size: value > 10 ? 'large' : value > 1 ? 'medium' : 'small'
        };
    }
    
    /**
     * Make intelligent relayer selection decision
     */
    async makeSelectionDecision(analysis, preferences) {
        // Force specific service if user prefers it
        if (preferences.preferredService && this.serviceHealth[preferences.preferredService]) {
            return {
                service: preferences.preferredService,
                client: this[preferences.preferredService],
                reason: 'User preference',
                tier: this.getDefaultTier(preferences.preferredService, analysis)
            };
        }
        
        // Gasless preference
        if (preferences.gasless && this.serviceHealth.octane) {
            return {
                service: 'octane',
                client: this.octane,
                reason: 'User prefers gasless transactions',
                paymentToken: 'USDC'
            };
        }
        
        // High-value transactions -> MEV protection
        if (analysis.value > 5.0 && this.serviceHealth.jito) {
            return {
                service: 'jito',
                client: this.jito,
                reason: 'High-value transaction needs MEV protection',
                tier: analysis.value > 50 ? 'enterprise' : 'premium'
            };
        }
        
        // High MEV risk -> MEV protection
        if (analysis.mevRisk === 'high' && preferences.mevProtection !== 'never' && this.serviceHealth.jito) {
            return {
                service: 'jito',
                client: this.jito,
                reason: 'High MEV risk detected',
                tier: 'standard'
            };
        }
        
        // Privacy preference -> Helius
        if (preferences.privacy === 'high' && this.serviceHealth.helius) {
            return {
                service: 'helius',
                client: this.helius,
                reason: 'High privacy preference'
            };
        }
        
        // Default fallback logic
        const availableServices = Object.entries(this.serviceHealth)
            .filter(([_, healthy]) => healthy)
            .map(([service]) => service);
        
        if (availableServices.length === 0) {
            throw new Error('No relayer services available');
        }
        
        // Prefer Jito for medium+ transactions, Helius for small
        const defaultService = analysis.value > 1.0 && availableServices.includes('jito') 
            ? 'jito' 
            : availableServices.includes('helius') 
                ? 'helius' 
                : availableServices[0];
        
        return {
            service: defaultService,
            client: this[defaultService],
            reason: 'Default selection based on transaction size',
            tier: this.getDefaultTier(defaultService, analysis)
        };
    }
    
    /**
     * Process transaction with optimal relayer
     */
    async processTransaction(transaction, userPreferences = {}) {
        try {
            // Select optimal relayer
            const selection = await this.selectOptimalRelayer(transaction, userPreferences);
            
            // Get cost estimate
            const estimate = await this.getTransactionEstimate(selection, transaction);
            
            // Validate fees
            await this.validateTransactionFees(estimate);
            
            // Process transaction
            const result = await this.executeTransaction(selection, transaction, estimate);
            
            return {
                ...result,
                relayerUsed: selection.service,
                reason: selection.reason,
                estimate
            };
            
        } catch (error) {
            console.error('Transaction processing failed:', error);
            throw error;
        }
    }
    
    /**
     * Get transaction cost estimate from selected relayer
     */
    async getTransactionEstimate(selection, transaction) {
        const { service, client, tier, paymentToken } = selection;
        
        switch (service) {
            case 'helius':
                // Helius doesn't have cost estimation, use default
                return {
                    service: 'helius',
                    userFee: 5000, // Standard Solana fee
                    relayerFee: 0,  // No additional fee for basic privacy
                    totalFee: 5000,
                    privacy: true,
                    mevProtection: false
                };
                
            case 'octane':
                return await client.estimateTransactionCost(transaction, paymentToken || 'USDC');
                
            case 'jito':
                return await client.estimateTransactionCost(transaction, tier);
                
            default:
                throw new Error(`Unknown service: ${service}`);
        }
    }
    
    /**
     * Validate transaction fees against protection limits
     */
    async validateTransactionFees(estimate) {
        const transactionAmount = estimate.transactionValue || 1000000000; // 1 SOL default
        const relayerFee = estimate.relayerFee || estimate.serviceFee || 0;
        
        if (relayerFee > 0) {
            this.feeProtection.validateRelayerFee(
                transactionAmount,
                relayerFee,
                estimate.relayerPublicKey || 'unknown'
            );
        }
    }
    
    /**
     * Execute transaction with selected relayer
     */
    async executeTransaction(selection, transaction, estimate) {
        const { service, client, tier, paymentToken } = selection;
        
        switch (service) {
            case 'helius':
                return await client.relayTransaction(transaction);
                
            case 'octane':
                // For Octane, we need to prepare fee payment
                const feePayment = await this.prepareFeePayment(estimate, paymentToken);
                return await client.processGaslessTransaction(transaction, feePayment);
                
            case 'jito':
                return await client.processMevProtectedTransaction(transaction, { preferredTier: tier });
                
            default:
                throw new Error(`Unknown service: ${service}`);
        }
    }
    
    /**
     * Get comprehensive status of all services
     */
    async getServicesStatus() {
        await this.checkAllServicesHealth();
        
        const status = {
            overall: Object.values(this.serviceHealth).some(h => h) ? 'operational' : 'down',
            services: {
                helius: {
                    healthy: this.serviceHealth.helius,
                    features: ['Privacy Enhancement', 'Transaction Obfuscation'],
                    fees: 'Standard Solana fees only'
                },
                octane: {
                    healthy: this.serviceHealth.octane,
                    features: ['Gasless Transactions', 'Token Fee Payment'],
                    fees: 'Pay with USDC/USDT'
                },
                jito: {
                    healthy: this.serviceHealth.jito,
                    features: ['MEV Protection', 'Priority Execution', 'Tiered Pricing'],
                    fees: '0% to 0.5% service fee'
                }
            },
            recommendations: this.getServiceRecommendations()
        };
        
        return status;
    }
    
    /**
     * Get service recommendations based on current conditions
     */
    getServiceRecommendations() {
        const recommendations = [];
        
        if (this.serviceHealth.helius) {
            recommendations.push({
                service: 'helius',
                useCase: 'Privacy-focused transactions',
                benefits: ['Enhanced privacy', 'Transaction obfuscation', 'No extra fees']
            });
        }
        
        if (this.serviceHealth.octane) {
            recommendations.push({
                service: 'octane',
                useCase: 'Users without SOL',
                benefits: ['No SOL required', 'Pay with stablecoins', 'Better onboarding']
            });
        }
        
        if (this.serviceHealth.jito) {
            recommendations.push({
                service: 'jito',
                useCase: 'High-value transactions',
                benefits: ['MEV protection', 'Priority execution', 'Tiered pricing']
            });
        }
        
        return recommendations;
    }
    
    // Helper methods
    async estimateTransactionValue(transaction) {
        // Simplified transaction value estimation
        // In a real implementation, this would analyze the transaction instructions
        return 1.0; // Default 1 SOL
    }
    
    determineTransactionType(transaction) {
        // Analyze transaction instructions to determine type
        return 'transfer'; // Simplified
    }
    
    assessMevRisk(value, type) {
        // Assess MEV risk based on value and type
        if (value > 10) return 'high';
        if (value > 1) return 'medium';
        return 'low';
    }
    
    getDefaultTier(service, analysis) {
        if (service !== 'jito') return null;
        
        if (analysis.value > 50) return 'enterprise';
        if (analysis.value > 10) return 'premium';
        if (analysis.value > 1) return 'standard';
        return 'basic';
    }
    
    async prepareFeePayment(estimate, paymentToken) {
        // Prepare fee payment structure for Octane
        // This would need to be implemented based on user's wallet and token accounts
        return {
            tokenMint: paymentToken === 'USDC' ? 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' : 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
            amount: estimate.totalFee,
            userTokenAccount: 'user_token_account_address',
            userAuthority: 'user_wallet_address'
        };
    }
}

// React Hook for Unified Relayer Management
const useRelayerManager = (config = {}) => {
    const [manager] = useState(() => new UnifiedRelayerManager(config));
    const [servicesStatus, setServicesStatus] = useState(null);
    const [loading, setLoading] = useState(false);
    
    useEffect(() => {
        const initialize = async () => {
            try {
                setLoading(true);
                await manager.initialize();
                const status = await manager.getServicesStatus();
                setServicesStatus(status);
            } catch (error) {
                console.error('Failed to initialize relayer manager:', error);
            } finally {
                setLoading(false);
            }
        };
        
        initialize();
        
        // Update status every 60 seconds
        const interval = setInterval(async () => {
            try {
                const status = await manager.getServicesStatus();
                setServicesStatus(status);
            } catch (error) {
                console.error('Failed to update services status:', error);
            }
        }, 60000);
        
        return () => clearInterval(interval);
    }, [manager]);
    
    const processTransactionSmart = async (transaction, preferences = {}) => {
        try {
            setLoading(true);
            return await manager.processTransaction(transaction, preferences);
        } catch (error) {
            console.error('Smart transaction processing failed:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    };
    
    return {
        manager,
        servicesStatus,
        loading,
        processTransactionSmart
    };
};

export {
    UnifiedRelayerManager,
    useRelayerManager
};