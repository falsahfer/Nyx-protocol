import React, { useState } from 'react';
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

const TIERS = [
  {
    id: 'flexible',
    emoji: '🌊',
    name: 'Flexible',
    lockup: 'No lockup',
    lockupDesc: 'Withdraw anytime, no waiting',
    apy: 6,
    color: 'blue',
    borderActive: 'border-blue-500',
    bgActive: 'bg-blue-500/8',
    badge: null,
    lockDays: 0,
  },
  {
    id: 'standard',
    emoji: '⭐',
    name: 'Standard',
    lockup: 'Lock 30 days',
    lockupDesc: 'Wait 30 days to withdraw',
    apy: 10,
    color: 'purple',
    borderActive: 'border-purple-500',
    bgActive: 'bg-purple-500/8',
    badge: 'Most popular',
    lockDays: 30,
  },
  {
    id: 'committed',
    emoji: '🔒',
    name: 'Committed',
    lockup: 'Lock 90 days',
    lockupDesc: 'Wait 90 days to withdraw',
    apy: 14,
    color: 'yellow',
    borderActive: 'border-yellow-500',
    bgActive: 'bg-yellow-500/8',
    badge: 'Best rate',
    lockDays: 90,
  },
];

const SOL_PRICE = 142;
const TOTAL_STAKED_USD = 3_500_000;
const PROTOCOL_WEEKLY_EARNINGS = 12_847;

