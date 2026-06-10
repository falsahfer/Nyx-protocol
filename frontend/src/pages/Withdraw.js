import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import toast from 'react-hot-toast';
import {
  ArrowUpIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';

// Import components
import USDCWithdrawComponent from '../components/USDCWithdrawComponent';

const Withdraw = () => {
  const { connected } = useWallet();
  const { withdraw, vaultAccount, userAccount, loading: programLoading } = useProgram();
  const { 
    processTransactionWithRelayer, 
    getTransactionEstimate, 
    userPreferences 
  } = useRelayer();

  const [selectedAsset, setSelectedAsset] = useState('SOL');
  const [amount, setAmount] = useState('');
  const [selectedMode, setSelectedMode] = useState('smart');
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const vaultBalance = vaultAccount?.balance || 0;

  // Update estimate when amount changes (SOL only)
  useEffect(() => {
    if (selectedAsset === 'SOL' && amount && parseFloat(amount) > 0) {
      updateEstimate();
    } else {
      setEstimate(null);
    }
  }, [amount, selectedMode, selectedAsset]);

  const updateEstimate = async () => {
    try {
      if (!amount || parseFloat(amount) <= 0) return;

      const mockTransaction = {
        type: 'withdraw',
        amount: parseFloat(amount),
        user: userAccount?.publicKey,
      };

      const est = await getTransactionEstimate(mockTransaction);
      setEstimate(est);
    } catch (error) {
      console.error('Failed to get estimate:', error);
    }
  };

  const handleSOLWithdraw = async () => {
    if (!connected) {
      toast.error('Please connect your wallet');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (parseFloat(amount) > vaultBalance) {
      toast.error('Insufficient vault balance');
      return;
    }

    try {
      setLoading(true);

      const withdrawAmount = parseFloat(amount);

      if (selectedMode === 'standard') {
        // Standard withdrawal without relayer
        await withdraw(withdrawAmount);
        toast.success(`Successfully withdrew ${withdrawAmount} SOL`);
      } else {
        // Withdrawal with relayer
        const mockTransaction = {
          type: 'withdraw',
          amount: withdrawAmount,
          user: userAccount?.publicKey,
        };

        const result = await processTransactionWithRelayer(mockTransaction);
        toast.success(`Successfully withdrew ${withdrawAmount} SOL via ${result.relayerUsed}`);
      }

      setAmount('');
      setEstimate(null);
      setShowConfirmation(false);

    } catch (error) {
      console.error('Withdrawal failed:', error);
      toast.error(`Withdrawal failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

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
        <ArrowUpIcon className="w-16 h-16 text-gray-600 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Withdraw Assets</h1>
        <p className="text-gray-400 mb-6">Connect your wallet to start withdrawing</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Withdraw Assets</h1>
        <p className="text-gray-400">
          Withdraw SOL or USDC from your private vault to your wallet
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

      {/* Asset-specific withdraw components */}
      {selectedAsset === 'USDC' ? (
        <USDCWithdrawComponent
          onSuccess={(result) => {
            toast.success(`Successfully withdrew ${result.amount} USDC`);
          }}
          onError={(error) => {
            toast.error(`Withdrawal failed: ${error.message}`);
          }}
        />
      ) : (
        /* SOL Withdraw Component */
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Balance Info */}
          <div className="card">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-gray-400 text-sm">Vault Balance</p>
                <p className="text-2xl font-bold text-purple-400">
                  {vaultBalance.toFixed(4)} SOL
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Wallet Balance</p>
                <p className="text-xl font-semibold text-white">
                  {userAccount?.balanceSOL?.toFixed(4) || '0.0000'} SOL
                </p>
              </div>
            </div>
          </div>

          {/* Withdrawal Form */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-6">Withdrawal Details</h3>
            
            <div className="space-y-6">
              {/* Amount Input */}
              <div>
                <label className="block text-gray-400 text-sm mb-2">
                  Amount to Withdraw (SOL)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.0"
                    step="0.001"
                    min="0"
                    max={vaultBalance}
                    className="input-field w-full pr-16"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    SOL
                  </div>
                </div>
              </div>

              {/* Quick Amount Buttons */}
              <div className="flex space-x-2">
                {['25%', '50%', '75%', 'Max'].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => {
                      let percentage;
                      switch (preset) {
                        case '25%': percentage = 0.25; break;
                        case '50%': percentage = 0.5; break;
                        case '75%': percentage = 0.75; break;
                        case 'Max': percentage = 1; break;
                        default: percentage = 0;
                      }
                      const withdrawAmount = vaultBalance * percentage;
                      setAmount(withdrawAmount.toFixed(6));
                    }}
                    className="btn-secondary text-sm py-2 px-3"
                    disabled={vaultBalance <= 0}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {/* Withdrawal Mode */}
              <div>
                <label className="block text-gray-400 text-sm mb-3">
                  Withdrawal Mode
                </label>
                <div className="grid grid-cols-1 gap-3">
                  <button
                    onClick={() => setSelectedMode('smart')}
                    className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                      selectedMode === 'smart'
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 rounded-full bg-purple-400"></div>
                      <div>
                        <h4 className="text-white font-medium">Smart Withdrawal</h4>
                        <p className="text-gray-400 text-sm">Auto-select best relayer for optimal fees and speed</p>
                      </div>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => setSelectedMode('standard')}
                    className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                      selectedMode === 'standard'
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                      <div>
                        <h4 className="text-white font-medium">Standard Withdrawal</h4>
                        <p className="text-gray-400 text-sm">Direct withdrawal with standard network fees</p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Preview */}
          {estimate && (
            <div className="card">
              <h3 className="text-lg font-semibold text-white mb-4">Transaction Preview</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Withdrawal Amount</span>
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
                    <span className="text-white font-medium">You'll Receive</span>
                    <span className="text-green-400 font-bold">
                      {(parseFloat(amount) - ((estimate.totalFee || 0) / 1e9)).toFixed(6)} SOL
                    </span>
                  </div>
                </div>
                
                {estimate.reason && (
                  <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <InformationCircleIcon className="w-5 h-5 text-blue-400 mt-0.5" />
                      <div>
                        <p className="text-blue-400 text-sm font-medium">Service Selection</p>
                        <p className="text-gray-300 text-sm">{estimate.reason}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Warnings */}
          {amount && parseFloat(amount) > vaultBalance && (
            <div className="card border-red-500/20 bg-red-500/5">
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mt-0.5" />
                <div>
                  <p className="text-red-400 font-medium">Insufficient Vault Balance</p>
                  <p className="text-gray-300 text-sm">
                    You don't have enough SOL in your vault for this withdrawal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {vaultBalance <= 0 && (
            <div className="card border-yellow-500/20 bg-yellow-500/5">
              <div className="flex items-start space-x-2">
                <InformationCircleIcon className="w-5 h-5 text-yellow-400 mt-0.5" />
                <div>
                  <p className="text-yellow-400 font-medium">No Funds Available</p>
                  <p className="text-gray-300 text-sm">
                    Your vault is empty. Make a deposit first to withdraw funds.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Important Notice */}
          <div className="card border-blue-500/20 bg-blue-500/5">
            <div className="flex items-start space-x-2">
              <ClockIcon className="w-5 h-5 text-blue-400 mt-0.5" />
              <div>
                <p className="text-blue-400 font-medium">Processing Time</p>
                <p className="text-gray-300 text-sm">
                  Withdrawals are typically processed within 1-2 minutes. 
                  You'll receive a confirmation once the transaction is complete.
                </p>
              </div>
            </div>
          </div>

          {/* Withdraw Button */}
          <button
            onClick={handleSOLWithdraw}
            disabled={
              loading || 
              programLoading || 
              !amount || 
              parseFloat(amount) <= 0 || 
              parseFloat(amount) > vaultBalance ||
              vaultBalance <= 0
            }
            className="btn-primary w-full py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="loading-spinner"></div>
                <span>Processing Withdrawal...</span>
              </div>
            ) : (
              `Withdraw ${amount || '0'} SOL`
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default Withdraw;