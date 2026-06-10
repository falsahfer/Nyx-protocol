import toast from 'react-hot-toast';
import { PrivacyFoundryMessages, MessageUtils } from './PrivacyFoundryMessages';

const NYX_TOAST_BASE = {
  background: 'linear-gradient(135deg, #0d0d1a 0%, #1a0a2e 100%)',
  color: '#e2e8f0',
  borderRadius: '12px',
};

export class PrivacyToast {

  static wrapSuccess(amount, token, relayer, transactionCount = 0) {
    const flavor = MessageUtils.getRandomFlavor(PrivacyFoundryMessages.WRAP_SUCCESS_FLAVOR);

    if (MessageUtils.shouldShowRareEvent()) {
      const rareEvent = MessageUtils.getRareEvent();
      return toast.success(
        () => (
          <div className="space-y-2">
            <div className="font-semibold text-purple-300">{PrivacyFoundryMessages.WRAP_SUCCESS_TITLE}</div>
            <div className="text-sm text-gray-300">{`${amount} ${token} shielded via ${relayer}`}</div>
            <div className="text-xs text-purple-200 italic">{rareEvent}</div>
          </div>
        ),
        { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #7c3aed', boxShadow: '0 0 20px rgba(124,58,237,0.3)' } }
      );
    }

    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300">{PrivacyFoundryMessages.WRAP_SUCCESS_TITLE}</div>
          <div className="text-sm text-gray-300">{PrivacyFoundryMessages.WRAP_SUCCESS_BODY}</div>
          <div className="text-xs text-purple-200 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{`${amount} ${token} · ${relayer}`}</div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static wrapError(errorType, details = '') {
    const error = PrivacyFoundryMessages.ERRORS[errorType] || PrivacyFoundryMessages.ERRORS.NETWORK_ERROR;

    return toast.error(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-red-400">{error.title}</div>
          <div className="text-sm text-gray-300">{error.message}</div>
          <div className="text-xs text-gray-500">{error.hint}</div>
          {details && (
            <div className="text-xs text-red-300 border-t border-gray-700 pt-1 mt-2">{details}</div>
          )}
        </div>
      ),
      { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #ef4444' } }
    );
  }

  static wrapPending(amount, token, relayer) {
    const flavor = MessageUtils.getRandomFlavor(PrivacyFoundryMessages.WRAP_PENDING_FLAVOR);

    return toast.loading(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-400 mr-2"></div>
            {PrivacyFoundryMessages.WRAP_PENDING_TITLE}
          </div>
          <div className="text-sm text-gray-300">{PrivacyFoundryMessages.WRAP_PENDING_BODY}</div>
          <div className="text-xs text-purple-200 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{`${amount} ${token} · ${relayer}`}</div>
        </div>
      ),
      { style: { ...NYX_TOAST_BASE, border: '1px solid #7c3aed' } }
    );
  }

  static unwrapSuccess(amount, token, relayer) {
    const flavor = MessageUtils.getRandomFlavor(PrivacyFoundryMessages.UNWRAP_SUCCESS_FLAVOR);

    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-green-400">{PrivacyFoundryMessages.UNWRAP_SUCCESS_TITLE}</div>
          <div className="text-sm text-gray-300">{PrivacyFoundryMessages.UNWRAP_SUCCESS_BODY}</div>
          <div className="text-xs text-green-300 italic">{flavor}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{`${amount} ${token} · ${relayer}`}</div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static relayerStatus(status, relayerName) {
    let config;
    switch (status) {
      case 'optimal':
        config = {
          title: PrivacyFoundryMessages.RELAYER_OPTIMAL_TITLE,
          message: PrivacyFoundryMessages.RELAYER_OPTIMAL_BODY,
          flavor: MessageUtils.getRandomFlavor(PrivacyFoundryMessages.RELAYER_OPTIMAL_FLAVOR),
          color: 'green', border: '#10b981'
        };
        break;
      case 'degraded':
        config = {
          title: PrivacyFoundryMessages.RELAYER_DEGRADED_TITLE,
          message: PrivacyFoundryMessages.RELAYER_DEGRADED_BODY,
          flavor: MessageUtils.getRandomFlavor(PrivacyFoundryMessages.RELAYER_DEGRADED_WARNING),
          color: 'yellow', border: '#f59e0b'
        };
        break;
      default:
        config = {
          title: PrivacyFoundryMessages.RELAYER_OFFLINE_TITLE,
          message: PrivacyFoundryMessages.RELAYER_OFFLINE_BODY,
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
          {relayerName && (
            <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">{relayerName}</div>
          )}
        </div>
      ),
      { duration: status === 'offline' ? 8000 : 4000, style: { ...NYX_TOAST_BASE, border: `1px solid ${config.border}` } }
    );
  }

  static whisper() {
    const whisper = MessageUtils.getRandomWhisper();
    return toast(
      () => (
        <div className="text-center">
          <div className="text-sm text-gray-300 italic">"{whisper}"</div>
        </div>
      ),
      { duration: 3000, style: { ...NYX_TOAST_BASE, border: '1px solid #2d1b69', opacity: 0.9 } }
    );
  }

  static transactionConfirmed(txHash, amount, token) {
    return toast.success(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-green-400">{PrivacyFoundryMessages.TX_CONFIRMED_TITLE}</div>
          <div className="text-sm text-gray-300">{PrivacyFoundryMessages.TX_CONFIRMED_BODY}</div>
          <div className="text-xs text-gray-500 border-t border-gray-700 pt-1 mt-2">
            <div>{`${amount} ${token}`}</div>
            <div className="font-mono">{txHash.slice(0, 8)}...{txHash.slice(-8)}</div>
          </div>
        </div>
      ),
      { duration: 6000, style: { ...NYX_TOAST_BASE, border: '1px solid #10b981' } }
    );
  }

  static welcome(transactionCount = 0) {
    const recognition = MessageUtils.getRecognitionLevel(transactionCount);
    return toast(
      () => (
        <div className="space-y-2">
          <div className="font-semibold text-purple-300">Welcome to Nyx</div>
          <div className="text-sm text-gray-300">{recognition}</div>
          <div className="text-xs text-purple-200 italic">Where your assets enter the dark.</div>
        </div>
      ),
      { duration: 5000, style: { ...NYX_TOAST_BASE, border: '1px solid #7c3aed' } }
    );
  }
}
