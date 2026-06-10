/**
 * USDC Dashboard Component
 * Comprehensive dashboard for USDC operations and analytics
 */

import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import USDCIntegration from '../utils/USDCIntegration';
import {
  CurrencyDollarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ChartBarIcon,
  ClockIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';

const USDCDashboard = () => {
  const { connected, publicKey } = useWallet();
  const { connection, usdcIntegration, getTokenVaultBalance } = useProgram();
  
  const [usdcBalance, setUSDCBalance] = useState(null);
  const [vaultBalance, setVaultBalance] = useState(null);
  const [mintInfo, setMintInfo] = useState(null);
  const [transactionHistory, setTransactionHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPrivateBalance, setShowPrivateBalance] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load all USDC data
  useEffect(() => {
    if (connected && publicKey && usdcIntegration) {
      loadUSDCData();
    }
  }, [connected, publicKey, usdcIntegration]);

  const loadUSDCData = async () => {
    try {
      setLoading(true);
      
      // Load USDC wallet balance
      const balance = await usdcIntegration.getUserUSDCBalance(publicKey);
      setUSDCBalance(balance);
      
      // Load vault balance
      const vault = await getTokenVaultBalance('USDC');
      setVaultBalance(vault);
      
      // Load mint info
      const mint = await usdcIntegration.getUSDCMintInfo();
      setMintInfo(mint);
      
      // Load transaction history
      const history = await usdcIntegration.getUSDCTransactionHistory(publicKey, 10);
      setTransactionHistory(history);
      
    } catch (error) {
      console.error('Failed to load USDC data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUSDCData();
    setRefreshing(false);
  };

  const formatTransactionType = (tx) => {
    // Simplified transaction type detection
    // In a real implementation, you'd parse the transaction instructions
    if (tx.transaction?.meta?.postBalances && tx.transaction?.meta?.preBalances) {
      const balanceChange = tx.transaction.meta.postBalances[0] - tx.transaction.meta.preBalances[0];
      return balanceChange > 0 ? 'Received' : 'Sent';
    }
    return 'Unknown';
  };

  const formatTransactionAmount = (tx) => {
    // Simplified amount calculation
    // In a real implementation, you'd parse the transaction instructions
    if (tx.transaction?.meta?.postBalances && tx.transaction?.meta?.preBalances) {
      const balanceChange = Math.abs(tx.transaction.meta.postBalances[0] - tx.transaction.meta.preBalances[0]);
      return usdcIntegration?.formatUSDC(balanceChange) || '$0.00';
    }
    return '$0.00';
  };

  if (!connected) {
    return (
      <div className="card">
        <div className="text-center py-12">
          <CurrencyDollarIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">USDC Dashboard</h3>
          <p className="text-gray-400 mb-6">Connect your wallet to view your USDC portfolio</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card">
        <div className="text-center py-12">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-400">Loading USDC data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
            <CurrencyDollarIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">USDC Portfolio</h2>
            <p className="text-gray-400">Manage your USD Coin holdings</p>
          </div>
        </div>
        
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-secondary flex items-center space-x-2"
        >
          <div className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          <span>Refresh</span>
        </button>
      </div>

      {/* Balance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Wallet Balance */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Wallet Balance</h3>
            <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
              <CurrencyDollarIcon className="w-5 h-5 text-green-400" />
            </div>
          </div>
          
          <div className="space-y-2">
            <p className="text-3xl font-bold text-green-400">
              {usdcBalance?.balanceFormatted || '$0.00'}
            </p>
            <p className="text-gray-400 text-sm">
              {usdcBalance?.balance ? `${usdcBalance.balance.toLocaleString()} USDC` : '0 USDC'}
            </p>
            
            {!usdcBalance?.accountExists && (
              <div className="flex items-center space-x-1 text-yellow-400 text-sm">
                <ExclamationTriangleIcon className="w-4 h-4" />
                <span>Account not created</span>
              </div>
            )}
          </div>
        </div>

        {/* Vault Balance (Private) */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Private Vault</h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowPrivateBalance(!showPrivateBalance)}
                className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center hover:bg-purple-500/30 transition-colors"
              >
                {showPrivateBalance ? (
                  <EyeSlashIcon className="w-5 h-5 text-purple-400" />
                ) : (
                  <EyeIcon className="w-5 h-5 text-purple-400" />
                )}
              </button>
            </div>
          </div>
          
          <div className="space-y-2">
            <p className="text-3xl font-bold text-purple-400">
              {showPrivateBalance 
                ? (vaultBalance?.balanceFormatted || '$0.00')
                : '••••••'
              }
            </p>
            <p className="text-gray-400 text-sm">
              {showPrivateBalance 
                ? `${vaultBalance?.balance || 0} pUSDC`
                : '•••• pUSDC'
              }
            </p>
            
            <div className="flex items-center space-x-1 text-purple-400 text-sm">
              <ShieldCheckIcon className="w-4 h-4" />
              <span>Privacy Protected</span>
            </div>
          </div>
        </div>

        {/* Total Portfolio */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Total Portfolio</h3>
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <ChartBarIcon className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          
          <div className="space-y-2">
            <p className="text-3xl font-bold text-blue-400">
              {usdcIntegration?.formatUSDC(
                (usdcBalance?.balance || 0) + (vaultBalance?.balance || 0)
              ) || '$0.00'}
            </p>
            <p className="text-gray-400 text-sm">
              Combined USDC holdings
            </p>
            
            <div className="flex items-center space-x-1 text-blue-400 text-sm">
              <CheckCircleIcon className="w-4 h-4" />
              <span>1:1 USD Backed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button className="btn-primary flex items-center justify-center space-x-2 py-3">
            <ArrowDownIcon className="w-5 h-5" />
            <span>Deposit USDC</span>
          </button>
          
          <button 
            className="btn-secondary flex items-center justify-center space-x-2 py-3"
            disabled={!vaultBalance?.balance || vaultBalance.balance <= 0}
          >
            <ArrowUpIcon className="w-5 h-5" />
            <span>Withdraw USDC</span>
          </button>
        </div>
      </div>

      {/* USDC Information */}
      {mintInfo && (
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">USDC Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div>
                <p className="text-gray-400 text-sm">Mint Address</p>
                <p className="text-white font-mono text-sm">
                  {mintInfo.address.slice(0, 8)}...{mintInfo.address.slice(-8)}
                </p>
              </div>
              
              <div>
                <p className="text-gray-400 text-sm">Decimals</p>
                <p className="text-white">{mintInfo.decimals}</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div>
                <p className="text-gray-400 text-sm">Total Supply</p>
                <p className="text-white">{mintInfo.supplyFormatted}</p>
              </div>
              
              <div>
                <p className="text-gray-400 text-sm">Status</p>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-green-400"></div>
                  <span className="text-green-400 text-sm">Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Recent Transactions</h3>
          <span className="text-gray-400 text-sm">Last 10 transactions</span>
        </div>
        
        {transactionHistory.length > 0 ? (
          <div className="space-y-3">
            {transactionHistory.map((tx, index) => (
              <div key={tx.signature} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    formatTransactionType(tx) === 'Received' 
                      ? 'bg-green-500/20' 
                      : 'bg-red-500/20'
                  }`}>
                    {formatTransactionType(tx) === 'Received' ? (
                      <ArrowDownIcon className="w-4 h-4 text-green-400" />
                    ) : (
                      <ArrowUpIcon className="w-4 h-4 text-red-400" />
                    )}
                  </div>
                  
                  <div>
                    <p className="text-white font-medium">{formatTransactionType(tx)}</p>
                    <p className="text-gray-400 text-sm">
                      {tx.blockTime ? new Date(tx.blockTime * 1000).toLocaleDateString() : 'Unknown date'}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className={`font-medium ${
                    formatTransactionType(tx) === 'Received' 
                      ? 'text-green-400' 
                      : 'text-red-400'
                  }`}>
                    {formatTransactionType(tx) === 'Received' ? '+' : '-'}{formatTransactionAmount(tx)}
                  </p>
                  <p className="text-gray-400 text-sm">
                    {tx.signature.slice(0, 8)}...{tx.signature.slice(-8)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <ClockIcon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No recent transactions</p>
            <p className="text-gray-500 text-sm">Your USDC transaction history will appear here</p>
          </div>
        )}
      </div>

      {/* Security Notice */}
      <div className="card border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start space-x-2">
          <InformationCircleIcon className="w-5 h-5 text-blue-400 mt-0.5" />
          <div>
            <p className="text-blue-400 font-medium">About USDC Privacy</p>
            <p className="text-gray-300 text-sm mt-1">
              Your USDC deposits are converted to privacy-enhanced pUSDC tokens that maintain 
              a 1:1 backing ratio while protecting your transaction privacy. You can withdraw 
              your USDC at any time with full transparency.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default USDCDashboard;