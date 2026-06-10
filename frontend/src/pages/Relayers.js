import React, { useState, useEffect } from 'react';
import { useRelayer } from '../contexts/RelayerContext';
import {
  CpuChipIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ChartBarIcon,
  CogIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
  BoltIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';

// Import your existing relayer components
import { RelayerDashboard } from '../components/RelayerComponents';

const Relayers = () => {
  const { 
    servicesStatus, 
    userPreferences, 
    updateUserPreferences,
    getRelayerStats,
    updateServicesStatus,
    loading 
  } = useRelayer();

  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const relayerStats = await getRelayerStats();
      setStats(relayerStats);
    } catch (error) {
      console.error('Failed to load relayer stats:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await updateServicesStatus();
      await loadStats();
    } catch (error) {
      console.error('Failed to refresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: ChartBarIcon },
    { id: 'services', name: 'Services', icon: CpuChipIcon },
    { id: 'preferences', name: 'Preferences', icon: CogIcon },
  ];

  const serviceDetails = {
    helius: {
      name: 'Helius Privacy Relayer',
      description: 'Enhanced transaction privacy and obfuscation',
      icon: ShieldCheckIcon,
      color: 'from-purple-500 to-violet-500',
      features: [
        'Transaction obfuscation',
        'Enhanced privacy',
        'Standard Solana fees',
        'No additional service fees',
        'Compatible with all wallets',
      ],
      useCases: [
        'Privacy-focused transactions',
        'Regular deposits/withdrawals',
        'When you want to hide transaction patterns',
      ],
      fees: 'Standard Solana network fees only',
    },
    octane: {
      name: 'Octane Gasless Relayer',
      description: 'Pay transaction fees with SPL tokens',
      icon: BoltIcon,
      color: 'from-blue-500 to-cyan-500',
      features: [
        'Gasless transactions',
        'Pay fees with USDC/USDT',
        'Better user onboarding',
        'No SOL required',
        'Automatic token conversion',
      ],
      useCases: [
        'Users without SOL',
        'Better onboarding experience',
        'When you prefer paying with stablecoins',
      ],
      fees: 'Pay with USDC or USDT tokens',
    },
    jito: {
      name: 'Jito MEV Protection',
      description: 'MEV protection with priority execution',
      icon: SparklesIcon,
      color: 'from-green-500 to-emerald-500',
      features: [
        'MEV protection',
        'Priority execution',
        'Tiered pricing',
        'High-value transaction support',
        'Advanced routing',
      ],
      useCases: [
        'High-value transactions',
        'MEV-sensitive operations',
        'When you need priority execution',
      ],
      fees: '0% to 0.5% service fee based on tier',
    },
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Relayer Services</h1>
          <p className="text-gray-400">
            Manage and monitor your relayer integrations
          </p>
        </div>
        <div className="mt-4 lg:mt-0 flex items-center space-x-4">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary flex items-center space-x-2"
          >
            <ClockIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-700">
        <nav className="flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-purple-500 text-purple-400'
                    : 'border-transparent text-gray-400 hover:text-gray-300'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Services Online</p>
                  <p className="text-2xl font-bold text-green-400">
                    {servicesStatus ? Object.values(servicesStatus.services).filter(s => s.healthy).length : 0}
                  </p>
                </div>
                <CheckCircleIcon className="w-8 h-8 text-green-400" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Transactions</p>
                  <p className="text-2xl font-bold text-white">
                    {stats?.totalTransactions || 0}
                  </p>
                </div>
                <ChartBarIcon className="w-8 h-8 text-blue-400" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Success Rate</p>
                  <p className="text-2xl font-bold text-white">
                    {stats?.successRate || 100}%
                  </p>
                </div>
                <CheckCircleIcon className="w-8 h-8 text-green-400" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Avg Processing</p>
                  <p className="text-2xl font-bold text-white">
                    {stats?.avgProcessingTime || 2500}ms
                  </p>
                </div>
                <ClockIcon className="w-8 h-8 text-purple-400" />
              </div>
            </div>
          </div>

          {/* Relayer Dashboard */}
          <RelayerDashboard />
        </div>
      )}

      {activeTab === 'services' && (
        <div className="space-y-6">
          {servicesStatus && Object.entries(servicesStatus.services).map(([serviceName, service]) => {
            const details = serviceDetails[serviceName];
            if (!details) return null;

            const Icon = details.icon;

            return (
              <div key={serviceName} className="card">
                <div className="flex items-start space-x-4">
                  {/* Service Icon */}
                  <div className={`w-16 h-16 rounded-xl bg-gradient-to-r ${details.color} flex items-center justify-center shadow-lg`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>

                  {/* Service Info */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-semibold text-white">{details.name}</h3>
                      <div className="flex items-center space-x-2">
                        {service.healthy ? (
                          <CheckCircleIcon className="w-6 h-6 text-green-400" />
                        ) : (
                          <XCircleIcon className="w-6 h-6 text-red-400" />
                        )}
                        <span className={`text-sm font-medium ${service.healthy ? 'text-green-400' : 'text-red-400'}`}>
                          {service.healthy ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-400 mb-4">{details.description}</p>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Features */}
                      <div>
                        <h4 className="text-white font-medium mb-2">Features</h4>
                        <ul className="space-y-1">
                          {details.features.map((feature, index) => (
                            <li key={index} className="text-gray-400 text-sm flex items-center">
                              <CheckCircleIcon className="w-3 h-3 text-green-400 mr-2" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Use Cases */}
                      <div>
                        <h4 className="text-white font-medium mb-2">Best For</h4>
                        <ul className="space-y-1">
                          {details.useCases.map((useCase, index) => (
                            <li key={index} className="text-gray-400 text-sm flex items-start">
                              <span className="text-purple-400 mr-2">•</span>
                              {useCase}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Fees */}
                      <div>
                        <h4 className="text-white font-medium mb-2">Fees</h4>
                        <p className="text-gray-400 text-sm">{details.fees}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'preferences' && (
        <div className="max-w-2xl space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-white mb-6">Smart Routing Preferences</h3>
            
            <div className="space-y-6">
              {/* Privacy Level */}
              <div>
                <label className="block text-white font-medium mb-3">Privacy Level</label>
                <div className="grid grid-cols-3 gap-3">
                  {['low', 'medium', 'high'].map((level) => (
                    <button
                      key={level}
                      onClick={() => updateUserPreferences({ privacy: level })}
                      className={`p-3 rounded-lg border transition-all ${
                        userPreferences.privacy === level
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                      }`}
                    >
                      <div className="text-center">
                        <p className="text-white font-medium capitalize">{level}</p>
                        <p className="text-gray-400 text-xs mt-1">
                          {level === 'low' && 'Standard execution'}
                          {level === 'medium' && 'Enhanced privacy'}
                          {level === 'high' && 'Maximum privacy'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Gasless Preference */}
              <div>
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={userPreferences.gasless}
                    onChange={(e) => updateUserPreferences({ gasless: e.target.checked })}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                  />
                  <div>
                    <span className="text-white font-medium">Prefer Gasless Transactions</span>
                    <p className="text-gray-400 text-sm">Pay transaction fees with USDC/USDT when possible</p>
                  </div>
                </label>
              </div>

              {/* MEV Protection */}
              <div>
                <label className="block text-white font-medium mb-3">MEV Protection</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'never', label: 'Never', desc: 'Save on fees' },
                    { value: 'auto', label: 'Auto', desc: 'For high-value txs' },
                    { value: 'always', label: 'Always', desc: 'Maximum protection' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => updateUserPreferences({ mevProtection: option.value })}
                      className={`p-3 rounded-lg border transition-all ${
                        userPreferences.mevProtection === option.value
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'
                      }`}
                    >
                      <div className="text-center">
                        <p className="text-white font-medium">{option.label}</p>
                        <p className="text-gray-400 text-xs mt-1">{option.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Fee */}
              <div>
                <label className="block text-white font-medium mb-3">
                  Maximum Fee Tolerance: {userPreferences.maxFee}%
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="2.0"
                  step="0.1"
                  value={userPreferences.maxFee}
                  onChange={(e) => updateUserPreferences({ maxFee: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>0.1%</span>
                  <span>2.0%</span>
                </div>
              </div>

              {/* Preferred Service */}
              <div>
                <label className="block text-white font-medium mb-3">Preferred Service</label>
                <select
                  value={userPreferences.preferredService || 'auto'}
                  onChange={(e) => updateUserPreferences({ 
                    preferredService: e.target.value === 'auto' ? null : e.target.value 
                  })}
                  className="input-field w-full"
                >
                  <option value="auto">Auto-select (Recommended)</option>
                  <option value="helius">Helius (Privacy)</option>
                  <option value="octane">Octane (Gasless)</option>
                  <option value="jito">Jito (MEV Protection)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Info Card */}
          <div className="card border-blue-500/20 bg-blue-500/5">
            <div className="flex items-start space-x-3">
              <InformationCircleIcon className="w-6 h-6 text-blue-400 mt-0.5" />
              <div>
                <h4 className="text-blue-400 font-medium mb-2">Smart Routing</h4>
                <p className="text-gray-300 text-sm">
                  These preferences guide our intelligent routing system. The system will automatically 
                  select the best relayer based on your settings, transaction characteristics, and 
                  current network conditions. You can always override these settings for individual transactions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Relayers;