const Staking = () => {
  const { proMode } = useProMode();
  const [nsol, setNsol] = useState('');
  const [selectedTier, setSelectedTier] = useState('standard');
  const [staked, setStaked] = useState(null);

  const nsolNum = parseFloat(nsol) || 0;
  const usdValue = nsolNum * SOL_PRICE;
  const tier = TIERS.find(t => t.id === selectedTier);

  const monthlyEarnings = (usdValue * tier.apy) / 100 / 12;
  const dailyEarnings = (usdValue * tier.apy) / 100 / 365;
  const userSharePct = TOTAL_STAKED_USD > 0 ? (usdValue / TOTAL_STAKED_USD) * 100 : 0;

  // Mock existing stake
  const myStake = {
    nsol: 10,
    usd: 10 * SOL_PRICE,
    tier: 'flexible',
    dailyEarnings: 0.84,
    sharePct: 0.04,
    totalEarned: 12.60,
  };

  const handleStake = () => {
    if (nsolNum <= 0) return;
    setStaked({ nsol: nsolNum, tier: selectedTier, daily: dailyEarnings });
  };

  return (
    <div className="space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Put your nSOL to work</h1>
        <p className="text-gray-500 text-sm mt-0.5">Stake nSOL to earn a share of Nyx protocol earnings</p>
      </div>

      {/* Protocol earnings banner */}
      <div className="bg-purple-900/15 border border-purple-700/25 rounded-2xl p-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">
              Nyx earned this week
              <Tip text="Every time someone uses Nyx to shield tokens, a small fee goes to the protocol. Stakers share this pot." />
            </p>
            <p className="text-3xl font-bold text-white">${PROTOCOL_WEEKLY_EARNINGS.toLocaleString()}</p>
          </div>
          <div className="text-center border-l border-purple-800/30 pl-4">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Your stake earns</p>
            <p className="text-3xl font-bold text-green-400">${myStake.dailyEarnings.toFixed(2)}/day</p>
            <p className="text-gray-500 text-xs mt-1">You own {myStake.sharePct}% of Nyx earnings</p>
          </div>
        </div>

        {proMode && (
          <ProBox>
            <ProRow label="Total staked" value={`$${(TOTAL_STAKED_USD / 1e6).toFixed(1)}M`} />
            <ProRow label="My share" value={`${myStake.sharePct}%`} />
            <ProRow label="Total earned" value={`$${myStake.totalEarned.toFixed(2)}`} />
            <ProRow label="Protocol fee" value="0.5% per shield" />
          </ProBox>
        )}
      </div>

      {/* Current stake summary */}
      {myStake.nsol > 0 && (
        <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Your current stake</h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌊</span>
              <div>
                <p className="text-white font-semibold">{myStake.nsol} nSOL staked</p>
                <p className="text-gray-500 text-sm">${myStake.usd.toLocaleString()} · {TIERS.find(t => t.id === myStake.tier)?.name} tier</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-green-400 font-bold">+${myStake.dailyEarnings.toFixed(2)}/day</p>
              <p className="text-gray-500 text-xs">all time: ${myStake.totalEarned.toFixed(2)}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button className="flex-1 py-2 text-sm text-white bg-gray-800/60 hover:bg-gray-700/60 border border-gray-700 rounded-lg transition-all">
              Claim Earnings
            </button>
            <button className="flex-1 py-2 text-sm text-gray-400 hover:text-white bg-gray-800/30 border border-gray-700 rounded-lg transition-all">
              Unstake
            </button>
          </div>
        </div>
      )}

      {/* Amount input */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <label className="text-white font-semibold block mb-1">
          How much nSOL do you want to stake?
        </label>
        <p className="text-gray-500 text-sm mb-4">More staked = bigger share of Nyx earnings</p>

        <div className="relative">
          <input
            type="number"
            value={nsol}
            onChange={e => setNsol(e.target.value)}
            placeholder="0"
            className="w-full bg-gray-900/60 border border-gray-700 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 rounded-xl pl-4 pr-20 py-4 text-white text-2xl font-bold placeholder-gray-700 transition-all"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">nSOL</span>
        </div>
        {nsolNum > 0 && (
          <p className="text-gray-500 text-sm mt-2">= ${usdValue.toLocaleString()} at current price</p>
        )}

        <div className="flex gap-2 mt-3">
          {[1, 5, 10, 25].map(n => (
            <button
              key={n}
              onClick={() => setNsol(String(n))}
              className="flex-1 py-2 text-xs text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 hover:border-purple-600/40 rounded-lg transition-all"
            >
              {n} nSOL
            </button>
          ))}
        </div>
      </div>

      {/* Tier cards */}
      <div className="bg-gray-950/60 border border-purple-900/25 rounded-2xl p-5">
        <label className="text-white font-semibold block mb-4">
          Choose how long to stake
          <Tip text="Longer lockups give you higher earnings. Flexible means you can always take out your nSOL." />
        </label>

        <div className="space-y-3">
          {TIERS.map(t => {
            const monthly = nsolNum > 0 ? ((usdValue * t.apy) / 100 / 12).toFixed(2) : null;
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
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{t.emoji}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-white font-semibold">{t.name}</p>
                        {t.badge && (
                          <span className="text-xs bg-purple-700 text-purple-100 px-2 py-0.5 rounded-full">
                            {t.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-500 text-xs">{t.lockup} · {t.lockupDesc}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {monthly ? (
                      <>
                        <p className="text-green-400 font-bold">${monthly}/mo</p>
                        {proMode && <p className="text-xs text-gray-600">{t.apy}% APY</p>}
                      </>
                    ) : (
                      <p className="text-gray-600 text-sm">{proMode ? `${t.apy}% APY` : '—'}</p>
                    )}
                  </div>
                </div>

                {isSelected && proMode && (
                  <ProBox>
                    <ProRow label="APY" value={`${t.apy}%`} />
                    <ProRow label="Lock period" value={t.lockDays === 0 ? 'None' : `${t.lockDays} days`} />
                    <ProRow label="Daily earnings" value={nsolNum > 0 ? `$${((usdValue * t.apy) / 100 / 365).toFixed(3)}` : '—'} />
                    <ProRow label="Compound" value="Daily" />
                  </ProBox>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Earnings preview */}
      {nsolNum > 0 && (
        <div className="bg-green-500/8 border border-green-500/20 rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">
            {tier.emoji} {tier.name} — your earnings estimate
          </h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Per day</p>
              <p className="text-xl font-bold text-green-400">${dailyEarnings.toFixed(3)}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Per month</p>
              <p className="text-xl font-bold text-green-400">${monthlyEarnings.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Your share</p>
              <p className="text-xl font-bold text-white">{userSharePct.toFixed(3)}%</p>
            </div>
          </div>
          <p className="text-center text-gray-600 text-xs mt-3">
            You would own {userSharePct.toFixed(3)}% of all Nyx protocol earnings
          </p>
        </div>
      )}

      {/* Success state */}
      {staked && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-5 text-center">
          <p className="text-3xl mb-2">🎉</p>
          <p className="text-white font-bold text-lg">You're staking {staked.nsol} nSOL!</p>
          <p className="text-green-400 text-sm mt-1">Earning ~${staked.daily.toFixed(3)} per day</p>
          <button onClick={() => setStaked(null)} className="mt-3 text-xs text-gray-500 hover:text-gray-400">
            Stake more
          </button>
        </div>
      )}

      {!staked && (
        <button
          onClick={handleStake}
          disabled={nsolNum <= 0}
          className="w-full bg-gradient-to-r from-purple-700 to-violet-900 hover:from-purple-800 hover:to-violet-950 disabled:from-gray-700 disabled:to-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl text-lg transition-all nyx-glow"
        >
          {nsolNum > 0
            ? `Start Earning — Stake ${nsolNum} nSOL ${tier.emoji}`
            : 'Enter an amount above'}
        </button>
      )}

    </div>
  );
};

export default Staking;
