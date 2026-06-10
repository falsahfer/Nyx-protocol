import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import toast from 'react-hot-toast';
import {
  CogIcon,
  BellIcon,
  ShieldCheckIcon,
  KeyIcon,
  GlobeAltIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';

const Settings = () => {
  const { connected, publicKey } = useWallet();
  const { programId } = useProgram();
  const { userPreferences, updateUserPreferences } = useRelayer();
  
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    notifications: {
      email: '',
      enableTransactionAlerts: true,
      enableSecurityAlerts: true,
      enableMaintenanceAlerts: false,
    },
    security: {
      requireConfirmation: true,
      autoLockTimeout: 30,
      enableBiometric: false,
    },
    network: {
      rpcEndpoint: 'https://api.devnet.solana.com',
      commitment: 'confirmed',
      enableCustomRpc: false,
    },
    privacy: {
      shareAnalytics: false,
      enableTelemetry: true,
      hideBalances: false,
    },
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = () => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem('psolSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(prev => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    }
  };

  const saveSettings = async (newSettings) => {
    try {
      setLoading(true);
      
      // Save to localStorage
      localStorage.setItem('psolSettings', JSON.stringify(newSettings));
      setSettings(newSettings);
      
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (category, key, value) => {
    const newSettings = {
      ...settings,
      [category]: {
        ...settings[category],
        [key]: value,
      },
    };
    saveSettings(newSettings);
  };

  const resetToDefaults = () => {
    const defaultSettings = {
      notifications: {
        email: '',
        enableTransactionAlerts: true,
        enableSecurityAlerts: true,
        enableMaintenanceAlerts: false,
      },
      security: {
        requireConfirmation: true,
        autoLockTimeout: 30,
        enableBiometric: false,
      },
      network: {
        rpcEndpoint: 'https://api.devnet.solana.com',
        commitment: 'confirmed',
        enableCustomRpc: false,
      },
      privacy: {
        shareAnalytics: false,
        enableTelemetry: true,
        hideBalances: false,
      },
    };
    
    saveSettings(defaultSettings);
    toast.success('Settings reset to defaults');
  };

  const exportSettings = () => {
    const dataStr = JSON.stringify(settings, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = 'psol-settings.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    
    toast.success('Settings exported successfully');
  };

  const tabs = [
    { id: 'general', name: 'General', icon: CogIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'network', name: 'Network', icon: GlobeAltIcon },
    { id: 'privacy', name: 'Privacy', icon: KeyIcon },
  ];

  if (!connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <CogIcon className="w-16 h-16 text-gray-600 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
        <p className="text-gray-400 mb-6">Connect your wallet to access settings</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-400">
            Manage your Nyx preferences and configuration
          </p>
        </div>
        
        <div className="mt-4 lg:mt-0 flex items-center space-x-4">
          <button
            onClick={exportSettings}
            className="btn-secondary"
          >
            Export Settings
          </button>
          <button
            onClick={resetToDefaults}
            className="btn-secondary text-red-400 border-red-400/20 hover:bg-red-400/10"
          >
            Reset to Defaults
          </button>
        </div>
      </div>

      {/* Account Info */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Account Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-gray-400 text-sm mb-1">Wallet Address</p>
            <p className="text-white font-mono text-sm break-all">
              {publicKey?.toString()}
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-sm mb-1">Program ID</p>
            <p className="text-white font-mono text-sm break-all">
              {programId?.toString()}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <nav className="space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors text-left ${
                    activeTab === tab.id
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">Relayer Preferences</h3>
                
                <div className="space-y-6">
                  {/* Privacy Level */}
                  <div>
                    <label className="block text-white font-medium mb-3">Default Privacy Level</label>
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

                  {/* MEV Protection */}
                  <div>
                    <label className="block text-white font-medium mb-3">MEV Protection</label>
                    <select
                      value={userPreferences.mevProtection}
                      onChange={(e) => updateUserPreferences({ mevProtection: e.target.value })}
                      className="input-field w-full"
                    >
                      <option value="never">Never - Save on fees</option>
                      <option value="auto">Auto - For high-value transactions</option>
                      <option value="always">Always - Maximum protection</option>
                    </select>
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
                      className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-gray-400 mt-1">
                      <span>0.1%</span>
                      <span>2.0%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">Notification Preferences</h3>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-white font-medium mb-2">Email Address</label>
                    <input
                      type="email"
                      value={settings.notifications.email}
                      onChange={(e) => updateSetting('notifications', 'email', e.target.value)}
                      placeholder="your@email.com"
                      className="input-field w-full"
                    />
                    <p className="text-gray-400 text-sm mt-1">
                      Receive important notifications about your account
                    </p>
                  </div>

                  <div className="space-y-4">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={settings.notifications.enableTransactionAlerts}
                        onChange={(e) => updateSetting('notifications', 'enableTransactionAlerts', e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <div>
                        <span className="text-white font-medium">Transaction Alerts</span>
                        <p className="text-gray-400 text-sm">Get notified when transactions complete</p>
                      </div>
                    </label>

                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={settings.notifications.enableSecurityAlerts}
                        onChange={(e) => updateSetting('notifications', 'enableSecurityAlerts', e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <div>
                        <span className="text-white font-medium">Security Alerts</span>
                        <p className="text-gray-400 text-sm">Important security notifications</p>
                      </div>
                    </label>

                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={settings.notifications.enableMaintenanceAlerts}
                        onChange={(e) => updateSetting('notifications', 'enableMaintenanceAlerts', e.target.checked)}
                        className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <div>
                        <span className="text-white font-medium">Maintenance Alerts</span>
                        <p className="text-gray-400 text-sm">Scheduled maintenance notifications</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">Security Settings</h3>
                
                <div className="space-y-6">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.security.requireConfirmation}
                      onChange={(e) => updateSetting('security', 'requireConfirmation', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Require Transaction Confirmation</span>
                      <p className="text-gray-400 text-sm">Always confirm before sending transactions</p>
                    </div>
                  </label>

                  <div>
                    <label className="block text-white font-medium mb-2">Auto-lock Timeout</label>
                    <select
                      value={settings.security.autoLockTimeout}
                      onChange={(e) => updateSetting('security', 'autoLockTimeout', parseInt(e.target.value))}
                      className="input-field w-full"
                    >
                      <option value={5}>5 minutes</option>
                      <option value={15}>15 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={60}>1 hour</option>
                      <option value={0}>Never</option>
                    </select>
                  </div>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.security.enableBiometric}
                      onChange={(e) => updateSetting('security', 'enableBiometric', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Enable Biometric Authentication</span>
                      <p className="text-gray-400 text-sm">Use fingerprint or face recognition when available</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="card border-yellow-500/20 bg-yellow-500/5">
                <div className="flex items-start space-x-3">
                  <ExclamationTriangleIcon className="w-6 h-6 text-yellow-400 mt-0.5" />
                  <div>
                    <h4 className="text-yellow-400 font-medium mb-2">Security Best Practices</h4>
                    <ul className="text-gray-300 text-sm space-y-1">
                      <li>• Always verify transaction details before confirming</li>
                      <li>• Keep your wallet software updated</li>
                      <li>• Never share your private keys or seed phrase</li>
                      <li>• Use hardware wallets for large amounts</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'network' && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">Network Configuration</h3>
                
                <div className="space-y-6">
                  <div>
                    <label className="block text-white font-medium mb-2">RPC Endpoint</label>
                    <input
                      type="url"
                      value={settings.network.rpcEndpoint}
                      onChange={(e) => updateSetting('network', 'rpcEndpoint', e.target.value)}
                      placeholder="https://api.devnet.solana.com"
                      className="input-field w-full"
                      disabled={!settings.network.enableCustomRpc}
                    />
                  </div>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.network.enableCustomRpc}
                      onChange={(e) => updateSetting('network', 'enableCustomRpc', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Enable Custom RPC</span>
                      <p className="text-gray-400 text-sm">Use a custom Solana RPC endpoint</p>
                    </div>
                  </label>

                  <div>
                    <label className="block text-white font-medium mb-2">Commitment Level</label>
                    <select
                      value={settings.network.commitment}
                      onChange={(e) => updateSetting('network', 'commitment', e.target.value)}
                      className="input-field w-full"
                    >
                      <option value="processed">Processed (Fastest)</option>
                      <option value="confirmed">Confirmed (Recommended)</option>
                      <option value="finalized">Finalized (Safest)</option>
                    </select>
                    <p className="text-gray-400 text-sm mt-1">
                      Higher commitment levels are safer but slower
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">Privacy Settings</h3>
                
                <div className="space-y-6">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.privacy.hideBalances}
                      onChange={(e) => updateSetting('privacy', 'hideBalances', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Hide Balances</span>
                      <p className="text-gray-400 text-sm">Hide balance amounts in the interface</p>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.privacy.enableTelemetry}
                      onChange={(e) => updateSetting('privacy', 'enableTelemetry', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Enable Telemetry</span>
                      <p className="text-gray-400 text-sm">Help improve Nyx by sharing anonymous usage data</p>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={settings.privacy.shareAnalytics}
                      onChange={(e) => updateSetting('privacy', 'shareAnalytics', e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <div>
                      <span className="text-white font-medium">Share Analytics</span>
                      <p className="text-gray-400 text-sm">Share anonymized analytics to help improve the platform</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="card border-blue-500/20 bg-blue-500/5">
                <div className="flex items-start space-x-3">
                  <InformationCircleIcon className="w-6 h-6 text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="text-blue-400 font-medium mb-2">Privacy Information</h4>
                    <p className="text-gray-300 text-sm">
                      Nyx is designed with privacy in mind. We never store your private keys or
                      personal information. All sensitive data remains on your device and is never 
                      transmitted to our servers.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Save Status */}
      {loading && (
        <div className="fixed bottom-4 right-4 bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-lg">
          <div className="flex items-center space-x-2">
            <div className="loading-spinner"></div>
            <span className="text-white">Saving settings...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;