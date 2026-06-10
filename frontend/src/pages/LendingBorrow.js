import React, { useState, useMemo } from 'react';
import { useProMode } from '../contexts/ProModeContext';

const Tip = ({ text }) => (
  <span className="group relative inline-flex">
    <span className="ml-1 text-xs text-gray-600 hover:text-gray-400 border border-gray-700 rounded-full w-4 h-4 flex items-center justify-center font-bold cursor-help select-none">?</span>
    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 text-xs bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-gray-300 z-50 opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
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

// ── Health meter visual ─────────────────────────────────────────────────────

const HealthMeter = ({ usedPct }) => {
  // usedPct: 0-100 where 100 = liquidation
  const clamp = Math.max(0, Math.min(100, usedPct));
  let label, labelColor, emoji;
  if (clamp < 50) { label = 'Safe'; labelColor = 'text-green-400'; emoji = '✓'; }
  else if (clamp < 75) { label = 'Be careful'; labelColor = 'text-yellow-400'; emoji = '⚠'; }
  else { label = 'Danger!'; labelColor = 'text-red-400'; emoji = '🚨'; }

  const indicatorLeft = `calc(${clamp}% - 10px)`;

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-gray-400 flex items-center">
          Safety meter
          <Tip text="This bar shows how close you are to having your collateral taken (called 'liquidation'). Stay in the green zone and you're safe!" />
        </span>
        <span className={`text-base font-bold ${labelColor}`}>{emoji} {label}</span>
      </div>

      {/* Colored zones bar */}
      <div className="relative">
        <div className="h-5 rounded-full flex overflow-hidden">
          <div className="bg-green-600/70 rounded-l-full" style={{ width: '50%' }} />
          <div className="bg-yellow-500/70" style={{ width: '25%' }} />
          <div className="bg-red-600/70 rounded-r-full" style={{ width: '25%' }} />
        </div>

        {/* Position indicator */}
        <div
          className="absolute top-0 w-5 h-5 rounded-full bg-white border-2 border-gray-900 shadow-lg transition-all duration-500"
          style={{ left: indicatorLeft }}
        />

        <div className="flex justify-between text-xs text-gray-600 mt-1 px-0.5">
          <span>Safe 🟢</span>
          <span>Be careful 🟡</span>
          <span>🔴 Danger</span>
        </div>
      </div>
    </div>
  );
};

// ── Borrow limit visual bar ─────────────────────────────────────────────────

const BorrowMeter = ({ borrowed, maxBorrow }) => {
  const pct = maxBorrow > 0 ? Math.min(100, (borrowed / maxBorrow) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-2">
        <span className="text-gray-400">Borrowed</span>
        <span className="text-white font-medium">${borrowed.toFixed(0)} / ${maxBorrow.toFixed(0)}</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            pct < 50 ? 'bg-green-500' : pct < 75 ? 'bg-yellow-500' : 'bg-red-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs text-gray-600 mt-1">
        <span>$0</span>
        <span>Limit: ${maxBorrow.toFixed(0)}</span>
      </div>
    </div>
  );
};

// ── Main page ───────────────────────────────────────────────────────────────

const SOL_PRICE = 142;
const MAX_LTV = 0.70;
const LIQUIDATION_LTV = 0.82;

