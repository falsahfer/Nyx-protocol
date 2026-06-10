import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  EyeSlashIcon,
  ArrowDownIcon,
  ChartBarIcon,
  CogIcon,
  Bars3Icon,
  XMarkIcon,
  LockClosedIcon,
  CurrencyDollarIcon,
  SparklesIcon,
  ArrowsRightLeftIcon,
} from '@heroicons/react/24/outline';
import { useProMode } from '../contexts/ProModeContext';

const Layout = ({ children }) => {
  const location = useLocation();
  const { connected, publicKey } = useWallet();
  const { proMode, setProMode } = useProMode();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigation = [
    { name: 'Shield', href: '/', icon: EyeSlashIcon, desc: 'Convert SOL ↔ nSOL' },
    { name: 'LP Position', href: '/lp', icon: ChartBarIcon, desc: 'Your liquidity' },
    { name: 'Vault', href: '/vault', icon: LockClosedIcon, desc: 'Your savings' },
    { name: 'Deposit', href: '/deposit', icon: ArrowDownIcon, desc: 'Add funds' },
    { name: 'Lend & Borrow', href: '/lend', icon: CurrencyDollarIcon, desc: 'Earn on deposits' },
    { name: 'Stake', href: '/stake', icon: SparklesIcon, desc: 'Put nSOL to work' },
    { name: 'Analytics', href: '/analytics', icon: ChartBarIcon, desc: 'Stats & history' },
    { name: 'Settings', href: '/settings', icon: CogIcon, desc: 'Preferences' },
  ];

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const NavLink = ({ item, onClick }) => {
    const Icon = item.icon;
    const active = isActive(item.href);
    return (
      <Link
        to={item.href}
        onClick={onClick}
        className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
          active
            ? 'bg-purple-700/30 text-purple-200 border border-purple-600/25'
            : 'text-gray-500 hover:bg-gray-800/40 hover:text-gray-200'
        }`}
      >
        <Icon className={`w-5 h-5 flex-shrink-0 ${active ? 'text-purple-400' : 'text-gray-600 group-hover:text-gray-400'}`} />
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{item.name}</div>
          <div className="text-xs text-gray-600 truncate">{item.desc}</div>
        </div>
      </Link>
    );
  };

  const ProToggle = () => (
    <button
      onClick={() => setProMode(!proMode)}
      className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all duration-200 ${
        proMode
          ? 'border-purple-500 bg-purple-500/15 text-purple-300'
          : 'border-gray-700 bg-gray-900/40 text-gray-500 hover:border-gray-600 hover:text-gray-400'
      }`}
    >
      <ArrowsRightLeftIcon className="w-3.5 h-3.5" />
      <span>{proMode ? 'Pro Mode' : 'Simple Mode'}</span>
    </button>
  );

  const SidebarContent = ({ onNavClick }) => (
    <div className="flex flex-col h-full">
      <div className="flex items-center space-x-3 px-4 pt-6 pb-5">
        <div className="w-9 h-9 bg-gradient-to-br from-purple-700 to-violet-900 rounded-xl flex items-center justify-center shadow-lg nyx-glow flex-shrink-0">
          <span className="text-white font-bold text-base">N</span>
        </div>
        <div>
          <h1 className="text-white font-bold text-lg tracking-wide leading-none">Nyx</h1>
          <p className="text-purple-400 text-xs mt-0.5">Enter the dark</p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navigation.map((item) => (
          <NavLink key={item.name} item={item} onClick={onNavClick} />
        ))}
      </nav>

      {connected && publicKey && (
        <div className="px-3 pb-4 pt-3 border-t border-purple-900/20">
          <div className="bg-gray-900/50 border border-purple-900/15 rounded-lg p-2.5">
            <p className="text-gray-600 text-xs mb-0.5">Wallet</p>
            <p className="text-gray-300 text-xs font-mono">
              {publicKey.toString().slice(0, 8)}...{publicKey.toString().slice(-6)}
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 60%, #0d0d1a 100%)' }}>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64 bg-gray-950/95 backdrop-blur-sm border-r border-purple-900/20">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
            <SidebarContent onNavClick={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:block z-30">
        <div className="h-full bg-gray-950/60 backdrop-blur-sm border-r border-purple-900/15">
          <SidebarContent onNavClick={() => {}} />
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-60 min-h-screen flex flex-col">
        {/* Top bar */}
        <div className="sticky top-0 z-20 bg-gray-950/80 backdrop-blur-sm border-b border-purple-900/15">
          <div className="flex items-center justify-between px-4 py-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-500 hover:text-white mr-3"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>

            <div className="flex-1" />

            <div className="flex items-center space-x-3">
              <ProToggle />

              <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 bg-gray-900/60 border border-purple-900/15 rounded-full">
                <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" />
                <span className="text-gray-500 text-xs">Devnet</span>
              </div>

              <WalletMultiButton className="!bg-gradient-to-r !from-purple-700 !to-violet-900 hover:!from-purple-800 !hover:to-violet-950 !rounded-lg !text-sm !py-2 !px-4 !font-medium" />
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6">
          <div className="max-w-4xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Background glow */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-32 w-96 h-96 bg-purple-900/8 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-96 h-96 bg-violet-900/8 rounded-full blur-3xl" />
      </div>
    </div>
  );
};

export default Layout;
