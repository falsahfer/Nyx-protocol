import React, { useState } from 'react';
import { useProMode } from '../contexts/ProModeContext';

// ── Shared tiny components ──────────────────────────────────────────────────

const Tip = ({ text }) => (
  <span className="group relative inline-flex">
    <span className="ml-1 text-xs text-gray-600 hover:text-gray-400 border border-gray-700 hover:border-gray-600 rounded-full w-4 h-4 flex items-center justify-center font-bold cursor-help select-none transition-colors">?</span>
    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 text-xs bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-gray-300 z-50 opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
      {text}
    </span>
  </span>
);

const ProBox = ({ children }) => (
  <div className="mt-3 p-3 bg-gray-900/50 border border-purple-900/20 rounded-xl">
    <p className="text-xs text-purple-400/60 font-medium mb-2 flex items-center gap-1">
      <span>⚙</span> Pro Details
    </p>
    <div className="grid grid-cols-2 gap-x-4 gap-y-1">{children}</div>
  </div>
);

const ProRow = ({ label, value }) => (
  <>
    <span className="text-xs text-gray-600">{label}</span>
    <span className="text-xs text-gray-400 font-mono">{value}</span>
  </>
);

// ── Range bar visual ────────────────────────────────────────────────────────

const RangeBar = ({ min, max, current }) => {
  const inRange = current >= min && current <= max;
  const rawPct = ((current - min) / (max - min)) * 100;
  const pct = Math.max(3, Math.min(97, rawPct));

  return (
    <div className="mt-1">
      <div className="relative h-5 flex items-center">
        {/* Track */}
        <div className="w-full h-3 rounded-full overflow-hidden bg-gray-800">
          {inRange ? (
            <div className="h-full w-full bg-gradient-to-r from-green-700/60 via-green-500/50 to-green-700/60 rounded-full" />
          ) : (
            <div className="h-full w-full bg-gray-700/50 rounded-full" />
          )}
        </div>
        {/* Price indicator */}
        <div
          className={`absolute w-4 h-4 rounded-full border-2 shadow-lg transition-all -translate-x-1/2 ${
            inRange ? 'bg-green-400 border-green-200 shadow-green-500/40' : 'bg-yellow-400 border-yellow-200 shadow-yellow-500/40'
          }`}
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-600 mt-1 px-0.5">
        <span>${min.toLocaleString()}</span>
        <span>${max.toLocaleString()}</span>
      </div>
    </div>
  );
};

// ── Main page ───────────────────────────────────────────────────────────────

const LPDashboard = () => {
  const { proMode } = useProMode();

  // Mock LP position — swap with real data when on-chain LP is live
  const pos = {
    totalValue: 1425.60,
    earnings: { today: 4.20, total: 28.40, week: 29.40 },
    apy: 12.3,
    range: { min: 120, max: 170 },
    currentPrice: 142,
    inRange: true,
    token0: 'SOL', token1: 'USDC',
    deposited: { sol: 5.03, usdc: 284.0 },
    // Pro details
    feeTier: '0.05%',
    tickLower: -18862, tickUpper: 14732,
    liquidity: '14,872,304,912',
    poolAddress: 'HJPj...3Xkm',
    volume24h: 4_820_000,
    tvl: 38_400_000,
  };

  const inRangeColor = pos.inRange ? 'text-green-400' : 'text-yellow-400';
  const inRangeBg = pos.inRange ? 'bg-green-500/10 border-green-500/20' : 'bg-yellow-500/10 border-yellow-500/20';

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Your Liquidity Position</h1>
          <p className="text-gray-500 text-sm mt-0.5">SOL / USDC pool</p>
        </div>
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold ${inRangeBg} ${inRangeColor}`}>
          <span className={`w-2 h-2 rounded-full ${pos.inRange ? 'bg-green-400' : 'bg-yellow-400'} animate-pulse`} />
          {pos.inRange ? '✓ Your money is working right now' : '⚠ Not currently earning'}
        </div>
      </div>

      {/* Today's earnings — most prominent */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-6 text-center">
        <p className="text-gray-500 text-sm uppercase tracking-wider mb-1">You made today</p>
        <p className="text-6xl font-bold text-green-400 mb-1">${pos.earnings.today.toFixed(2)}</p>
        <p className="text-gray-500 text-sm">
          ${pos.earnings.total.toFixed(2)} earned since you opened this position
        </p>
        {proMode && (
          <ProBox>
            <ProRow label="APY" value={`${pos.apy}%`} />
            <ProRow label="7-day earnings" value={`$${pos.earnings.week.toFixed(2)}`} />
            <ProRow label="Volume 24h" value={`$${(pos.volume24h / 1e6).toFixed(1)}M`} />
            <ProRow label="Pool TVL" value={`$${(pos.tvl / 1e6).toFixed(1)}M`} />
          </ProBox>
        )}
      </div>

      {/* Range visual */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-white font-semibold">Your range</h3>
            <p className="text-gray-400 text-sm mt-0.5">
              SOL between <strong className="text-white">${pos.range.min}</strong> and <strong className="text-white">${pos.range.max}</strong>
              <Tip text="This is the price window where your money earns fees. If SOL stays between $120 and $170, you keep earning." />
            </p>
          </div>
          <div className={`text-right ${inRangeColor}`}>
            <p className="text-sm font-semibold">{pos.inRange ? 'In range ✓' : 'Out of range ⚠'}</p>
            <p className="text-xs text-gray-500">SOL now at ${pos.currentPrice}</p>
          </div>
        </div>

        <RangeBar min={pos.range.min} max={pos.range.max} current={pos.currentPrice} />

        <p className={`text-center text-sm font-medium mt-3 ${inRangeColor}`}>
          {pos.inRange
            ? `SOL is at $${pos.currentPrice} — right inside your range. Earning! 🟢`
            : `SOL is at $${pos.currentPrice} — outside your range. No fees right now. ⚠`}
        </p>

        {proMode && (
          <ProBox>
            <ProRow label="Tick lower" value={pos.tickLower.toLocaleString()} />
            <ProRow label="Tick upper" value={pos.tickUpper.toLocaleString()} />
            <ProRow label="Fee tier" value={pos.feeTier} />
            <ProRow label="Liquidity" value={pos.liquidity} />
          </ProBox>
        )}
      </div>

      {/* Position value */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-4">What's in your position</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Total value</p>
            <p className="text-2xl font-bold text-white">${pos.totalValue.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">SOL in pool</p>
            <p className="text-xl font-bold text-purple-300">{pos.deposited.sol}</p>
          </div>
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">USDC in pool</p>
            <p className="text-xl font-bold text-purple-300">${pos.deposited.usdc.toFixed(0)}</p>
          </div>
        </div>

        {proMode && (
          <ProBox>
            <ProRow label="Pool address" value={pos.poolAddress} />
            <ProRow label="Position NFT" value="Owned" />
          </ProBox>
        )}
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button className="bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 text-white font-semibold py-3.5 px-4 rounded-xl transition-all duration-200 nyx-glow">
          Add More
        </button>
        <button className="bg-gray-900/60 hover:bg-gray-800/60 border border-gray-700 hover:border-gray-600 text-white font-semibold py-3.5 px-4 rounded-xl transition-all duration-200">
          Take Out
        </button>
      </div>

    </div>
  );
};

export default LPDashboard;
