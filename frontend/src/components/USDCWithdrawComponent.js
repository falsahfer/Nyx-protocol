/**
 * USDC Withdraw Component
 * Specialized component for USDC token withdrawals from privacy vault
 */

import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import USDCIntegration from '../utils/USDCIntegration';
import toast from 'react-hot-toast';
import {
  CurrencyDollarIcon,
  ArrowUpIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';

const USDCWithdrawComponent = ({ onSuccess, onError, poolPubkey = null }) => {
  const { connected, publicKey } = useWallet();
  const { connection, program, withdrawToken, loading: programLoading } = useProgram();
  const { processTransactionWithRelayer, getTransactionEstimate } = useRelayer();
  
  const [usdcIntegration] = useState(() => new USDCIntegration(connection, 'devnet'));
  const [amount, setAmount] = useState('');
  const [usdcBalance, setUSDCBalance] = useState(null);
  const [vaultBalance, setVaultBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [selectedMode, setSelectedMode] = useState('standard');
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Load balances on wallet connection
  useEffect(() => {
    if (connected && publicKey) {
      loadBalances();
    } else {
      setUSDCBalance(null);
      setVaultBalance(null);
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
      const validation = validateWithdrawAmount(amount);
      setValidationErrors(validation.errors);
    } else {
      setValidationErrors([]);
    }
  }, [amount, vaultBalance]);

  const loadBalances = async () => {
    try {
      setLoading(true);

      const balance = await usdcIntegration.getUserUSDCBalance(publicKey);
      setUSDCBalance(balance);

      if (poolPubkey && program) {
        try {
          const { PublicKey: PKClass } = await import('@solana/web3.js');
          const { getAssociatedTokenAddressSync: getATA } = await import('@solana/spl-token');
          const poolKey = typeof poolPubkey === 'string' ? new PKClass(poolPubkey) : poolPubkey;
          const poolState = await program.account.privacyPoolState.fetch(poolKey);
          const vaultInfo = await connection.getTokenAccountBalance(poolState.poolVault);
          const raw = Number(vaultInfo.value.amount);
          setVaultBalance({
            balance: raw,
            balanceFormatted: usdcIntegration.formatUSDC(raw),
            pUSDCBalance: raw,
            pUSDCBalanceFormatted: usdcIntegration.formatUSDC(raw),
          });
        } catch (poolErr) {
          console.warn('Could not fetch pool vault balance:', poolErr.message);
          setVaultBalance({ balance: 0, balanceFormatted: usdcIntegration.formatUSDC(0), pUSDCBalance: 0, pUSDCBalanceFormatted: usdcIntegration.formatUSDC(0) });
        }
      } else {
        setVaultBalance({ balance: 0, balanceFormatted: usdcIntegration.formatUSDC(0), pUSDCBalance: 0, pUSDCBalanceFormatted: usdcIntegration.formatUSDC(0) });
      }

    } catch (error) {
      console.error('Failed to load balances:', error);
      toast.error('Failed to load balance information');
    } finally {
      setLoading(false);
    }
  };

  const validateWithdrawAmount = (amount) => {
    const errors = [];
    
    if (amount === null || amount === undefined || amount === '') {
      errors.push('Amount is required');
      return { valid: false, errors };
    }

    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(numAmount)) {
      errors.push('Amount must be a valid number');
    }

    if (numAmount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    // Check vault balance
    if (vaultBalance && numAmount > usdcIntegration.fromUSDCLamports(vaultBalance.balance)) {
      errors.push('Amount exceeds vault balance');
    }

    // Check for too many decimal places
    const amountStr = amount.toString();
    if (amountStr.includes('.')) {
      const decimalPlaces = amountStr.split('.')[1].length;
      if (decimalPlaces > 6) {
        errors.push('Amount cannot have more than 6 decimal places');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      amount: numAmount
    };
  };

  const updateEstimate = async () => {
    try {
      if (!amount || parseFloat(amount) <= 0) return;

      const withdrawAmount = parseFloat(amount);
      
      // Check vault balance
      const sufficientVaultBalance = vaultBalance && 
        withdrawAmount <= usdcIntegration.fromUSDCLamports(vaultBalance.balance);
      
      // Get transaction fee estimate
      const feeEstimate = await usdcIntegration.estimateUSDCTransactionFee(
        publicKey,
        withdrawAmount,
        !usdcBalance?.accountExists
      );

      // Get relayer estimate if using relayer
      let relayerEstimate = null;
      if (selectedMode !== 'standard') {
        const mockTransaction = {
          type: 'withdraw_token',
          token: 'USDC',
          amount: withdrawAmount,
          user: publicKey,
        };
        relayerEstimate = await getTransactionEstimate(mockTransaction);
      }

      setEstimate({
        amount: withdrawAmount,
        amountFormatted: usdcIntegration.formatUSDC(withdrawAmount),
        sufficientVaultBalance,
        feeEstimate,
        relayerEstimate,
        needsAccountCreation: !usdcBalance?.accountExists,
        selectedMode,
        finalAmount: withdrawAmount, // Amount user will receive
        finalAmountFormatted: usdcIntegration.formatUSDC(withdrawAmount)
      });

    } catch (error) {
      console.error('Failed to update estimate:', error);
    }
  };

  const handleWithdraw = async () => {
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

    if (!estimate?.sufficientVaultBalance) {
      toast.error('Insufficient vault balance');
      return;
    }

    // Show confirmation for large amounts
    const withdrawAmount = parseFloat(amount);
    if (withdrawAmount > 1000 && !showConfirmation) {
      setShowConfirmation(true);
      return;
    }

    try {
      setLoading(true);
      
      if (selectedMode === 'standard') {
        // Standard withdrawal without relayer
        await withdrawToken('USDC', withdrawAmount);
        toast.success(`Successfully withdrew ${usdcIntegration.formatUSDC(withdrawAmount)}`);
      } else {
        // Withdrawal with relayer
        const transaction = {
          type: 'withdraw_token',
          token: 'USDC',
          amount: withdrawAmount,
          user: publicKey,
        };

        const result = await processTransactionWithRelayer(transaction);
        toast.success(`Successfully withdrew ${usdcIntegration.formatUSDC(withdrawAmount)} via ${result.relayerUsed}`);
      }

      // Reset form
      setAmount('');
      setEstimate(null);
      setShowConfirmation(false);
      
      // Reload balances
      await loadBalances();
      
      // Call success callback
      if (onSuccess) {
        onSuccess({
          amount: withdrawAmount,
          token: 'USDC',
          mode: selectedMode
        });
      }

    } catch (error) {
      console.error('USDC withdrawal failed:', error);
      toast.error(`Withdrawal failed: ${error.message}`);
      
      if (onError) {
        onError(error);
      }
    } finally {
      setLoading(false);
    }
  };

  const withdrawModes = [
    {
      id: 'standard',
      title: 'Standard',
      description: 'Direct USDC withdrawal',
      icon: ArrowUpIcon,
      color: 'from-green-500 to-emerald-500',
      features: ['Direct withdrawal', 'Lowest fees', 'No relayer'],
    },
    {
      id: 'privacy',
      title: 'Privacy Enhanced',
      description: 'Private USDC withdrawal',
      icon: EyeSlashIcon,
      color: 'from-purple-500 to-violet-500',
      features: ['Enhanced privacy', 'Transaction obfuscation', 'Helius relayer'],
    },
  ];

  if (!connected) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <ArrowUpIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">USDC Withdrawals</h3>
          <p className="text-gray-400 mb-4">Connect your wallet to withdraw USDC</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-red-500 to-pink-500 flex items-center justify-center">
            <ArrowUpIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-white">USDC Withdrawal</h3>
            <p className="text-gray-400">Withdraw USDC from your privacy vault</p>
          </div>
        </div>

        {/* Balance Info */}
        <div className="bg-gray-800/50 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-400 text-sm">Vault Balance</p>
              <p className="text-2xl font-bold text-purple-400">
                {vaultBalance?.pUSDCBalanceFormatted || '$0.00'}
              </p>
              <p className="text-gray-500 text-sm">pUSDC</p>
            </div>
            <div>
              <p className="text-gray-400 text-sm">USDC Wallet</p>
              <p className="text-xl font-semibold text-green-400">
                {usdcBalance?.balanceFormatted || '$0.00'}
              </p>
              {!usdcBalance?.accountExists && (
                <p className="text-yellow-400 text-sm mt-1">
                  ⚠️ Account will be created
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Withdrawal Mode Selection */}
      <div className="card">
        <h4 className="text-lg font-semibold text-white mb-4">Withdrawal Mode</h4>
        <div className="grid grid-cols-1 gap-3">
          {withdrawModes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = selectedMode === mode.id;
            
            return (
              <button
                key={mode.id}
                onClick={() => setSelectedMode(mode.id)}
                className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                  isSelected
                    ? 'border-red-500 bg-red-500/10'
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
              Amount to Withdraw (USDC)
            </label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min="0"
                max={vaultBalance ? usdcIntegration.fromUSDCLamports(vaultBalance.balance) : undefined}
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
          {vaultBalance?.balance && (
            <div className="flex space-x-2">
              {['25%', '50%', '75%', 'Max'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    const maxAmount = usdcIntegration.fromUSDCLamports(vaultBalance.balance);
                    let targetAmount;
                    
                    switch (preset) {
                      case '25%':
                        targetAmount = maxAmount * 0.25;
                        break;
                      case '50%':
                        targetAmount = maxAmount * 0.5;
                        break;
                      case '75%':
                        targetAmount = maxAmount * 0.75;
                        break;
                      case 'Max':
                        targetAmount = maxAmount;
                        break;
                      default:
                        targetAmount = 0;
                    }
                    
                    setAmount(targetAmount.toFixed(2));
                  }}
                  className="btn-secondary text-sm py-2 px-3"
                >
                  {preset}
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
              <span className="text-gray-400">Withdraw Amount</span>
              <span className="text-white font-medium">{estimate.amountFormatted}</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-400">You'll Receive</span>
              <span className="text-green-400 font-medium">{estimate.finalAmountFormatted}</span>
            </div>
            
            <div className="flex justify-between">
              <span className="text-gray-400">Mode</span>
              <span className="text-red-400 capitalize">{estimate.selectedMode}</span>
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
            
            {!estimate.sufficientVaultBalance && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <div className="flex items-start space-x-2">
                  <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mt-0.5" />
                  <div>
                    <p className="text-red-400 font-medium">Insufficient Vault Balance</p>
                    <p className="text-gray-300 text-sm">
                      You don't have enough pUSDC in your vault for this withdrawal.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="card border-yellow-500/20 bg-yellow-500/5">
          <div className="flex items-start space-x-2">
            <ExclamationTriangleIcon className="w-5 h-5 text-yellow-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-yellow-400 font-medium">Large Withdrawal Confirmation</p>
              <p className="text-gray-300 text-sm mt-1">
                You're about to withdraw {estimate?.amountFormatted}. This is a large amount. 
                Please confirm you want to proceed.
              </p>
              <div className="flex space-x-3 mt-3">
                <button
                  onClick={handleWithdraw}
                  className="btn-primary text-sm py-2 px-4"
                >
                  Confirm Withdrawal
                </button>
                <button
                  onClick={() => setShowConfirmation(false)}
                  className="btn-secondary text-sm py-2 px-4"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Button */}
      {!showConfirmation && (
        <button
          onClick={handleWithdraw}
          disabled={
            loading || 
            programLoading || 
            !amount || 
            parseFloat(amount) <= 0 || 
            validationErrors.length > 0 ||
            !estimate?.sufficientVaultBalance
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
              <span>Withdraw {amount || '0'} USDC</span>
              <ArrowUpIcon className="w-5 h-5" />
            </div>
          )}
        </button>
      )}

      {/* Info Box */}
      <div className="card border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start space-x-2">
          <InformationCircleIcon className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <p className="text-blue-400 font-medium">About USDC Withdrawals</p>
            <p className="text-gray-300 text-sm mt-1">
              Your pUSDC tokens will be burned and the equivalent USDC will be transferred 
              to your wallet. The 1:1 backing ratio ensures you receive the full amount.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default USDCWithdrawComponent;