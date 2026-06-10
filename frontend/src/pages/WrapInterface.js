import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import { EnchantmentToast } from '../utils/EnchantmentToast';
import { EnchantmentUtils } from '../utils/SolFoundryMessages';
import toast from 'react-hot-toast';
import {
  ShieldCheckIcon,
  ArrowDownIcon,
  CpuChipIcon,
  SparklesIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  EyeSlashIcon,
  PlusIcon,
  BoltIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';

const WrapInterface = () => {
  const { connected, publicKey } = useWallet();
  const { deposit, depositToken, userAccount, usdcBalance, loading: programLoading } = useProgram();
  const {
    processTransactionWithRelayer,
    getTransactionEstimate,
    userPreferences,
    updateUserPreferences,
    servicesStatus
  } = useRelayer();

  const [amount, setAmount] = useState('');
  const [selectedToken, setSelectedToken] = useState('SOL');
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState('auto');
  const [shieldCount, setShieldCount] = useState(0);
  const [showTokenSelector, setShowTokenSelector] = useState(false);

  const availableTokens = [
    {
      symbol: 'SOL',
      name: 'SOL',
      outputName: 'nSOL',
      balance: userAccount?.balanceSOL || 0,
      icon: '◎',
      color: 'from-purple-600 to-violet-800',
      description: 'Solana\'s native token — shielded as nSOL',
    },
    {
      symbol: 'USDC',
      name: 'USDC',
      outputName: 'nUSDC',
      balance: usdcBalance?.balance != null ? usdcBalance.balance / 1e6 : 0,
      icon: '$',
      color: 'from-slate-400 to-blue-600',
      description: 'USD stablecoin — shielded as nUSDC',
    },
  ];

  const shadowRoutes = [
    {
      id: 'auto',
      name: 'Auto Route',
      description: 'Nyx selects the optimal shadow path for you',
      icon: MoonIcon,
      badge: 'Recommended',
      features: ['Smart routing', 'Optimal privacy', 'Best fees'],
    },
    {
      id: 'helius',
      name: 'Helius Shadow',
      description: 'Maximum privacy through Helius dark relayers',
      icon: ShieldCheckIcon,
      features: ['Deep obfuscation', 'Trace removal', 'Silent submission'],
    },
    {
      id: 'jito',
      name: 'Jito Shield',
      description: 'Protected from MEV extraction attacks',
      icon: SparklesIcon,
      features: ['MEV protection', 'Priority inclusion', 'Front-run guard'],
    },
    {
      id: 'octane',
      name: 'Octane Route',
      description: 'Gasless — pay fees in the token you\'re shielding',
      icon: BoltIcon,
      features: ['Gasless tx', 'Token fee payment', 'No SOL needed'],
    },
  ];

  useEffect(() => {
    if (connected && shieldCount === 0) {
      setTimeout(() => {
        EnchantmentToast.welcomeEnchanter(shieldCount);
      }, 1000);
    }
  }, [connected, shieldCount]);

  useEffect(() => {
    if (connected && Math.random() < 0.15) {
      setTimeout(() => {
        EnchantmentToast.whisper();
      }, 3000 + Math.random() * 7000);
    }
  }, [connected, amount]);

  useEffect(() => {
    if (amount && parseFloat(amount) > 0) {
      updateEstimate();
    } else {
      setEstimate(null);
    }
  }, [amount, selectedToken, selectedRoute]);

  const updateEstimate = async () => {
    try {
      if (!amount || parseFloat(amount) <= 0) return;
      const mockTransaction = {
        type: 'shield',
        amount: parseFloat(amount),
        token: selectedToken,
        route: selectedRoute,
        user: publicKey,
      };
      const est = await getTransactionEstimate(mockTransaction);
      setEstimate(est);
    } catch (error) {
      console.error('Failed to estimate:', error);
    }
  };

  const handleShield = async () => {
    if (!connected) {
      EnchantmentToast.enchantError('RITUAL_REJECTED', 'Connect your wallet first');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      EnchantmentToast.enchantError('INSUFFICIENT_ESSENCE', 'Enter an amount to shield');
      return;
    }

    const selectedAsset = availableTokens.find(t => t.symbol === selectedToken);
    const shieldAmount = parseFloat(amount);

    if (shieldAmount > selectedAsset.balance) {
      EnchantmentToast.insufficientEssence(selectedToken, shieldAmount.toFixed(4), selectedAsset.balance.toFixed(4));
      return;
    }

    let toastId;
    try {
      setLoading(true);
      toastId = EnchantmentToast.enchantPending(shieldAmount, selectedToken, selectedRoute);

      if (selectedRoute !== 'auto') {
        updateUserPreferences({ preferredService: selectedRoute });
      }

      let sig;
      if (selectedToken === 'SOL') {
        sig = await deposit(shieldAmount);
      } else if (selectedToken === 'USDC') {
        const poolPubkey = process.env.REACT_APP_USDC_POOL_PUBKEY;
        const poolName = process.env.REACT_APP_USDC_POOL_NAME || 'usdc_pool';
        const adminPubkey = process.env.REACT_APP_USDC_POOL_ADMIN;
        if (!poolPubkey || !adminPubkey) {
          throw new Error('USDC privacy pool not configured — set REACT_APP_USDC_POOL_PUBKEY and REACT_APP_USDC_POOL_ADMIN in .env');
        }
        sig = await depositToken('USDC', shieldAmount, { poolPubkey, poolName, adminPubkey });
      } else {
        throw new Error(`${selectedToken} is not yet supported`);
      }

      if (toastId) toast.dismiss(toastId);
      EnchantmentToast.enchantSuccess(shieldAmount, selectedToken, selectedRoute, shieldCount);
      setShieldCount(prev => prev + 1);

      if (sig) {
        setTimeout(() => {
          EnchantmentToast.enchantmentSealed(sig, shieldAmount, selectedToken);
        }, 2500);
      }

      setAmount('');
      setEstimate(null);
    } catch (error) {
      console.error('Shield failed:', error);
      if (toastId) toast.dismiss(toastId);

      let errorType = 'ARCANE_DISTURBANCE';
      if (error.message.includes('insufficient') || error.message.includes('Insufficient')) {
        errorType = 'INSUFFICIENT_ESSENCE';
      } else if (error.message.includes('rejected') || error.message.includes('denied')) {
        errorType = 'RITUAL_REJECTED';
      } else if (error.message.includes('relayer')) {
        errorType = 'FOUNDRY_DISCONNECTION';
      } else if (error.message.includes('slippage')) {
        errorType = 'POWER_OVERFLOW';
      }

      EnchantmentToast.enchantError(errorType, error.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Disconnected landing ────────────────────────────────────────────────────
  if (!connected) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          {/* Brand */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-700 to-violet-900 rounded-full mb-4 nyx-pulse shadow-lg">
              <EyeSlashIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">Nyx</h1>
            <p className="text-purple-300 text-lg">Where your assets enter the dark</p>
          </div>

          {/* Connect card */}
          <div className="bg-gray-950/60 backdrop-blur-sm border border-purple-900/30 rounded-2xl p-8 text-center">
            <MoonIcon className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">Enter the Dark</h2>
            <p className="text-gray-400 mb-6">
              Connect your wallet to begin shielding your assets with private Nyx tokens
            </p>
            <WalletMultiButton className="!bg-gradient-to-r !from-purple-700 !to-violet-900 hover:!from-purple-800 hover:!to-violet-950 !rounded-xl !font-semibold !py-3 !px-6 !transition-all !duration-200" />
          </div>

          {/* Available tokens preview */}
          <div className="mt-8">
            <h3 className="text-gray-300 font-medium mb-4 text-center text-sm uppercase tracking-wider">Supported Assets</h3>
            <div className="grid grid-cols-2 gap-4">
              {availableTokens.map((token) => (
                <div key={token.symbol} className="bg-gray-950/40 border border-purple-900/20 rounded-xl p-4 text-center">
                  <div className={`w-10 h-10 bg-gradient-to-br ${token.color} rounded-full flex items-center justify-center mx-auto mb-2 text-white font-bold text-sm`}>
                    {token.icon}
                  </div>
                  <div className="text-white font-semibold text-sm">{token.symbol} → {token.outputName}</div>
                  <div className="text-gray-500 text-xs mt-1">{token.description}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Feature list */}
          <div className="mt-8 space-y-3">
            {[
              { icon: EyeSlashIcon, title: 'Privacy Shielding', desc: 'Convert SOL & USDC to private nSOL / nUSDC' },
              { icon: ShieldCheckIcon, title: 'MEV Protection', desc: 'Guarded from sandwich attacks and front-running' },
              { icon: BoltIcon, title: 'Gasless Routes', desc: 'Pay fees in the token you\'re shielding' },
            ].map((f, i) => (
              <div key={i} className="flex items-center space-x-3 text-gray-300">
                <f.icon className="w-5 h-5 text-purple-400 flex-shrink-0" />
                <div>
                  <span className="font-medium text-white">{f.title}</span>
                  <span className="text-gray-500 ml-2 text-sm">— {f.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const selectedAsset = availableTokens.find(t => t.symbol === selectedToken);

  // ── Connected shield interface ──────────────────────────────────────────────
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="max-w-lg w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-purple-700 to-violet-900 rounded-full mb-4 nyx-glow">
            <EyeSlashIcon className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1 tracking-tight">Nyx</h1>
          <p className="text-gray-400 text-sm">Shield your tokens · Enter the dark</p>
        </div>

        {/* Main interface */}
        <div className="bg-gray-950/60 backdrop-blur-sm border border-purple-900/30 rounded-2xl p-6 space-y-6">

          {/* Token selector */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-3">Asset to Shield</label>

            {availableTokens.length === 2 ? (
              <div className="grid grid-cols-2 gap-3">
                {availableTokens.map((token) => (
                  <button
                    key={token.symbol}
                    onClick={() => setSelectedToken(token.symbol)}
                    className={`flex flex-col items-center p-4 rounded-xl border transition-all duration-200 ${
                      selectedToken === token.symbol
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700 bg-gray-900/30 hover:border-gray-600'
                    }`}
                  >
                    <div className={`w-10 h-10 bg-gradient-to-br ${token.color} rounded-full flex items-center justify-center mb-2 text-white font-bold text-sm`}>
                      {token.icon}
                    </div>
                    <div className="text-center">
                      <div className="text-white font-medium text-sm">{token.symbol} → {token.outputName}</div>
                      <div className="text-gray-400 text-xs mt-1">{token.balance.toFixed(4)} available</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              !showTokenSelector ? (
                <div className="flex items-center justify-between p-4 rounded-xl border border-gray-700 bg-gray-900/30">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 bg-gradient-to-br ${selectedAsset.color} rounded-full flex items-center justify-center text-white font-bold text-xs`}>
                      {selectedAsset.icon}
                    </div>
                    <div className="text-left">
                      <div className="text-white font-medium">{selectedAsset.symbol} → {selectedAsset.outputName}</div>
                      <div className="text-gray-500 text-xs">{selectedAsset.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="text-white font-medium">{selectedAsset.balance.toFixed(4)}</div>
                      <div className="text-gray-500 text-sm">available</div>
                    </div>
                    <button
                      onClick={() => setShowTokenSelector(true)}
                      className="p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-all duration-200"
                    >
                      <PlusIcon className="w-4 h-4 text-gray-300" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {availableTokens.map((token) => (
                    <button
                      key={token.symbol}
                      onClick={() => { setSelectedToken(token.symbol); setShowTokenSelector(false); }}
                      className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-200 ${
                        selectedToken === token.symbol
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-900/30 hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 bg-gradient-to-br ${token.color} rounded-full flex items-center justify-center text-white font-bold text-xs`}>
                          {token.icon}
                        </div>
                        <div className="text-left">
                          <div className="text-white font-medium">{token.symbol} → {token.outputName}</div>
                          <div className="text-gray-500 text-xs">{token.description}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-white font-medium">{token.balance.toFixed(4)}</div>
                        <div className="text-gray-500 text-sm">available</div>
                      </div>
                    </button>
                  ))}
                  <button
                    onClick={() => setShowTokenSelector(false)}
                    className="p-3 border border-gray-700 rounded-xl text-gray-500 hover:text-white hover:border-gray-600 transition-all duration-200"
                  >
                    Cancel
                  </button>
                </div>
              )
            )}

            <div className="mt-3 p-3 bg-purple-900/10 border border-purple-900/20 rounded-lg">
              <p className="text-purple-300 text-xs text-center">
                {selectedAsset.symbol} will be shielded 1:1 as <strong>{selectedAsset.outputName}</strong> — 0.5% protocol fee applies
              </p>
            </div>
          </div>

          {/* Amount input */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-3">Amount</label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.0"
                step="0.001"
                min="0"
                max={selectedAsset?.balance || 0}
                className="w-full bg-gray-900/60 border border-gray-700 rounded-xl px-4 py-4 text-white text-lg placeholder-gray-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all duration-200"
              />
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 font-medium text-sm">
                {selectedToken}
              </div>
            </div>

            <div className="flex space-x-2 mt-3">
              {['0.1', '0.5', '1.0', 'Max'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    if (preset === 'Max') {
                      setAmount(Math.max(0, selectedAsset.balance - 0.01).toString());
                    } else {
                      setAmount(preset);
                    }
                  }}
                  className="flex-1 bg-gray-800/60 hover:bg-gray-700/60 border border-gray-700 hover:border-purple-600/40 text-gray-300 text-sm py-2 px-3 rounded-lg transition-all duration-200"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Route selector */}
          <div>
            <label className="block text-gray-300 text-sm font-medium mb-3">
              Shadow Route
              <span className="text-purple-400 ml-2 text-xs">· Smart routing active</span>
            </label>
            <div className="space-y-2">
              {shadowRoutes.map((route) => {
                const Icon = route.icon;
                const isSelected = selectedRoute === route.id;
                return (
                  <button
                    key={route.id}
                    onClick={() => setSelectedRoute(route.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all duration-200 text-left ${
                      isSelected
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-gray-700 bg-gray-900/30 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-purple-400' : 'text-gray-500'}`} />
                      <div>
                        <div className="text-white font-medium text-sm flex items-center gap-2">
                          {route.name}
                          {route.badge && (
                            <span className="text-xs bg-purple-700 text-purple-100 px-2 py-0.5 rounded-full">
                              {route.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-gray-500 text-xs">{route.description}</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {route.features.map((f, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 bg-gray-800/60 rounded text-gray-400">
                              {f}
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

          {/* Transaction preview */}
          {estimate && (
            <div className="bg-gray-900/40 border border-gray-700 rounded-xl p-4">
              <h3 className="text-white font-medium mb-3 text-sm">Transaction Preview</h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">You send</span>
                  <span className="text-white">{amount} {selectedToken}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">You receive</span>
                  <span className="text-purple-300 font-medium">~{(parseFloat(amount) * 0.995).toFixed(4)} {selectedAsset.outputName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Route</span>
                  <span className="text-purple-400">{estimate.selectedService || selectedRoute}</span>
                </div>
                {estimate.userFee && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Protocol fee</span>
                    <span className="text-white">{(estimate.userFee / 1e9).toFixed(6)} SOL</span>
                  </div>
                )}
                {estimate.serviceFee && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Route fee</span>
                    <span className="text-white">{(estimate.serviceFee / 1e9).toFixed(6)} SOL</span>
                  </div>
                )}
              </div>

              {estimate.reason && (
                <div className="mt-3 p-3 bg-purple-900/20 border border-purple-800/30 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <InformationCircleIcon className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-purple-300 text-xs font-medium">Nyx Note</p>
                      <p className="text-gray-400 text-xs">{estimate.reason}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Insufficient balance warning */}
          {amount && parseFloat(amount) > selectedAsset.balance && (
            <div className="bg-red-900/20 border border-red-800/30 rounded-xl p-4">
              <div className="flex items-start space-x-2">
                <ExclamationTriangleIcon className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-red-400 font-medium text-sm">Insufficient Balance</p>
                  <p className="text-gray-400 text-sm">
                    You need {parseFloat(amount).toFixed(4)} {selectedToken} but only have {selectedAsset.balance.toFixed(4)}.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Shield button */}
          <button
            onClick={handleShield}
            disabled={
              loading ||
              programLoading ||
              !amount ||
              parseFloat(amount) <= 0 ||
              parseFloat(amount) > selectedAsset.balance
            }
            className="w-full bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 disabled:from-gray-700 disabled:to-gray-800 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed nyx-glow"
          >
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Entering the dark...</span>
              </div>
            ) : (
              `Shield ${amount || '0'} ${selectedToken} → ${selectedAsset.outputName}`
            )}
          </button>

          {/* Wallet info footer */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-800">
            <div className="text-sm text-gray-600">
              {publicKey?.toString().slice(0, 4)}...{publicKey?.toString().slice(-4)}
            </div>
            <WalletMultiButton className="!bg-gray-800 hover:!bg-gray-700 !text-white !text-sm !py-2 !px-4 !rounded-lg !border !border-gray-700" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default WrapInterface;
