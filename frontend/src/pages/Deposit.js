import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import toast from 'react-hot-toast';
import {
  ArrowDownIcon,
  ShieldCheckIcon,
  BoltIcon,
  SparklesIcon,
  CpuChipIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CurrencyDollarIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';

// Import components
import { RelayerSelector } from '../components/RelayerComponents';
import USDCDepositComponent from '../components/USDCDepositComponent';

const Deposit = () => {
  const [searchParams] = useSearchParams();
  const { connected } = useWallet();
  const { deposit, userAccount, loading: programLoading } = useProgram();
  const { 
    processTransactionWithRelayer, 
    getTransactionEstimate, 
    userPreferences,
    updateUserPreferences,
    servicesStatus 
  } = useRelayer();

  const [selectedAsset, setSelectedAsset] = useState('SOL');
  const [amount, setAmount] = useState('');
  const [selectedMode, setSelectedMode] = useState('smart');
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Get mode from URL params
  const urlMode = searchParams.get('mode');
  const urlAsset = searchParams.get('asset');

  useEffect(() => {
    if (urlAsset && ['SOL', 'USDC'].includes(urlAsset.toUpperCase())) {
      setSelectedAsset(urlAsset.toUpperCase());
    }
    
    if (urlMode) {
      setSelectedMode(urlMode);
      
      // Update preferences based on URL mode
      switch (urlMode) {
        case 'privacy':
          updateUserPreferences({ privacy: 'high', preferredService: 'helius' });
          break;
        case 'gasless':
          updateUserPreferences({ gasless: true, preferredService: 'octane' });
          break;
        case 'mev':
          updateUserPreferences({ mevProtection: 'always', preferredService: 'jito' });
          break;
        case 'smart':
          updateUserPreferences({ preferredService: null });
          break;
      }
    }
  }, [urlMode, urlAsset, updateUserPreferences]);

  // Update estimate when amount or mode changes (SOL only)
  useEffect(() => {
    if (selectedAsset === 'SOL' && amount && parseFloat(amount) > 0) {
      updateEstimate();
    } else {
      setEstimate(null);
    }
  }, [amount, selectedMode, userPreferences, selectedAsset]);

  const updateEstimate = async () => {
    try {
      if (!amount || parseFloat(amount) <= 0) return;

      // Create mock transaction for estimation
      const mockTransaction = {
        type: 'deposit',
        amount: parseFloat(amount),
        user: userAccount?.publicKey,
      };

      const est = await getTransactionEstimate(mockTransaction);
      setEstimate(est);
    } catch (error) {
      console.error('Failed to get estimate:', error);
    }
  };

  const handleSOLDeposit = async () => {
    if (!connected) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (parseFloat(amount) > (userAccount?.balanceSOL || 0)) {
      toast.error('Insufficient balance');
      return;
    }

    try {
      setLoading(true);

      const depositAmount = parseFloat(amount);

      if (selectedMode === 'standard') {
        // Standard deposit without relayer
        await deposit(depositAmount);
        toast.success(`Successfully deposited ${depositAmount} SOL`);
      } else {
        // Deposit with relayer
        const mockTransaction = {
          type: 'deposit',
          amount: depositAmount,
          user: userAccount?.publicKey,
        };

        const result = await processTransactionWithRelayer(mockTransaction);
        toast.success(`Successfully deposited ${depositAmount} SOL via ${result.relayerUsed}`);
      }

      setAmount('');
      setEstimate(null);

    } catch (error) {
      console.error('Deposit failed:', error);
      toast.error(`Deposit failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const depositModes = [
    {
      id: 'smart',
      title: 'Smart Mode',
      description: 'Auto-select best relayer',
      icon: CpuChipIcon,
      color: 'from-purple-500 to-blue-500',
      features: ['Automatic optimization', 'Best fees', 'Intelligent routing'],
    },
    {
      id: 'privacy',
      title: 'Privacy Enhanced',
      description: 'Maximum privacy with Helius',
      icon: ShieldCheckIcon,
      color: 'from-purple-500 to-violet-500',
      features: ['Transaction obfuscation', 'Enhanced privacy', 'Standard fees'],
    },
    {
      id: 'gasless',
      title: 'Gasless',
      description: 'Pay fees with USDC',
      icon: BoltIcon,
      color: 'from-yellow-500 to-orange-500',
      features: ['No SOL required', 'Pay with tokens', 'Better onboarding'],
    },
    {
      id: 'mev',
      title: 'MEV Protected',
      description: 'Jito MEV protection',
      icon: SparklesIcon,
      color: 'from-green-500 to-emerald-500',
      features: ['MEV protection', 'Priority execution', 'Large transactions'],
    },
    {
      id: 'standard',
      title: 'Standard',
      description: 'Direct deposit',
      icon: ArrowDownIcon,
      color: 'from-gray-500 to-gray-600',
      features: ['Direct to program', 'Lowest fees', 'No relayer'],
    },
  ];

  const assets = [
    {
      id: 'SOL',
      name: 'Solana',
      symbol: 'SOL',
      icon: Squares2X2Icon,
      color: 'from-purple-500 to-blue-500',
      description: 'Native Solana token',
    },
    {
      id: 'USDC',
      name: 'USD Coin',
      symbol: 'USDC',
      icon: CurrencyDollarIcon,
      color: 'from-green-500 to-emerald-500',
      description: 'Stablecoin pegged to USD',
    },
  ];

  if (!connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <ArrowDownIcon className="w-16 h-16 text-gray-600 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Deposit Assets</h1>
        <p className="text-gray-400 mb-6">Connect your wallet to start depositing</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Deposit Assets</h1>
        <p className="text-gray-400">
          Add SOL or USDC to your private vault with advanced relayer options
        </p>
      </div>

      {/* Asset Selection */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Select Asset</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assets.map((asset) => {
            const Icon = asset.icon;
            const isSelected = selectedAsset === asset.id;
            
            return (
              <button
                key={asset.id}
                onClick={() => {
                  setSelectedAsset(asset.id);
                  setAmount(''); // Reset amount when switching assets
                  setEstimate(null);
                }}
                className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                  isSelected
                    ? 'border-purple-500 bg-purple-500/10'
                    : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${asset.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-white font-medium">{asset.name}</h4>
                    <p className="text-gray-400 text-sm">{asset.description}</p>
                    <span className="text-purple-400 text-sm font-medium">{asset.symbol}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Asset-specific deposit components */}
      {selectedAsset === 'USDC' ? (
        <USDCDepositComponent
          onSuccess={(result) => {
            toast.success(`Successfully deposited ${result.amount} USDC`);
          }}
          onError={(error) => {
            toast.error(`Deposit failed: ${error.message}`);
          }}
        />
      ) : (
        /* SOL Deposit Component */
        <div className="space-y-8">
          {/* Balance Info */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Available Balance</p>
                <p className="text-2xl font-bold text-white">
                  {userAccount?.balanceSOL?.toFixed(4) || '0.0000'} SOL
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Vault Balance</p>
                <p className="text-xl font-semibold text-purple-400">
                  0.0000 SOL
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Deposit Form */}
            <div className="space-y-6">
              {/* Deposit Mode Selection */}
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">Deposit Mode</h3>
                <div className="grid grid-cols-1 gap-3">
                  {depositModes.map((mode) => {
                    const Icon = mode.icon;
                    const isSelected = selectedMode === mode.id;
                    
                    return (
                      <button
                        key={mode.id}
                        onClick={() => setSelectedMode(mode.id)}
                        className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                          isSelected
                            ? 'border-purple-500 bg-purple-500/10'
                            : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                        }`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${mode.color} flex items-center justify-center`}>
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-white font-medium">{mode.title}</h4>
                            <p className="text-gray-400 text-sm mb-2">{mode.description}</p>
                            <div className="flex flex-wrap gap-1">
                              {mode.features.map((feature, index) => (
                                <span
                                  key={index}
                                  className="text-xs px-2 py-1 bg-gray-700/50 rounded text-gray-300"
                                >
                                  {feature}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Amount Input */}
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">Amount</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-400 text-sm mb-2">
                      Amount to Deposit (SOL)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.0"
                        step="0.001"
                        min="0"
                        max={userAccount?.balanceSOL || 0}
                        className="input-field w-full pr-16"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        SOL
                      </div>
                    </div>
                  </div>

                  {/* Quick Amount Buttons */}
                  <div className="flex space-x-2">
                    {['0.1', '0.5', '1.0', 'Max'].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => {
                          if (preset === 'Max') {
                            const maxAmount = Math.max(0, (userAccount?.balanceSOL || 0) - 0.01); // Leave some for fees
                            setAmount(maxAmount.toString());
                          } else {
                            setAmount(preset);
                          }
                        }}
                        className="btn-secondary text-sm py-2 px-3"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Advanced Options */}
              <div className="card">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <h3 className="text-lg font-semibold text-white">Advanced Options</h3>
                  <span className="text-gray-400">
                    {showAdvanced ? '−' : '+'}
                  </span>
                </button>
                
                {showAdvanced && (
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    {selectedMode !== 'standard' && (
                      <RelayerSelector
                        transaction={{
                          type: 'deposit',
                          amount: parseFloat(amount) || 0,
                        }}
                        onSuccess={(result) => {
                          toast.success(`Transaction successful: ${result.signature}`);
                        }}
                        onError={(error) => {
                          toast.error(`Transaction failed: ${error.message}`);
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Transaction Preview */}
            <div className="space-y-6">
              {/* Transaction Preview */}
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">Transaction Preview</h3>
                
                {estimate ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Deposit Amount</span>
                      <span className="text-white font-medium">{amount} SOL</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-400">Selected Service</span>
                      <span className="text-purple-400 capitalize">
                        {estimate.selectedService || selectedMode}
                      </span>
                    </div>
                    
                    {estimate.userFee && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Network Fee</span>
                        <span className="text-white">{(estimate.userFee / 1e9).toFixed(6)} SOL</span>
                      </div>
                    )}
                    
                    {estimate.serviceFee && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Service Fee</span>
                        <span className="text-white">{(estimate.serviceFee / 1e9).toFixed(6)} SOL</span>
                      </div>
                    )}
                    
                    <div className="border-t border-gray-700 pt-3">
                      <div className="flex justify-between">
                        <span className="text-white font-medium">Total Cost</span>
                        <span className="text-white font-bold">
                          {((estimate.totalFee || 0) / 1e9).toFixed(6)} SOL
                        </span>
                      </div>
                    </div>
                    
                    {estimate.reason && (
                      <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                        <div className="flex items-start space-x-2">
                          <InformationCircleIcon className="w-5 h-5 text-purple-400 mt-0.5" />
                          <div>
                            <p className="text-purple-400 text-sm font-medium">Why this service?</p>
                            <p className="text-gray-300 text-sm">{estimate.reason}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400">Enter an amount to see transaction preview</p>
                  </div>
                )}
              </div>

              {/* Warnings */}
              {amount && parseFloat(amount) > (userAccount?.balanceSOL || 0) && (
                <div className="card border-red-500/20 bg-red-500/5">
                  <div className="flex items-start space-x-2">
                    <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mt-0.5" />
                    <div>
                      <p className="text-red-400 font-medium">Insufficient Balance</p>
                      <p className="text-gray-300 text-sm">
                        You don't have enough SOL for this transaction.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Service Status */}
              {servicesStatus && selectedMode !== 'standard' && (
                <div className="card">
                  <h3 className="text-lg font-semibold text-white mb-4">Service Status</h3>
                  <div className="space-y-2">
                    {Object.entries(servicesStatus.services).map(([name, service]) => (
                      <div key={name} className="flex items-center justify-between">
                        <span className="text-gray-400 capitalize">{name}</span>
                        <div className="flex items-center space-x-2">
                          <div className={`w-2 h-2 rounded-full ${service.healthy ? 'bg-green-400' : 'bg-red-400'}`}></div>
                          <span className={`text-sm ${service.healthy ? 'text-green-400' : 'text-red-400'}`}>
                            {service.healthy ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Deposit Button */}
              <button
                onClick={handleSOLDeposit}
                disabled={
                  loading || 
                  programLoading || 
                  !amount || 
                  parseFloat(amount) <= 0 || 
                  parseFloat(amount) > (userAccount?.balanceSOL || 0)
                }
                className="btn-primary w-full py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="loading-spinner"></div>
                    <span>Processing...</span>
                  </div>
                ) : (
                  `Deposit ${amount || '0'} SOL`
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Deposit;