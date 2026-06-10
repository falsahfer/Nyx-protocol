import React, { useState, useEffect } from 'react';
import { useProgram } from '../contexts/ProgramContext';
import { useRelayer } from '../contexts/RelayerContext';
import {
  ChartBarIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
} from '@heroicons/react/24/outline';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

const Analytics = () => {
  const { userAccount, vaultAccount } = useProgram();
  const { servicesStatus } = useRelayer();
  
  const [timeRange, setTimeRange] = useState('7d');
  const [analyticsData, setAnalyticsData] = useState({
    transactions: [],
    volume: [],
    fees: [],
    relayerUsage: [],
  });

  useEffect(() => {
    loadAnalyticsData();
  }, [timeRange]);

  const loadAnalyticsData = async () => {
    // Mock data - in a real app, this would come from your backend/indexer
    const mockTransactions = [
      { date: '2024-01-01', deposits: 5, withdrawals: 2, volume: 12.5 },
      { date: '2024-01-02', deposits: 8, withdrawals: 3, volume: 18.2 },
      { date: '2024-01-03', deposits: 6, withdrawals: 4, volume: 15.8 },
      { date: '2024-01-04', deposits: 12, withdrawals: 1, volume: 25.4 },
      { date: '2024-01-05', deposits: 9, withdrawals: 5, volume: 20.1 },
      { date: '2024-01-06', deposits: 7, withdrawals: 3, volume: 16.7 },
      { date: '2024-01-07', deposits: 11, withdrawals: 2, volume: 22.3 },
    ];

    const mockVolume = [
      { date: '2024-01-01', volume: 12.5, fees: 0.025 },
      { date: '2024-01-02', volume: 18.2, fees: 0.036 },
      { date: '2024-01-03', volume: 15.8, fees: 0.032 },
      { date: '2024-01-04', volume: 25.4, fees: 0.051 },
      { date: '2024-01-05', volume: 20.1, fees: 0.040 },
      { date: '2024-01-06', volume: 16.7, fees: 0.033 },
      { date: '2024-01-07', volume: 22.3, fees: 0.045 },
    ];

    const mockRelayerUsage = [
      { name: 'Helius', value: 45, color: '#8b5cf6' },
      { name: 'Jito', value: 35, color: '#10b981' },
      { name: 'Octane', value: 15, color: '#3b82f6' },
      { name: 'Standard', value: 5, color: '#6b7280' },
    ];

    setAnalyticsData({
      transactions: mockTransactions,
      volume: mockVolume,
      fees: mockVolume,
      relayerUsage: mockRelayerUsage,
    });
  };

  const timeRanges = [
    { value: '24h', label: '24 Hours' },
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '90d', label: '90 Days' },
  ];

  const totalVolume = analyticsData.volume.reduce((sum, item) => sum + item.volume, 0);
  const totalFees = analyticsData.fees.reduce((sum, item) => sum + item.fees, 0);
  const totalTransactions = analyticsData.transactions.reduce((sum, item) => sum + item.deposits + item.withdrawals, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Analytics</h1>
          <p className="text-gray-400">
            Track your Nyx shielding activity and shadow route performance
          </p>
        </div>
        
        {/* Time Range Selector */}
        <div className="mt-4 lg:mt-0">
          <div className="flex bg-gray-800 rounded-lg p-1">
            {timeRanges.map((range) => (
              <button
                key={range.value}
                onClick={() => setTimeRange(range.value)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  timeRange === range.value
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Volume</p>
              <p className="text-2xl font-bold text-white">{totalVolume.toFixed(2)} SOL</p>
              <div className="flex items-center mt-1">
                <ArrowTrendingUpIcon className="w-4 h-4 text-green-400 mr-1" />
                <span className="text-green-400 text-sm">+12.5%</span>
              </div>
            </div>
            <CurrencyDollarIcon className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Transactions</p>
              <p className="text-2xl font-bold text-white">{totalTransactions}</p>
              <div className="flex items-center mt-1">
                <ArrowTrendingUpIcon className="w-4 h-4 text-green-400 mr-1" />
                <span className="text-green-400 text-sm">+8.3%</span>
              </div>
            </div>
            <ChartBarIcon className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Fees</p>
              <p className="text-2xl font-bold text-white">{totalFees.toFixed(4)} SOL</p>
              <div className="flex items-center mt-1">
                <ArrowTrendingDownIcon className="w-4 h-4 text-red-400 mr-1" />
                <span className="text-red-400 text-sm">-5.2%</span>
              </div>
            </div>
            <CurrencyDollarIcon className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Processing Time</p>
              <p className="text-2xl font-bold text-white">2.3s</p>
              <div className="flex items-center mt-1">
                <ArrowTrendingDownIcon className="w-4 h-4 text-green-400 mr-1" />
                <span className="text-green-400 text-sm">-15.2%</span>
              </div>
            </div>
            <ClockIcon className="w-8 h-8 text-yellow-400" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Transaction Volume Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Transaction Volume</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={analyticsData.volume}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date" 
                stroke="#9ca3af"
                fontSize={12}
                tickFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#ffffff',
                }}
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
                formatter={(value, name) => [`${value} SOL`, 'Volume']}
              />
              <Area
                type="monotone"
                dataKey="volume"
                stroke="#8b5cf6"
                fill="url(#volumeGradient)"
                strokeWidth={2}
              />
              <defs>
                <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Transaction Count Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Transaction Activity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.transactions}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date" 
                stroke="#9ca3af"
                fontSize={12}
                tickFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#ffffff',
                }}
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <Legend />
              <Bar dataKey="deposits" fill="#10b981" name="Deposits" />
              <Bar dataKey="withdrawals" fill="#f59e0b" name="Withdrawals" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Relayer Usage Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Relayer Usage</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={analyticsData.relayerUsage}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {analyticsData.relayerUsage.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#ffffff',
                }}
                formatter={(value) => [`${value}%`, 'Usage']}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Fees Over Time */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Fees Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analyticsData.fees}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date" 
                stroke="#9ca3af"
                fontSize={12}
                tickFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#ffffff',
                }}
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
                formatter={(value, name) => [`${value} SOL`, 'Fees']}
              />
              <Line
                type="monotone"
                dataKey="fees"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#f59e0b', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Performance Metrics */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Performance Metrics</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Average Transaction Size</span>
              <span className="text-white font-medium">2.45 SOL</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Success Rate</span>
              <span className="text-green-400 font-medium">99.2%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Failed Transactions</span>
              <span className="text-red-400 font-medium">2</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Gas Efficiency</span>
              <span className="text-purple-400 font-medium">High</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Privacy Score</span>
              <span className="text-blue-400 font-medium">85/100</span>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-6">Recent Activity</h3>
          <div className="space-y-3">
            {[
              { type: 'deposit', amount: '2.5 SOL', relayer: 'helius', time: '5 min ago' },
              { type: 'withdraw', amount: '1.0 SOL', relayer: 'jito', time: '15 min ago' },
              { type: 'deposit', amount: '0.5 SOL', relayer: 'octane', time: '1 hour ago' },
              { type: 'withdraw', amount: '3.2 SOL', relayer: 'helius', time: '2 hours ago' },
            ].map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    activity.type === 'deposit' ? 'bg-green-400' : 'bg-blue-400'
                  }`}></div>
                  <div>
                    <p className="text-white text-sm font-medium capitalize">
                      {activity.type} {activity.amount}
                    </p>
                    <p className="text-gray-400 text-xs">via {activity.relayer}</p>
                  </div>
                </div>
                <span className="text-gray-400 text-xs">{activity.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;