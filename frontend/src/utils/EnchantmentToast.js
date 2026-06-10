import toast from 'react-hot-toast';
import { SolFoundryMessages, EnchantmentUtils } from './SolFoundryMessages';

const NYX_TOAST_BASE = {
  background: 'linear-gradient(135deg, #0d0d1a 0%, #1a0a2e 100%)',
  color: '#e2e8f0',
  borderRadius: '12px',
};

export class EnchantmentToast {

  static enchantSuccess(amount, token, route, shieldCount = 0) {
    const flavor = EnchantmentUtils.getRandomFlavor(SolFoundryMessages.ENCHANT_SUCCESS_FLAVOR);
    const tokenLore = EnchantmentUtils.getTokenLore(token, 'enchant');
    const routeInfo = EnchantmentUtils.getChamberInfo(route);

    if (EnchantmentUtils.shouldShowRareEvent()) {
      const rareEvent = EnchantmentUtils.getRareEvent();
      return toast.success(
        () => (
          <div className="space-y-2">
            <div className="font-semibold text-purple-300 flex items-center">
              <span className="mr-2">✦</span>
              Absolute Darkness
            </div>
            <div className="text-sm text-gray-300">
              {`${amount} ${token} shielded with perfect coverage`}
            </div>
            <div className="text-xs text-purple-200 italic">{rareEvent}</div>
            <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
              {routeInfo.name} · {tokenLore}
            </div>
          </div>
        ),
        {
          duration: 8000,
          style: { ...NYX_TOAST_BASE, border: '2px solid #7c3aed', boxShadow: '0 0 30px rgba(124,58,237,0.4)' }
        }
      );
    }

    const progressionMessage = EnchantmentUtils.getProgressionMessage(shieldCount);
    if (progressionMessage) {
      setTimeout(() => {
        toast(
          () => (
            <div className="text-center space-y-2">
              <div className="font-semibold text-purple-300">Nyx Milestone</div>
              <div className="text-sm text-gray-400 italic">{progressionMessage}</div>
            </div>
          ),
          { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #6b21a8' } }
        );
      }, 2000);
    }

    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300">{SolFoundryMessages.ENCHANT_SUCCESS_TITLE}</div>
          <div className="text-sm text-gray-300">{SolFoundryMessages.ENCHANT_SUCCESS_BODY}</div>
          <div className="text-xs text-purple-200 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
            <div>{`${amount} ${token} · ${routeInfo.name}`}</div>
            <div className="italic">{tokenLore}</div>
          </div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static enchantError(errorType, details = '') {
    const error = SolFoundryMessages.ERRORS[errorType] || SolFoundryMessages.ERRORS.ARCANE_DISTURBANCE;
    const hint = EnchantmentUtils.getRandomFlavor(SolFoundryMessages.ENCHANT_FAILED_HINTS);

    return toast.error(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-red-400">{error.title}</div>
          <div className="text-sm text-gray-300">{error.message}</div>
          <div className="text-xs text-red-300 italic">{hint}</div>
          <div className="text-xs text-gray-500">{error.hint}</div>
          {details && (
            <div className="text-xs text-red-300 border-t border-gray-700 pt-1 mt-2">{details}</div>
          )}
        </div>
      ),
      { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #ef4444' } }
    );
  }

  static enchantPending(amount, token, route) {
    const flavor = EnchantmentUtils.getRandomFlavor(SolFoundryMessages.ENCHANT_PENDING_FLAVOR);
    const routeInfo = EnchantmentUtils.getChamberInfo(route);

    return toast.loading(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-400 mr-2"></div>
            {SolFoundryMessages.ENCHANT_PENDING_TITLE}
          </div>
          <div className="text-sm text-gray-300">{SolFoundryMessages.ENCHANT_PENDING_BODY}</div>
          <div className="text-xs text-purple-200 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
            {`${amount} ${token} · ${routeInfo.name}`}
          </div>
        </div>
      ),
      { style: { ...NYX_TOAST_BASE, border: '1px solid #7c3aed' } }
    );
  }

  static disenchantSuccess(amount, token, route) {
    const flavor = EnchantmentUtils.getRandomFlavor(SolFoundryMessages.DISENCHANT_SUCCESS_FLAVOR);
    const tokenLore = EnchantmentUtils.getTokenLore(token, 'disenchant');
    const routeInfo = EnchantmentUtils.getChamberInfo(route);

    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-green-400">{SolFoundryMessages.DISENCHANT_SUCCESS_TITLE}</div>
          <div className="text-sm text-gray-300">{SolFoundryMessages.DISENCHANT_SUCCESS_BODY}</div>
          <div className="text-xs text-green-300 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
            <div>{`${amount} ${token} · ${routeInfo.name}`}</div>
            <div className="italic">{tokenLore}</div>
          </div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static foundryStatus(status, routeName) {
    let config;
    switch (status) {
      case 'optimal':
        config = {
          title: SolFoundryMessages.FOUNDRY_OPTIMAL_TITLE,
          message: SolFoundryMessages.FOUNDRY_OPTIMAL_BODY,
          flavor: EnchantmentUtils.getRandomFlavor(SolFoundryMessages.FOUNDRY_OPTIMAL_FLAVOR),
          color: 'green', border: '#10b981'
        };
        break;
      case 'degraded':
        config = {
          title: SolFoundryMessages.FOUNDRY_DEGRADED_TITLE,
          message: SolFoundryMessages.FOUNDRY_DEGRADED_BODY,
          flavor: EnchantmentUtils.getRandomFlavor(SolFoundryMessages.FOUNDRY_DEGRADED_WARNING),
          color: 'yellow', border: '#f59e0b'
        };
        break;
      default:
        config = {
          title: SolFoundryMessages.FOUNDRY_OFFLINE_TITLE,
          message: SolFoundryMessages.FOUNDRY_OFFLINE_BODY,
          flavor: 'All shadow routes are currently unreachable.',
          color: 'red', border: '#ef4444'
        };
    }

    const toastFn = status === 'optimal' ? toast.success :
                    status === 'degraded' ? toast : toast.error;

    return toastFn(
      () => (
        <div className="space-y-2">
          <div className={`font-semibold text-${config.color}-400`}>{config.title}</div>
          <div className="text-sm text-gray-300">{config.message}</div>
          <div className={`text-xs text-${config.color}-300 italic`}>{config.flavor}</div>
          {routeName && (
            <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{routeName}</div>
          )}
        </div>
      ),
      { duration: status === 'offline' ? 8000 : 4000, style: { ...NYX_TOAST_BASE, border: `1px solid ${config.border}` } }
    );
  }

  static whisper() {
    const whisper = EnchantmentUtils.getRandomWhisper();
    return toast(
      () => (
        <div className="text-center">
          <div className="text-sm text-gray-300 italic">"{whisper}"</div>
          <div className="text-xs text-gray-600 mt-1">— Nyx speaks</div>
        </div>
      ),
      { duration: 4000, style: { ...NYX_TOAST_BASE, border: '1px solid #2d1b69', opacity: 0.9 } }
    );
  }

  static enchantmentSealed(txHash, amount, token) {
    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-green-400">{SolFoundryMessages.ENCHANT_CONFIRMED_TITLE}</div>
          <div className="text-sm text-gray-300">{SolFoundryMessages.ENCHANT_CONFIRMED_BODY}</div>
          <div className="text-xs text-purple-300 italic">The shadow is permanent and sealed.</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
            <div>{`${amount} ${token} shielded`}</div>
            <div className="font-mono">{txHash.slice(0, 8)}...{txHash.slice(-8)}</div>
          </div>
        </div>
      ),
      { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static welcomeEnchanter(shieldCount = 0) {
    const rank = EnchantmentUtils.getEnchanterRank(shieldCount);
    return toast(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300">Welcome to Nyx</div>
          <div className="text-sm text-gray-300">{rank}</div>
          <div className="text-xs text-purple-200 italic">Where your assets enter the dark.</div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #7c3aed' } }
    );
  }

  static chamberGuidance(routeType, reason) {
    const routeInfo = EnchantmentUtils.getChamberInfo(routeType);
    return toast(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300">{routeInfo.name} Selected</div>
          <div className="text-sm text-gray-300">{routeInfo.description}</div>
          <div className="text-xs text-purple-200 italic">{routeInfo.lore}</div>
          {reason && (
            <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{reason}</div>
          )}
        </div>
      ),
      { duration: 4000, style: { ...NYX_TOAST_BASE, border: '1px solid #6b21a8' } }
    );
  }

  static insufficientEssence(tokenSymbol, required, available) {
    return toast.error(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-red-400">Insufficient {tokenSymbol}</div>
          <div className="text-sm text-gray-300">
            You need {required} {tokenSymbol} but only have {available}.
          </div>
          <div className="text-xs text-gray-500">Reduce the amount or top up your wallet.</div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #ef4444' } }
    );
  }
}
