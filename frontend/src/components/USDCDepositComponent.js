/**
 * USDC Deposit Component
 * Specialized component for USDC token deposits with privacy features
 */

import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import USDCIntegration from '../utils/USDCIntegration';
import toast from 'react-hot-toast';
import {
  CurrencyDollarIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  CogIcon
} from '@heroicons/react/24/outline';

const USDCDepositComponent = ({ onSuccess, onError }) => {
  const { connected, publicKey } = useWallet();
  const { connection, depositToken, loading: programLoading } = useProgram();
  const { processTransactionWithRelayer, getTransactionEstimate } = useRelayer();
  
  const [usdcIntegration] = useState(() => new USDCIntegration(connection, 'devnet'));
  const [amount, setAmount] = useState('');
  const [usdcBalance, setUSDCBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedMode, setSelectedMode] = useState('standard');
  const [mintInfo, setMintInfo] = useState(null);

  // Load USDC balance and mint info on wallet connection
  useEffect(() => {
    if (connected && publicKey) {
      loadUSDCData();
    } else {
      setUSDCBalance(null);
      setMintInfo(null);
    }
  }, [connected, publicKey]);

  // Update estimate when amount changes
  useEffect(() => {
    if (amount && parseFloat(amount) > 0) {
      updateEstimate();
    } else {
      setEstimate(null);
    }
  }, [amount, selectedMode]);

  // Validate amount on change
  useEffect(() => {
    if (amount) {
      const validation = usdcIntegration.validateUSDCAmount(amount);
      setValidationErrors(validation.errors);
    } else {
      setValidationErrors([]);
    }
  }, [amount]);

  const loadUSDCData = async () => {
    try {
      setLoading(true);
      
      // Load USDC balance
      const balance = await usdcIntegration.getUserUSDCBalance(publicKey);
      setUSDCBalance(balance);
      
      // Load mint info
      const mint = await usdcIntegration.getUSDCMintInfo();
      setMintInfo(mint);
      
    } catch (error) {
      console.error('Failed to load USDC data:', error);
      toast.error('Failed to load USDC information');
    } finally {
      setLoading(false);
    }
  };

  const updateEstimate = async () => {
    try {
      if (!amount || parseFloat(amount) <= 0) return;

      const depositAmount = parseFloat(amount);
      
      // Check balance
      const balanceCheck = await usdcIntegration.checkSufficientBalance(publicKey, depositAmount);
      
      // Get transaction fee estimate
      const feeEstimate = await usdcIntegration.estimateUSDCTransactionFee(
        publicKey,
        depositAmount,
        !usdcBalance?.accountExists
      );

      // Get relayer estimate if using relayer
      let relayerEstimate = null;
      if (selectedMode !== 'standard') {
        const mockTransaction = {
          type: 'deposit_token',
          token: 'USDC',
          amount: depositAmount,
          user: publicKey,
        };
        relayerEstimate = await getTransactionEstimate(mockTransaction);
      }

      setEstimate({
        amount: depositAmount,
        amountFormatted: usdcIntegration.formatUSDC(depositAmount),
        sufficientBalance: balanceCheck.sufficient,
        balanceCheck,
        feeEstimate,
        relayerEstimate,
        needsAccountCreation: !usdcBalance?.accountExists,
        selectedMode
      });

    } catch (error) {
      console.error('Failed to update estimate:', error);
    }
  };

  const handleDeposit = async () => {
    if (!connected) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (validationErrors.length > 0) {
      toast.error('Please fix validation errors');
      return;
    }

    if (!estimate?.sufficientBalance) {
      toast.error('Insufficient USDC balance');
      return;
    }

    try {
      setLoading(true);

      const depositAmount = parseFloat(amount);
      
      if (selectedMode === 'standard') {
        // Standard deposit without relayer
        await depositToken('USDC', depositAmount);
        toast.success(`Successfully deposited ${usdcIntegration.formatUSDC(depositAmount)}`);
      } else {
        // Deposit with relayer
        const transaction = {
          type: 'deposit_token',
          token: 'USDC',
          amount: depositAmount,
          user: publicKey,
        };

        const result = await processTransactionWithRelayer(transaction);
        toast.success(`Successfully deposited ${usdcIntegration.formatUSDC(depositAmount)} via ${result.relayerUsed}`);
      }

      // Reset form
      setAmount('');
      setEstimate(null);
      
      // Reload balance
      await loadUSDCData();
      
      // Call success callback
      if (onSuccess) {
        onSuccess({
          amount: depositAmount,
          token: 'USDC',
          mode: selectedMode
        });
      }

    } catch (error) {
      console.error('USDC deposit failed:', error);
      toast.error(`Deposit failed: ${error.message}`);
      
      if (onError) {
        onError(error);
      }
    } finally {
      setLoading(false);
    }
  };

  const depositModes = [
    {
      id: 'standard',
      title: 'Standard',
      description: 'Direct USDC deposit',
      icon: CurrencyDollarIcon,
      color: 'from-green-500 to-emerald-500',
      features: ['Direct deposit', 'Lowest fees', 'No relayer'],
    },
    {
      id: 'privacy',
      title: 'Privacy Enhanced',
      description: 'Private USDC deposit',
      icon: ShieldCheckIcon,
      color: 'from-purple-500 to-violet-500',
      features: ['Enhanced privacy', 'Transaction obfuscation', 'Helius relayer'],
    },
    {
      id: 'gasless',
      title: 'Gasless',
      description: 'Pay fees with USDC',
      icon: CogIcon,
      color: 'from-blue-500 to-cyan-500',
      features: ['No SOL required', 'Pay fees with USDC', 'Octane relayer'],
    },
  ];

  if (!connected) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <CurrencyDollarIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">USDC Deposits</h3>
          <p className="text-gray-400 mb-4">Connect your wallet to deposit USDC</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
            <CurrencyDollarIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white">USDC Deposit</h3>
            <p className="text-gray-400">Deposit USDC tokens for privacy-enhanced pUSDC</p>
          </div>
        </div>

        {/* USDC Balance Info */}
        {usdcBalance && (
          <div className="bg-gray-800/50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">USDC Balance</p>
                <p className="text-2xl font-bold text-green-400">
                  {usdcBalance.balanceFormatted}
                </p>
                {!usdcBalance.accountExists && (
                  <p className="text-yellow-400 text-sm mt-1">
                    ⚠️ USDC account will be created
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-gray-400 text-sm">Vault Balance</p>
                <p className="text-xl font-semibold text-purple-400">
                  $0.00 pUSDC
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Mint Info */}
        {mintInfo && (
          <div className="bg-gray-800/30 rounded-lg p-3 mb-4">
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              <InformationCircleIcon className="w-4 h-4" />
              <span>USDC Mint: {mintInfo.address.slice(0, 8)}...{mintInfo.address.slice(-8)}</span>
              <span>•</span>
              <span>Decimals: {mintInfo.decimals}</span>
            </div>
          </div>
        )}
      </div>

      {/* Deposit Mode Selection */}
      <div className="card">
        <h4 className="text-lg font-semibold text-white mb-4">Deposit Mode</h4>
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
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${mode.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h5 className="text-white font-medium">{mode.title}</h5>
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
        <h4 className="text-lg font-semibold text-white mb-4">Amount</h4>
        
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">
              Amount to Deposit (USDC)
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                max={usdcBalance?.balance ? usdcIntegration.fromUSDCLamports(usdcBalance.balance) : undefined}
                className={`input-field w-full pr-16 ${
                  validationErrors.length > 0 ? 'border-red-500' : ''
                }`}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                USDC
              </div>
            </div>
            
            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <div className="mt-2 space-y-1">
                {validationErrors.map((error, index) => (
                  <p key={index} className="text-red-400 text-sm flex items-center space-x-1">
                    <ExclamationTriangleIcon className="w-4 h-4" />
                    <span>{error}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Quick Amount Buttons */}
          {usdcBalance?.balance && (
            <div className="flex space-x-2">
              {['10', '50', '100', 'Max'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    if (preset === 'Max') {
                      const maxAmount = usdcIntegration.fromUSDCLamports(usdcBalance.balance);
                      setAmount(maxAmount.toString());
                    } else {
                      setAmount(preset);
                    }
                  }}
                  className="btn-secondary text-sm py-2 px-3"
                >
                  {preset === 'Max' ? 'Max' : `$${preset}`}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transaction Preview */}
      {estimate && (
        <div className="card">
          <h4 className="text-lg font-semibold text-white mb-4">Transaction Preview</h4>
          
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Deposit Amount</span>
              <span className="text-white font-medium">{estimate.amountFormatted}</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-400">You'll Receive</span>
              <span className="text-purple-400 font-medium">{estimate.amountFormatted} pUSDC</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-400">Mode</span>
              <span className="text-green-400 capitalize">{estimate.selectedMode}</span>
            </div>
            
            {estimate.needsAccountCreation && (
              <div className="flex justify-between">
                <span className="text-gray-400">Account Creation</span>
                <span className="text-yellow-400">Required</span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-gray-400">Network Fee</span>
              <span className="text-white">{estimate.feeEstimate.totalFeeSOL.toFixed(6)} SOL</span>
            </div>
            
            {estimate.relayerEstimate && (
              <div className="flex justify-between">
                <span className="text-gray-400">Relayer Fee</span>
                <span className="text-white">
                  {((estimate.relayerEstimate.serviceFee || 0) / 1e9).toFixed(6)} SOL
                </span>
              </div>
            )}
            
            {!estimate.sufficientBalance && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <div className="flex items-start space-x-2">
                  <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mt-0.5" />
                  <div>
                    <p className="text-red-400 font-medium">Insufficient Balance</p>
                    <p className="text-gray-300 text-sm">
                      Required: {estimate.balanceCheck.requiredAmountFormatted}<br/>
                      Available: {estimate.balanceCheck.currentBalanceFormatted}<br/>
                      Shortfall: {estimate.balanceCheck.shortfallFormatted}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deposit Button */}
      <button
        onClick={handleDeposit}
        disabled={
          loading || 
          programLoading || 
          !amount || 
          parseFloat(amount) <= 0 || 
          validationErrors.length > 0 ||
          !estimate?.sufficientBalance
        }
        className="btn-primary w-full py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? (
          <div className="flex items-center justify-center space-x-2">
            <div className="loading-spinner"></div>
            <span>Processing...</span>
          </div>
        ) : (
          <div className="flex items-center justify-center space-x-2">
            <span>Deposit {amount || '0'} USDC</span>
            <ArrowRightIcon className="w-5 h-5" />
          </div>
        )}
      </button>

      {/* Info Box */}
      <div className="card border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start space-x-2">
          <InformationCircleIcon className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <p className="text-blue-400 font-medium">About USDC Deposits</p>
            <p className="text-gray-300 text-sm mt-1">
              Your USDC will be securely stored in the privacy vault and you'll receive pUSDC tokens 
              that maintain your privacy while preserving the 1:1 backing ratio.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default USDCDepositComponent;