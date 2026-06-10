import React, { createContext, useContext, useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import toast from 'react-hot-toast';

// Import your existing relayer utilities
import { UnifiedRelayerManager } from '../utils/UnifiedRelayerManager';
import { RelayerFeeProtection } from '../utils/RelayerFeeProtection';

const RelayerContext = createContext();

export const useRelayer = () => {
  const context = useContext(RelayerContext);
  if (!context) {
    throw new Error('useRelayer must be used within a RelayerProvider');
  }
  return context;
};

export const RelayerProvider = ({ children }) => {
  const wallet = useWallet();
  
  const [relayerManager, setRelayerManager] = useState(null);
  const [feeProtection, setFeeProtection] = useState(null);
  const [servicesStatus, setServicesStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // User preferences for relayer selection
  const [userPreferences, setUserPreferences] = useState({
    privacy: 'medium',
    gasless: false,
    mevProtection: 'auto',
    maxFee: 0.5,
    preferredService: null,
  });

  // Initialize relayer manager
  useEffect(() => {
    initializeRelayers();
  }, []);

  // Update services status periodically
  useEffect(() => {
    if (relayerManager) {
      const interval = setInterval(updateServicesStatus, 60000); // Every minute
      return () => clearInterval(interval);
    }
  }, [relayerManager]);

  const initializeRelayers = async () => {
    try {
      setLoading(true);
      
      // Initialize relayer manager with configuration
      const config = {
        heliusUrl: process.env.REACT_APP_HELIUS_RELAYER_URL || 'http://localhost:3001',
        octaneUrl: process.env.REACT_APP_OCTANE_RELAYER_URL || 'http://localhost:3002',
        jitoUrl: process.env.REACT_APP_JITO_RELAYER_URL || 'http://localhost:3003',
      };
      
      const manager = new UnifiedRelayerManager(config);
      await manager.initialize();
      
      setRelayerManager(manager);
      
      // Initialize fee protection
      const protection = new RelayerFeeProtection();
      setFeeProtection(protection);
      
      // Get initial services status
      const status = await manager.getServicesStatus();
      setServicesStatus(status);
      
      setInitialized(true);
      toast.success('Relayer services initialized');
      
    } catch (error) {
      console.error('Failed to initialize relayers:', error);
      toast.error('Failed to initialize relayer services');
    } finally {
      setLoading(false);
    }
  };

  const updateServicesStatus = async () => {
    if (!relayerManager) return;
    
    try {
      const status = await relayerManager.getServicesStatus();
      setServicesStatus(status);
    } catch (error) {
      console.error('Failed to update services status:', error);
    }
  };

  const processTransactionWithRelayer = async (transaction, customPreferences = {}) => {
    if (!relayerManager || !wallet.connected) {
      throw new Error('Relayer not initialized or wallet not connected');
    }

    try {
      setLoading(true);
      
      const preferences = { ...userPreferences, ...customPreferences };
      
      // Process transaction with smart relayer selection
      const result = await relayerManager.processTransaction(transaction, preferences);
      
      toast.success(`Transaction processed via ${result.relayerUsed}`);
      return result;
      
    } catch (error) {
      console.error('Relayer transaction failed:', error);
      toast.error(`Relayer transaction failed: ${error.message}`);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getTransactionEstimate = async (transaction, service = null) => {
    if (!relayerManager) {
      throw new Error('Relayer not initialized');
    }

    try {
      let selection;
      
      if (service) {
        // Manual service selection
        selection = {
          service,
          client: relayerManager[service],
          reason: 'Manual selection',
        };
      } else {
        // Smart selection
        selection = await relayerManager.selectOptimalRelayer(transaction, userPreferences);
      }
      
      const estimate = await relayerManager.getTransactionEstimate(selection, transaction);
      
      return {
        ...estimate,
        selectedService: selection.service,
        reason: selection.reason,
      };
      
    } catch (error) {
      console.error('Failed to get transaction estimate:', error);
      throw error;
    }
  };

  const validateTransactionFees = async (transactionAmount, relayerFee, relayerPubkey) => {
    if (!feeProtection) {
      throw new Error('Fee protection not initialized');
    }

    try {
      return feeProtection.validateRelayerFee(transactionAmount, relayerFee, relayerPubkey);
    } catch (error) {
      console.error('Fee validation failed:', error);
      throw error;
    }
  };

  const getFeeBreakdown = (transactionAmount, protocolFee, relayerFee, relayerPubkey) => {
    if (!feeProtection) {
      throw new Error('Fee protection not initialized');
    }

    return feeProtection.getFeeBreakdown(transactionAmount, protocolFee, relayerFee, relayerPubkey);
  };

  const updateUserPreferences = (newPreferences) => {
    setUserPreferences(prev => ({ ...prev, ...newPreferences }));
    
    // Save to localStorage
    localStorage.setItem('relayerPreferences', JSON.stringify({
      ...userPreferences,
      ...newPreferences,
    }));
  };

  // Load preferences from localStorage on mount
  useEffect(() => {
    const savedPreferences = localStorage.getItem('relayerPreferences');
    if (savedPreferences) {
      try {
        const parsed = JSON.parse(savedPreferences);
        setUserPreferences(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error('Failed to load saved preferences:', error);
      }
    }
  }, []);

  const getServiceRecommendation = async (transaction) => {
    if (!relayerManager) return null;
    
    try {
      const selection = await relayerManager.selectOptimalRelayer(transaction, userPreferences);
      return selection;
    } catch (error) {
      console.error('Failed to get service recommendation:', error);
      return null;
    }
  };

  const checkServiceHealth = async (serviceName) => {
    if (!relayerManager) return false;
    
    try {
      await relayerManager.checkServiceHealth(serviceName, relayerManager[serviceName]);
      return relayerManager.serviceHealth[serviceName];
    } catch (error) {
      console.error(`Failed to check ${serviceName} health:`, error);
      return false;
    }
  };

  const getRelayerStats = async () => {
    if (!relayerManager) return null;

    try {
      await relayerManager.checkAllServicesHealth();
      const health = relayerManager.serviceHealth;
      const healthyCount = Object.values(health).filter(Boolean).length;
      const totalCount = Object.keys(health).length;
      return {
        totalTransactions: 0,
        successRate: totalCount > 0 ? Math.round((healthyCount / totalCount) * 100) : 0,
        avgProcessingTime: null,
        totalFeesSaved: 0,
        servicesHealthy: healthyCount,
        servicesTotal: totalCount,
        serviceHealth: { ...health },
      };
    } catch (error) {
      console.error('Failed to get relayer stats:', error);
      return null;
    }
  };

  const value = {
    // State
    relayerManager,
    feeProtection,
    servicesStatus,
    userPreferences,
    loading,
    initialized,
    
    // Methods
    processTransactionWithRelayer,
    getTransactionEstimate,
    validateTransactionFees,
    getFeeBreakdown,
    updateUserPreferences,
    getServiceRecommendation,
    checkServiceHealth,
    getRelayerStats,
    updateServicesStatus,
    
    // Utils
    maxRelayerFeeBp: feeProtection?.MAX_RELAYER_FEE_BP || 50,
  };

  return (
    <RelayerContext.Provider value={value}>
      {children}
    </RelayerContext.Provider>
  );
};