const LendingBorrow = () => {
  const { proMode } = useProMode();
  const [collateralUSD, setCollateralUSD] = useState(500);
  const [borrowUSD, setBorrowUSD] = useState(175);
  const [tab, setTab] = useState('borrow');

  const maxBorrow = collateralUSD * MAX_LTV;
  const liqThreshold = collateralUSD * LIQUIDATION_LTV;
  const usedPct = maxBorrow > 0 ? (borrowUSD / maxBorrow) * 100 : 0;
  const healthFactor = borrowUSD > 0 ? (liqThreshold / borrowUSD).toFixed(2) : '∞';
  const liqPrice = borrowUSD > 0 ? ((collateralUSD - borrowUSD / LIQUIDATION_LTV) / (collateralUSD / SOL_PRICE)).toFixed(2) : '—';

  const remaining = Math.max(0, maxBorrow - borrowUSD);

  const borrowPresets = [25, 50, 75].map(pct => ({
    label: `${pct}%`,
    value: Math.round(maxBorrow * pct / 100),
  }));

  return (
    <div className="space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Lend & Borrow</h1>
        <p className="text-gray-500 text-sm mt-0.5">Put up collateral, borrow against it, or earn interest</p>
      </div>

      {/* Tab selector */}
      <div className="flex bg-gray-900/60 border border-gray-700 rounded-xl p-1 gap-1">
        {['borrow', 'lend'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium capitalize transition-all ${
              tab === t
                ? 'bg-purple-700/40 text-purple-200 border border-purple-600/25'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {t === 'borrow' ? '💳 Borrow' : '🏦 Earn Interest'}
          </button>
        ))}
      </div>

      {tab === 'borrow' ? (
        <>
          {/* Plain-English summary */}
          <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
            <p className="text-gray-400 text-sm mb-4">Here's how it works in plain English:</p>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-gray-900/40 rounded-xl">
                <span className="text-xl">🔒</span>
                <div>
                  <p className="text-white font-medium">You put in</p>
                  <p className="text-2xl font-bold text-white">${collateralUSD.toLocaleString()}</p>
                  <p className="text-gray-500 text-xs">as collateral (stays yours, just locked while you borrow)</p>
                </div>
              </div>
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-purple-900/30 flex items-center justify-center text-purple-400">↓</div>
              </div>
              <div className="flex items-start gap-3 p-3 bg-purple-900/10 border border-purple-900/20 rounded-xl">
                <span className="text-xl">💰</span>
                <div>
                  <p className="text-white font-medium">You can borrow up to</p>
                  <p className="text-2xl font-bold text-purple-300">${maxBorrow.toFixed(0)}</p>
                  <p className="text-gray-500 text-xs">70% of your collateral value</p>
                </div>
              </div>
            </div>

            {/* Collateral slider */}
            <div className="mt-4">
              <label className="text-sm text-gray-400 block mb-2">
                Adjust collateral
                <Tip text="Collateral is the money you lock up as security. The more you put in, the more you can borrow." />
              </label>
              <input
                type="range" min={100} max={5000} step={50}
                value={collateralUSD}
                onChange={e => {
                  const c = Number(e.target.value);
                  setCollateralUSD(c);
                  setBorrowUSD(prev => Math.min(prev, c * MAX_LTV));
                }}
                className="w-full h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-purple-500"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>$100</span><span>${collateralUSD.toLocaleString()} selected</span><span>$5,000</span>
              </div>
            </div>

            {proMode && (
              <ProBox>
                <ProRow label="LTV max" value={`${(MAX_LTV * 100).toFixed(0)}%`} />
                <ProRow label="Liq. threshold" value={`${(LIQUIDATION_LTV * 100).toFixed(0)}%`} />
                <ProRow label="Collateral (SOL)" value={`${(collateralUSD / SOL_PRICE).toFixed(3)}`} />
                <ProRow label="Max borrow" value={`$${maxBorrow.toFixed(2)}`} />
              </ProBox>
            )}
          </div>

          {/* Health meter */}
          <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
            <HealthMeter usedPct={usedPct} />

            {proMode && (
              <ProBox>
                <ProRow label="Health factor" value={healthFactor} />
                <ProRow label="Liq. price (SOL)" value={`$${liqPrice}`} />
                <ProRow label="Used / Max LTV" value={`${(borrowUSD / collateralUSD * 100).toFixed(1)}% / ${(MAX_LTV * 100).toFixed(0)}%`} />
              </ProBox>
            )}
          </div>

          {/* Borrow amount */}
          <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
            <label className="text-white font-semibold block mb-1">
              How much do you want to borrow?
              <Tip text="You borrow money now and pay it back later, plus a little interest. Your locked collateral is returned when you repay." />
            </label>
            <p className="text-gray-500 text-sm mb-4">You can borrow up to <strong className="text-white">${maxBorrow.toFixed(0)}</strong></p>

            <BorrowMeter borrowed={borrowUSD} maxBorrow={maxBorrow} />

            <div className="mt-4 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-light">$</span>
              <input
                type="number"
                value={borrowUSD}
                onChange={e => setBorrowUSD(Math.min(Number(e.target.value), maxBorrow))}
                max={maxBorrow}
                className="w-full bg-gray-900/60 border border-gray-700 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl pl-8 pr-4 py-3 text-white text-xl font-bold transition-all"
              />
            </div>

            <div className="flex gap-2 mt-3">
              {borrowPresets.map(p => (
                <button
                  key={p.label}
                  onClick={() => setBorrowUSD(p.value)}
                  className="flex-1 py-2 text-xs text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 hover:border-purple-600/40 rounded-lg transition-all"
                >
                  {p.label} of limit
                  <br /><span className="text-gray-600">${p.value}</span>
                </button>
              ))}
            </div>

            <p className="text-gray-500 text-xs text-center mt-3">
              ${remaining.toFixed(0)} still available to borrow
            </p>
          </div>

          <button
            disabled={borrowUSD <= 0}
            className="w-full bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 disabled:from-gray-700 disabled:to-gray-800 disabled:opacity-50 text-white font-bold py-4 rounded-xl text-lg transition-all nyx-glow"
          >
            {borrowUSD > 0 ? `Borrow $${borrowUSD.toFixed(0)}` : 'Enter amount above'}
          </button>
        </>
      ) : (
        /* Lend tab */
        <div className="space-y-4">
          <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
            <h3 className="text-white font-semibold mb-2">Earn interest on your tokens</h3>
            <p className="text-gray-400 text-sm mb-4">
              Lend your tokens to other Nyx users and earn interest automatically.
            </p>
            <div className="space-y-3">
              {[
                { token: 'nSOL', rate: 4.2, icon: '◎' },
                { token: 'nUSDC', rate: 8.5, icon: '$' },
              ].map(asset => (
                <div key={asset.token} className="flex items-center justify-between p-4 bg-gray-900/40 border border-gray-700 rounded-xl hover:border-purple-600/30 transition-all cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-purple-900/30 rounded-full flex items-center justify-center text-purple-300 font-bold">
                      {asset.icon}
                    </div>
                    <div>
                      <p className="text-white font-medium">{asset.token}</p>
                      <p className="text-gray-500 text-xs">Lend to earn</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold">{asset.rate}%</p>
                    <p className="text-gray-600 text-xs">yearly rate</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="w-full bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 text-white font-bold py-4 rounded-xl text-lg transition-all nyx-glow">
            Start Earning Interest
          </button>
        </div>
      )}

    </div>
  );
};

export default LendingBorrow;
