import React from 'react';
import { useProMode } from '../contexts/ProModeContext';

const Tip = ({ text }) => (
  <span className="group relative inline-flex">
    <span className="ml-1 text-xs text-gray-600 hover:text-gray-400 border border-gray-700 rounded-full w-4 h-4 flex items-center justify-center font-bold cursor-help select-none">?</span>
    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 text-xs bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-gray-300 z-50 opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
      {text}
    </span>
  </span>
);

const ProBox = ({ children }) => (
  <div className="mt-3 p-3 bg-gray-900/50 border border-purple-900/20 rounded-xl">
    <p className="text-xs text-purple-400/60 font-medium mb-2">⚙ Pro Details</p>
    <div className="grid grid-cols-2 gap-x-4 gap-y-1">{children}</div>
  </div>
);

const ProRow = ({ label, value }) => (
  <>
    <span className="text-xs text-gray-600">{label}</span>
    <span className="text-xs text-gray-400 font-mono">{value}</span>
  </>
);

// SVG circular progress ring
const SavingsRing = ({ percent, valueFmt }) => {
  const size = 160;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (percent / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1a0a2e" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#vaultGrad)" strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="vaultGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6b21a8" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold text-white">{valueFmt}</span>
        <span className="text-xs text-gray-500">saved</span>
      </div>
    </div>
  );
};

const VaultDashboard = () => {
  const { proMode } = useProMode();

  const vault = {
    balanceUSD: 847.20,
    balanceSOL: 5.97,
    earnings: { day: 2.30, month: 69.00, total: 14.80 },
    fillPercent: 68,
    strategy: { icon: '🛡', name: 'Safe & Steady', desc: 'Low risk, steady growth' },
    apy: 5.5,
    contractAddress: 'NYxV...9mPq',
    totalVaultTVL: 4_200_000,
    sharePercent: 0.02,
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Your Vault</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your private savings, working for you</p>
      </div>

      {/* Savings visual + big number */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <SavingsRing percent={vault.fillPercent} valueFmt={`$${Math.round(vault.balanceUSD)}`} />

          <div className="flex-1 text-center sm:text-left">
            <p className="text-gray-500 text-sm uppercase tracking-wider mb-1">Your savings</p>
            <p className="text-4xl font-bold text-white">${vault.balanceUSD.toFixed(2)}</p>
            <p className="text-gray-400 text-sm mt-1">{vault.balanceSOL} nSOL</p>

            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-xs text-gray-500 mb-0.5">Today</p>
                <p className="text-xl font-bold text-green-400">+${vault.earnings.day.toFixed(2)}</p>
              </div>
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 text-center">
                <p className="text-xs text-gray-500 mb-0.5">This month</p>
                <p className="text-xl font-bold text-green-400">+${vault.earnings.month.toFixed(0)}</p>
              </div>
            </div>

            {proMode && (
              <ProBox>
                <ProRow label="APY" value={`${vault.apy}%`} />
                <ProRow label="Total earned" value={`$${vault.earnings.total.toFixed(2)}`} />
                <ProRow label="Your share" value={`${vault.sharePercent}%`} />
                <ProRow label="Vault TVL" value={`$${(vault.totalVaultTVL / 1e6).toFixed(1)}M`} />
              </ProBox>
            )}
          </div>
        </div>
      </div>

      {/* Strategy card */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-3">Your strategy</h3>
        <div className="flex items-center space-x-4 p-4 bg-purple-900/10 border border-purple-900/20 rounded-xl">
          <span className="text-3xl">{vault.strategy.icon}</span>
          <div>
            <p className="text-white font-semibold">{vault.strategy.name}</p>
            <p className="text-gray-400 text-sm">{vault.strategy.desc}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-green-400 font-semibold text-sm">+${vault.earnings.month.toFixed(0)}/mo</p>
            {proMode && <p className="text-xs text-gray-600">{vault.apy}% APY</p>}
          </div>
        </div>

        {proMode && (
          <ProBox>
            <ProRow label="Contract" value={vault.contractAddress} />
            <ProRow label="Strategy type" value="Conservative yield" />
          </ProBox>
        )}
      </div>

      {/* What you've earned */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-4">Earnings so far</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Today</p>
            <p className="text-xl font-bold text-green-400">+${vault.earnings.day.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">This month</p>
            <p className="text-xl font-bold text-green-400">+${vault.earnings.month.toFixed(0)}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">All time</p>
            <p className="text-xl font-bold text-white">+${vault.earnings.total.toFixed(2)}</p>
          </div>
        </div>
        <p className="text-center text-gray-600 text-xs mt-3">
          At this rate, you earn ${(vault.earnings.day * 365).toFixed(0)} per year 🎉
        </p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button className="bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 text-white font-semibold py-3.5 rounded-xl transition-all duration-200 nyx-glow">
          Add More
        </button>
        <button className="bg-gray-900/60 hover:bg-gray-800/60 border border-gray-700 hover:border-gray-600 text-white font-semibold py-3.5 rounded-xl transition-all duration-200">
          Take Out
        </button>
      </div>

    </div>
  );
};

export default VaultDashboard;
