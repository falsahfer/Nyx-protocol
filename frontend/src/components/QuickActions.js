import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ShieldCheckIcon,
  CpuChipIcon,
  SparklesIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';

const QuickActions = () => {
  const actions = [
    {
      id: 'deposit',
      title: 'Deposit SOL',
      description: 'Add SOL to your private vault',
      icon: ArrowDownIcon,
      href: '/deposit',
      color: 'from-green-500 to-emerald-500',
      bgColor: 'from-green-500/10 to-emerald-500/10',
      borderColor: 'border-green-500/20',
    },
    {
      id: 'withdraw',
      title: 'Withdraw SOL',
      description: 'Withdraw SOL from your vault',
      icon: ArrowUpIcon,
      href: '/withdraw',
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'from-blue-500/10 to-cyan-500/10',
      borderColor: 'border-blue-500/20',
    },
    {
      id: 'privacy-deposit',
      title: 'Private Deposit',
      description: 'Enhanced privacy with Helius',
      icon: ShieldCheckIcon,
      href: '/deposit?mode=privacy',
      color: 'from-purple-500 to-violet-500',
      bgColor: 'from-purple-500/10 to-violet-500/10',
      borderColor: 'border-purple-500/20',
    },
    {
      id: 'gasless-deposit',
      title: 'Gasless Deposit',
      description: 'Pay fees with USDC via Octane',
      icon: BoltIcon,
      href: '/deposit?mode=gasless',
      color: 'from-yellow-500 to-orange-500',
      bgColor: 'from-yellow-500/10 to-orange-500/10',
      borderColor: 'border-yellow-500/20',
    },
    {
      id: 'mev-protected',
      title: 'MEV Protected',
      description: 'High-value with Jito protection',
      icon: SparklesIcon,
      href: '/deposit?mode=mev',
      color: 'from-indigo-500 to-purple-500',
      bgColor: 'from-indigo-500/10 to-purple-500/10',
      borderColor: 'border-indigo-500/20',
    },
    {
      id: 'smart-mode',
      title: 'Smart Mode',
      description: 'Auto-select best relayer',
      icon: CpuChipIcon,
      href: '/deposit?mode=smart',
      color: 'from-pink-500 to-rose-500',
      bgColor: 'from-pink-500/10 to-rose-500/10',
      borderColor: 'border-pink-500/20',
    },
  ];

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white">Quick Actions</h2>
        <div className="text-sm text-gray-400">Choose your transaction type</div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;
          
          return (
            <Link
              key={action.id}
              to={action.href}
              className={`group relative overflow-hidden rounded-lg bg-gradient-to-r ${action.bgColor} border ${action.borderColor} p-4 hover:scale-105 transition-all duration-200 hover:shadow-lg`}
            >
              <div className="flex items-start space-x-3">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-r ${action.color} flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow duration-200`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium group-hover:text-gray-100 transition-colors">
                    {action.title}
                  </h3>
                  <p className="text-gray-400 text-sm mt-1 group-hover:text-gray-300 transition-colors">
                    {action.description}
                  </p>
                </div>
              </div>
              
              {/* Hover effect overlay */}
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 to-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />
            </Link>
          );
        })}
      </div>
      
      {/* Additional info */}
      <div className="mt-6 p-4 bg-gray-800/30 rounded-lg border border-gray-700/50">
        <div className="flex items-center space-x-2 mb-2">
          <SparklesIcon className="w-4 h-4 text-purple-400" />
          <span className="text-purple-400 text-sm font-medium">Smart Routing</span>
        </div>
        <p className="text-gray-400 text-sm">
          Our intelligent system automatically selects the best relayer based on your transaction size, 
          privacy preferences, and current network conditions.
        </p>
      </div>
    </div>
  );
};

export default QuickActions;