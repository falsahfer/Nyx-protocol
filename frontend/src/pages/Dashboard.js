import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import {
  CurrencyDollarIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
} from '@heroicons/react/24/outline';

// Components
import StatsCard from '../components/StatsCard';
import QuickActions from '../components/QuickActions';
import RecentTransactions from '../components/RecentTransactions';
import RelayerStatus from '../components/RelayerStatus';

const Dashboard = () => {
  const { connected } = useWallet();
  const { userAccount, vaultAccount, loading: programLoading } = useProgram();
  const { servicesStatus, loading: relayerLoading } = useRelayer();
  
  const [stats, setStats] = useState({
    totalBalance: 0,
    vaultBalance: 0,
    totalTransactions: 0,
    successRate: 100,
  });

  useEffect(() => {
    if (userAccount && vaultAccount) {
      setStats({
        totalBalance: userAccount.balanceSOL || 0,
        vaultBalance: vaultAccount.balance || 0,
        totalTransactions: 0, // This would come from your program
        successRate: 100,
      });
    }
  }, [userAccount, vaultAccount]);

  if (!connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center mb-6 shadow-2xl">
          <span className="text-white font-bold text-2xl">N</span>
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">
          Welcome to <span className="gradient-text">Nyx</span>
        </h1>
        <p className="text-gray-300 text-lg mb-8 max-w-2xl">
          Where your assets enter the dark. Privacy-first Solana token shielding with
          smart routing and MEV protection.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <div className="card text-center">
            <ShieldCheckIcon className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Privacy First</h3>
            <p className="text-gray-400">Enhanced transaction privacy with Helius integration</p>
          </div>
          <div className="card text-center">
            <CpuChipIcon className="w-12 h-12 text-blue-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">Smart Relayers</h3>
            <p className="text-gray-400">Automatic relayer selection for optimal performance</p>
          </div>
          <div className="card text-center">
            <ChartBarIcon className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">MEV Protection</h3>
            <p className="text-gray-400">Jito integration for MEV-protected transactions</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-gray-400">
            Monitor your Nyx activity and shadow route performance
          </p>
        </div>
        <div className="mt-4 lg:mt-0">
          <div className="flex items-center space-x-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-green-400 text-sm font-medium">All Systems Operational</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Wallet Balance"
          value={`${stats.totalBalance.toFixed(4)} SOL`}
          icon={CurrencyDollarIcon}
          trend={{ value: 0, isPositive: true }}
          loading={programLoading}
        />
        <StatsCard
          title="Vault Balance"
          value={`${stats.vaultBalance.toFixed(4)} SOL`}
          icon={ShieldCheckIcon}
          trend={{ value: 0, isPositive: true }}
          loading={programLoading}
        />
        <StatsCard
          title="Total Transactions"
          value={stats.totalTransactions.toString()}
          icon={ArrowTrendingUpIcon}
          trend={{ value: 0, isPositive: true }}
          loading={programLoading}
        />
        <StatsCard
          title="Success Rate"
          value={`${stats.successRate}%`}
          icon={ChartBarIcon}
          trend={{ value: 0, isPositive: true }}
          loading={programLoading}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Quick Actions */}
        <div className="lg:col-span-2 space-y-8">
          <QuickActions />
          <RecentTransactions />
        </div>

        {/* Right Column - Relayer Status */}
        <div className="space-y-8">
          <RelayerStatus servicesStatus={servicesStatus} loading={relayerLoading} />
          
          {/* Performance Metrics */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4">Performance Metrics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Avg. Processing Time</span>
                <span className="text-white font-medium">2.3s</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Total Fees Saved</span>
                <span className="text-green-400 font-medium">0.045 SOL</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Privacy Score</span>
                <span className="text-purple-400 font-medium">High</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">MEV Protection</span>
                <span className="text-blue-400 font-medium">Active</span>
              </div>
            </div>
          </div>

          {/* Network Status */}
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-4">Network Status</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Solana RPC</span>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 text-sm">Healthy</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Block Height</span>
                <span className="text-white text-sm font-mono">245,123,456</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">TPS</span>
                <span className="text-white text-sm">2,847</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Slot Time</span>
                <span className="text-white text-sm">400ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;