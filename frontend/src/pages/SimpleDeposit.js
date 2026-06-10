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

const RISK_TIERS = [
  {
    id: 'turtle',
    emoji: '🐢',
    name: 'Turtle',
    tagline: 'Play it safe',
    desc: 'Lower earnings, but very stable. Great for money you might need back soon.',
    apy: 5.5,
    apyRange: '4–7%',
    color: 'green',
    borderActive: 'border-green-500',
    bgActive: 'bg-green-500/10',
    feeTier: '0.01% stable pool',
    range: 'Full range',
    slippage: '0.1%',
  },
  {
    id: 'fox',
    emoji: '🦊',
    name: 'Fox',
    tagline: 'Balanced approach',
    desc: 'Good earnings with some ups and downs. Best choice for most people.',
    apy: 12.0,
    apyRange: '10–14%',
    color: 'purple',
    borderActive: 'border-purple-500',
    bgActive: 'bg-purple-500/10',
    feeTier: '0.05% standard pool',
    range: 'Wide ±30%',
    slippage: '0.5%',
    recommended: true,
  },
  {
    id: 'eagle',
    emoji: '🦅',
    name: 'Eagle',
    tagline: 'Go big',
    desc: 'Highest earnings, but bigger swings. Best when you\'re watching closely.',
    apy: 22.0,
    apyRange: '18–28%',
    color: 'orange',
    borderActive: 'border-orange-500',
    bgActive: 'bg-orange-500/10',
    feeTier: '0.30% volatile pool',
    range: 'Tight ±10%',
    slippage: '1.0%',
  },
];

const SOL_PRICE = 142;

const SimpleDeposit = () => {
  const { proMode } = useProMode();
  const [usdAmount, setUsdAmount] = useState('');
  const [selectedTier, setSelectedTier] = useState('fox');
  const [token, setToken] = useState('SOL');

  const usd = parseFloat(usdAmount) || 0;
  const solAmount = (usd / SOL_PRICE).toFixed(4);
  const tier = RISK_TIERS.find(t => t.id === selectedTier);
  const monthlyEarnings = ((usd * tier.apy) / 100 / 12);
  const yearlyEarnings = (usd * tier.apy) / 100;

  const presets = ['$50', '$100', '$250', '$500'];

  return (
    <div className="space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Make a Deposit</h1>
        <p className="text-gray-500 text-sm mt-0.5">Put your money to work in the Nyx protocol</p>
      </div>

      {/* USD-first amount input */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <label className="block text-white font-semibold mb-3">How much do you want to deposit?</label>

        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-xl font-light">$</span>
          <input
            type="number"
            value={usdAmount}
            onChange={e => setUsdAmount(e.target.value)}
            placeholder="0"
            className="w-full bg-gray-900/60 border border-gray-700 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl pl-8 pr-16 py-4 text-white text-2xl font-bold placeholder-gray-700 transition-all"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">USD</span>
        </div>

        {/* Quick presets */}
        <div className="flex gap-2 mt-3">
          {presets.map(p => (
            <button
              key={p}
              onClick={() => setUsdAmount(p.replace('$', ''))}
              className="flex-1 py-2 text-sm text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 hover:border-purple-600/40 rounded-lg transition-all"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Crypto equivalent */}
        {usd > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex gap-2">
              {['SOL', 'USDC'].map(t => (
                <button
                  key={t}
                  onClick={() => setToken(t)}
                  className={`px-3 py-1 text-xs rounded-full border transition-all ${
                    token === t
                      ? 'border-purple-500 bg-purple-500/15 text-purple-300'
                      : 'border-gray-700 text-gray-500 hover:border-gray-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="text-gray-500 text-sm">
              = {token === 'SOL' ? `${solAmount} SOL` : `${usd.toFixed(2)} USDC`}
              <span className="text-gray-700 text-xs ml-2">at current price</span>
            </p>
          </div>
        )}
      </div>

      {/* Risk tier selection */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <label className="block text-white font-semibold mb-4">
          Pick your risk level
          <Tip text="Higher risk usually means higher earnings, but your money can go up and down more. Pick what feels comfortable." />
        </label>

        <div className="space-y-3">
          {RISK_TIERS.map(t => {
            const monthly = usd > 0 ? ((usd * t.apy) / 100 / 12).toFixed(2) : null;
            const isSelected = selectedTier === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedTier(t.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                  isSelected
                    ? `${t.borderActive} ${t.bgActive}`
                    : 'border-gray-700 bg-gray-900/30 hover:border-gray-600'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{t.emoji}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-white font-semibold">{t.name}</p>
                        {t.recommended && (
                          <span className="text-xs bg-purple-700 text-purple-100 px-2 py-0.5 rounded-full">
                            Most popular
                          </span>
                        )}
                      </div>
                      <p className="text-gray-500 text-xs mt-0.5">{t.tagline}</p>
                    </div>
                  </div>
                  {monthly ? (
                    <div className="text-right">
                      <p className="text-green-400 font-bold">${monthly}/mo</p>
                      {proMode && <p className="text-xs text-gray-600">{t.apyRange} APY</p>}
                    </div>
                  ) : (
                    proMode && <p className="text-xs text-gray-600 text-right">{t.apyRange} APY</p>
                  )}
                </div>

                <p className="text-gray-400 text-sm mt-2 ml-11">{t.desc}</p>

                {isSelected && proMode && (
                  <ProBox>
                    <ProRow label="Fee tier" value={t.feeTier} />
                    <ProRow label="Price range" value={t.range} />
                    <ProRow label="Slippage" value={t.slippage} />
                    <ProRow label="APY" value={t.apyRange} />
                  </ProBox>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Earnings estimate */}
      {usd > 0 && (
        <div className="bg-green-500/8 border border-green-500/20 rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Your estimated earnings</h3>
          <div className="flex items-center justify-between">
            <div className="text-center">
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Per month</p>
              <p className="text-3xl font-bold text-green-400">${monthlyEarnings.toFixed(2)}</p>
            </div>
            <div className="text-gray-700 text-2xl">→</div>
            <div className="text-center">
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Per year</p>
              <p className="text-2xl font-bold text-green-400">${yearlyEarnings.toFixed(2)}</p>
            </div>
            <div className="text-gray-700 text-2xl">→</div>
            <div className="text-center">
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">In 3 years</p>
              <p className="text-2xl font-bold text-white">${(usd + yearlyEarnings * 3).toFixed(0)}</p>
            </div>
          </div>
          <p className="text-gray-600 text-xs text-center mt-3">
            Based on {tier.emoji} {tier.name} tier
            {proMode ? ` at ${tier.apy}% APY` : ''}
            . Estimates may vary with market conditions.
          </p>

          {proMode && (
            <ProBox>
              <ProRow label="APY" value={`${tier.apy}%`} />
              <ProRow label="Daily earnings" value={`$${((usd * tier.apy) / 100 / 365).toFixed(3)}`} />
              <ProRow label="Break-even" value="Day 1 (compound daily)" />
              <ProRow label="Strategy" value={tier.feeTier} />
            </ProBox>
          )}
        </div>
      )}

      {/* CTA button */}
      <button
        disabled={usd <= 0}
        className="w-full bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 disabled:from-gray-700 disabled:to-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl text-lg transition-all duration-200 nyx-glow"
      >
        {usd > 0
          ? `Put $${usd.toFixed(2)} to Work ${tier.emoji}`
          : 'Enter an amount above'}
      </button>

      <p className="text-center text-gray-600 text-xs">
        0.5% protocol fee applies · You can withdraw anytime
      </p>

    </div>
  );
};

export default SimpleDeposit;
