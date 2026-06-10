import React, { useState, useEffect } from 'react';
import { 
  ClockIcon, 
  CheckCircleIcon, 
  XCircleIcon,
  ArrowTopRightOnSquareIcon 
} from '@heroicons/react/24/outline';

const RecentTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading recent transactions
    const loadTransactions = async () => {
      setLoading(true);
      
      // Mock data - in real app, this would come from your program/API
      setTimeout(() => {
        setTransactions([
          {
            id: '1',
            type: 'deposit',
            amount: '2.5 SOL',
            status: 'confirmed',
            relayer: 'helius',
            timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
            signature: '5KJp7...8Qx2',
            fee: '0.000005 SOL',
          },
          {
            id: '2',
            type: 'withdraw',
            amount: '1.0 SOL',
            status: 'pending',
            relayer: 'jito',
            timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
            signature: '3Hm9k...7Ry4',
            fee: '0.002 SOL',
          },
          {
            id: '3',
            type: 'deposit',
            amount: '0.5 SOL',
            status: 'confirmed',
            relayer: 'octane',
            timestamp: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
            signature: '8Nq2w...5Tx9',
            fee: 'Paid with USDC',
          },
          {
            id: '4',
            type: 'withdraw',
            amount: '3.2 SOL',
            status: 'failed',
            relayer: 'helius',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
            signature: '9Lp4v...3Kx7',
            fee: '0.000005 SOL',
            error: 'Insufficient balance',
          },
        ]);
        setLoading(false);
      }, 1000);
    };

    loadTransactions();
  }, []);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircleIcon className="w-5 h-5 text-green-400" />;
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-400 animate-spin" />;
      case 'failed':
        return <XCircleIcon className="w-5 h-5 text-red-400" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'pending':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'failed':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const getRelayerColor = (relayer) => {
    switch (relayer) {
      case 'helius':
        return 'text-purple-400 bg-purple-400/10';
      case 'octane':
        return 'text-blue-400 bg-blue-400/10';
      case 'jito':
        return 'text-green-400 bg-green-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  const openInExplorer = (signature) => {
    const url = `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
    window.open(url, '_blank');
  };

  if (loading) {
    return (
      <div className="card">
        <h2 className="text-xl font-semibold text-white mb-6">Recent Transactions</h2>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-4 p-4 bg-gray-800/30 rounded-lg">
                <div className="w-10 h-10 bg-gray-700 rounded-lg"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-700 rounded w-1/4"></div>
                  <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                </div>
                <div className="h-6 bg-gray-700 rounded w-16"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Recent Transactions</h2>
        <button className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors">
          View All
        </button>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-8">
          <ClockIcon className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No transactions yet</p>
          <p className="text-gray-500 text-sm mt-1">Your transaction history will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center space-x-4 p-4 bg-gray-800/30 rounded-lg border border-gray-700/50 hover:bg-gray-800/50 transition-colors"
            >
              {/* Status Icon */}
              <div className="flex-shrink-0">
                {getStatusIcon(tx.status)}
              </div>

              {/* Transaction Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-white font-medium capitalize">{tx.type}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-white font-mono">{tx.amount}</span>
                  {tx.error && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-red-400 text-sm">{tx.error}</span>
                    </>
                  )}
                </div>
                
                <div className="flex items-center space-x-3 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getRelayerColor(tx.relayer)}`}>
                    {tx.relayer}
                  </span>
                  <span className="text-gray-400">Fee: {tx.fee}</span>
                  <span className="text-gray-500">{formatTimeAgo(tx.timestamp)}</span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(tx.status)}`}>
                  {tx.status}
                </span>
                
                {/* Explorer Link */}
                <button
                  onClick={() => openInExplorer(tx.signature)}
                  className="text-gray-400 hover:text-white transition-colors"
                  title="View in Solana Explorer"
                >
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-700/50">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">
            Showing {transactions.length} recent transactions
          </span>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <CheckCircleIcon className="w-4 h-4 text-green-400" />
              <span className="text-gray-400">Confirmed</span>
            </div>
            <div className="flex items-center space-x-2">
              <ClockIcon className="w-4 h-4 text-yellow-400" />
              <span className="text-gray-400">Pending</span>
            </div>
            <div className="flex items-center space-x-2">
              <XCircleIcon className="w-4 h-4 text-red-400" />
              <span className="text-gray-400">Failed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentTransactions;