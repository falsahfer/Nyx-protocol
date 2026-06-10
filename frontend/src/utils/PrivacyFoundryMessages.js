/**
 * @title NyxPrivacyMessages
 * @notice Atmospheric message constants for Nyx privacy token shielding
 */

export const PrivacyFoundryMessages = {
  /*//////////////////////////////////////////////////////////////
                            SHIELDING
  //////////////////////////////////////////////////////////////*/

  WRAP_SUCCESS_TITLE: "Shield Complete",
  WRAP_SUCCESS_BODY: "Your tokens have entered the dark. The privacy layer is sealed.",
  WRAP_SUCCESS_FLAVOR: [
    "The shadow holds.",
    "Privacy sealed. No trace remains.",
    "The network forgets your path."
  ],

  WRAP_FAILED_TITLE: "Shield Failed",
  WRAP_FAILED_BODY: "The privacy layer could not be established.",
  WRAP_FAILED_HINTS: [
    "Insufficient balance for this amount.",
    "Network congestion disrupted the route.",
    "Shadow route connection lost."
  ],

  WRAP_PENDING_TITLE: "Entering the Dark",
  WRAP_PENDING_BODY: "Nyx routes your transaction through the shadows...",
  WRAP_PENDING_FLAVOR: [
    "Obscuring your digital footprint.",
    "The network bends to hide your path.",
    "Shadow protocols engaging."
  ],

  /*//////////////////////////////////////////////////////////////
                            UNSHIELDING
  //////////////////////////////////////////////////////////////*/

  UNWRAP_SUCCESS_TITLE: "Tokens Retrieved",
  UNWRAP_SUCCESS_BODY: "Your tokens emerge from the dark, privacy served.",
  UNWRAP_SUCCESS_FLAVOR: [
    "The shadow releases its hold.",
    "Assets return to the light.",
    "Privacy has served its purpose."
  ],

  UNWRAP_FAILED_TITLE: "Retrieval Failed",
  UNWRAP_FAILED_BODY: "The dark is not ready to release your tokens.",
  UNWRAP_FAILED_HINTS: [
    "Insufficient shielded balance.",
    "Network instability detected.",
    "Route synchronization failed."
  ],

  /*//////////////////////////////////////////////////////////////
                        ROUTE STATUS
  //////////////////////////////////////////////////////////////*/

  RELAYER_OPTIMAL_TITLE: "Optimal Shadow Path",
  RELAYER_OPTIMAL_BODY: "Nyx has found the perfect route through the dark.",
  RELAYER_OPTIMAL_FLAVOR: [
    "Maximum privacy depth achieved.",
    "Your path is untraceable.",
    "The network sees only noise."
  ],

  RELAYER_DEGRADED_TITLE: "Privacy Coverage Reduced",
  RELAYER_DEGRADED_BODY: "Some routes are offline. Privacy depth reduced.",
  RELAYER_DEGRADED_WARNING: [
    "Transaction visibility increased.",
    "Consider waiting for full coverage.",
    "Backup routes engaged."
  ],

  RELAYER_OFFLINE_TITLE: "Shadow Network Down",
  RELAYER_OFFLINE_BODY: "All Nyx shadow routes are currently unreachable.",
  RELAYER_OFFLINE_CTA: [
    "Retry Connection",
    "Use Standard Transaction"
  ],

  /*//////////////////////////////////////////////////////////////
                        TRANSACTION STATES
  //////////////////////////////////////////////////////////////*/

  TX_BROADCASTING_TITLE: "Routing Through Shadows",
  TX_BROADCASTING_BODY: "Your transaction disperses across the dark network...",

  TX_CONFIRMING_TITLE: "Confirmation Pending",
  TX_CONFIRMING_BODY: "The network validates your privacy-shielded transaction.",

  TX_CONFIRMED_TITLE: "Shield Sealed",
  TX_CONFIRMED_BODY: "Your transaction is confirmed and privacy-protected.",

  /*//////////////////////////////////////////////////////////////
                        NYX WHISPERS
  //////////////////////////////////////////////////////////////*/

  WHISPERS: [
    "The best privacy is invisible privacy.",
    "Your transactions leave no trace.",
    "The dark guards your secrets.",
    "Privacy is not hiding — it's freedom.",
    "The network sees only what you choose.",
    "True anonymity requires no explanation."
  ],

  /*//////////////////////////////////////////////////////////////
                        RECOGNITION LEVELS
  //////////////////////////////////////////////////////////////*/

  RECOGNITION: {
    NEWCOMER: "Nyx welcomes you to the dark.",
    REGULAR: "The shadows begin to know your shape.",
    VETERAN: "The dark knows you well.",
    LEGEND: "You have become one with the night."
  },

  /*//////////////////////////////////////////////////////////////
                        ERROR CATEGORIES
  //////////////////////////////////////////////////////////////*/

  ERRORS: {
    INSUFFICIENT_BALANCE: {
      title: "Insufficient Balance",
      message: "You don't have enough tokens for this shield amount.",
      hint: "Reduce the amount or top up your wallet."
    },
    NETWORK_ERROR: {
      title: "Network Disruption",
      message: "The Solana network is experiencing turbulence.",
      hint: "Wait for network stability to return."
    },
    RELAYER_ERROR: {
      title: "Route Disconnected",
      message: "The shadow route connection was lost.",
      hint: "Try again or switch to a different route."
    },
    WALLET_ERROR: {
      title: "Wallet Rejected",
      message: "Your wallet declined the transaction.",
      hint: "Approve the transaction in your wallet and try again."
    },
    SLIPPAGE_ERROR: {
      title: "Fees Too High",
      message: "Network fees exceeded your tolerance.",
      hint: "Increase slippage tolerance or try again later."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        SUCCESS VARIATIONS
  //////////////////////////////////////////////////////////////*/

  SUCCESS_VARIATIONS: {
    FAST: {
      title: "Instant Shield",
      message: "Your tokens entered the dark at lightning speed.",
      flavor: "The night moved fast."
    },
    CHEAP: {
      title: "Efficient Shield",
      message: "Privacy achieved with minimal fee cost.",
      flavor: "Nyx was generous."
    },
    SECURE: {
      title: "Maximum Privacy",
      message: "Your transaction achieved perfect shadow coverage.",
      flavor: "You are truly invisible."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        RARE MESSAGES
  //////////////////////////////////////////////////////////////*/

  RARE_EVENTS: [
    "This level of privacy was not meant to be witnessed.",
    "The shadow routes whisper your name with respect.",
    "You have achieved true digital anonymity.",
    "The dark bends to your will."
  ]
};

// Utility functions
export const MessageUtils = {
  getRandomFlavor: (flavorArray) => {
    return flavorArray[Math.floor(Math.random() * flavorArray.length)];
  },

  getRandomWhisper: () => {
    return PrivacyFoundryMessages.WHISPERS[
      Math.floor(Math.random() * PrivacyFoundryMessages.WHISPERS.length)
    ];
  },

  getRecognitionLevel: (transactionCount) => {
    if (transactionCount < 5) return PrivacyFoundryMessages.RECOGNITION.NEWCOMER;
    if (transactionCount < 25) return PrivacyFoundryMessages.RECOGNITION.REGULAR;
    if (transactionCount < 100) return PrivacyFoundryMessages.RECOGNITION.VETERAN;
    return PrivacyFoundryMessages.RECOGNITION.LEGEND;
  },

  shouldShowRareEvent: () => {
    return Math.random() < 0.05;
  },

  getRareEvent: () => {
    return PrivacyFoundryMessages.RARE_EVENTS[
      Math.floor(Math.random() * PrivacyFoundryMessages.RARE_EVENTS.length)
    ];
  }
};
