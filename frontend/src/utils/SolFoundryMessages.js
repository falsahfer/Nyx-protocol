/**
 * @title NyxMessages
 * @notice Message constants for the Nyx privacy shielding protocol
 */

export const SolFoundryMessages = {
  /*//////////////////////////////////////////////////////////////
                            SHIELDING
  //////////////////////////////////////////////////////////////*/

  ENCHANT_SUCCESS_TITLE: "Shield Complete",
  ENCHANT_SUCCESS_BODY: "Your tokens have entered the dark. The privacy layer is sealed.",
  ENCHANT_SUCCESS_FLAVOR: [
    "The shadow holds.",
    "Darkness accepted your offering.",
    "Nyx remembers nothing.",
    "The dark bends to your will.",
    "Your tokens vanish into the night.",
    "Privacy sealed. No trace remains."
  ],

  ENCHANT_FAILED_TITLE: "Shield Failed",
  ENCHANT_FAILED_BODY: "The privacy layer could not be established.",
  ENCHANT_FAILED_HINTS: [
    "Insufficient balance for this amount.",
    "Network congestion disrupted the route.",
    "Shadow route unavailable.",
    "Nyx rejected the submission.",
    "Dark protocol interrupted.",
    "The shield could not hold."
  ],

  ENCHANT_PENDING_TITLE: "Entering the Dark",
  ENCHANT_PENDING_BODY: "Nyx routes your transaction through the shadows...",
  ENCHANT_PENDING_FLAVOR: [
    "The dark opens before you.",
    "Shadow routes activating.",
    "Privacy layer forming.",
    "Nyx draws your tokens in.",
    "The night wraps around your assets.",
    "Darkness weaves its shield."
  ],

  /*//////////////////////////////////////////////////////////////
                            UNSHIELDING
  //////////////////////////////////////////////////////////////*/

  DISENCHANT_SUCCESS_TITLE: "Tokens Retrieved",
  DISENCHANT_SUCCESS_BODY: "Your tokens emerge from the dark, privacy served.",
  DISENCHANT_SUCCESS_FLAVOR: [
    "The shadow releases its hold.",
    "Assets return to the light.",
    "Nyx lets go gracefully.",
    "The dark yields what you asked.",
    "Privacy has served its purpose.",
    "The night dissolves into dawn."
  ],

  DISENCHANT_FAILED_TITLE: "Retrieval Failed",
  DISENCHANT_FAILED_BODY: "The dark is not ready to release your tokens.",
  DISENCHANT_FAILED_HINTS: [
    "Insufficient shielded balance.",
    "Network instability detected.",
    "Shadow route synchronization failed.",
    "Nyx holds on a moment longer.",
    "The dark resists — try again.",
    "Protocol lock still active."
  ],

  /*//////////////////////////////////////////////////////////////
                        NETWORK STATUS
  //////////////////////////////////////////////////////////////*/

  FOUNDRY_OPTIMAL_TITLE: "Nyx at Full Depth",
  FOUNDRY_OPTIMAL_BODY: "All shadow routes are operational.",
  FOUNDRY_OPTIMAL_FLAVOR: [
    "The dark is deep and clear.",
    "Perfect shadow coverage.",
    "All routes pulse in sync.",
    "Nyx operates at peak depth.",
    "The night is absolute.",
    "Darkness flows without friction."
  ],

  FOUNDRY_DEGRADED_TITLE: "Shadow Coverage Reduced",
  FOUNDRY_DEGRADED_BODY: "Some routes are offline. Privacy depth reduced.",
  FOUNDRY_DEGRADED_WARNING: [
    "Privacy quality may vary.",
    "Consider waiting for full coverage.",
    "Backup routes compensating.",
    "Nyx operates at reduced depth.",
    "Some paths flicker.",
    "Shadow flow is disrupted."
  ],

  FOUNDRY_OFFLINE_TITLE: "Nyx Dormant",
  FOUNDRY_OFFLINE_BODY: "All shadow routes are unreachable. Shielding unavailable.",
  FOUNDRY_OFFLINE_CTA: [
    "Retry Connection",
    "Use Standard Route"
  ],

  /*//////////////////////////////////////////////////////////////
                        TRANSACTION STATES
  //////////////////////////////////////////////////////////////*/

  ENCHANT_BROADCASTING_TITLE: "Routing Through Shadows",
  ENCHANT_BROADCASTING_BODY: "Your transaction disperses across the dark network...",

  ENCHANT_CONFIRMING_TITLE: "Shield Confirming",
  ENCHANT_CONFIRMING_BODY: "The network validates your privacy layer.",

  ENCHANT_CONFIRMED_TITLE: "Shield Sealed",
  ENCHANT_CONFIRMED_BODY: "Your tokens are now cloaked in the dark.",

  /*//////////////////////////////////////////////////////////////
                        NYX WHISPERS
  //////////////////////////////////////////////////////////////*/

  WHISPERS: [
    "The dark keeps no records.",
    "Nyx was not built — she was summoned.",
    "The best privacy is invisible privacy.",
    "The night grows quieter when watched.",
    "Nyx remembers careful hands.",
    "True darkness requires no explanation.",
    "The shadow adjusts to your presence.",
    "Some shields wish to be permanent.",
    "Privacy is not hiding — it is freedom.",
    "The dark chooses its own wisely.",
    "Every token has a story only you should know.",
    "Power over your own data — that is Nyx."
  ],

  /*//////////////////////////////////////////////////////////////
                        RECOGNITION LEVELS
  //////////////////////////////////////////////////////////////*/

  RECOGNITION: {
    APPRENTICE: "Nyx accepts your first step into the dark.",
    ADEPT: "The shadows begin to know your shape.",
    MASTER: "Nyx recognizes your commitment to privacy.",
    GRANDMASTER: "The dark bends to your command.",
    ARCHENCHANTOR: "You have become one with the night."
  },

  /*//////////////////////////////////////////////////////////////
                        ERROR CATEGORIES
  //////////////////////////////////////////////////////////////*/

  ERRORS: {
    INSUFFICIENT_ESSENCE: {
      title: "Insufficient Balance",
      message: "You don't have enough tokens for this shield amount.",
      hint: "Reduce the amount or top up your wallet."
    },
    ARCANE_DISTURBANCE: {
      title: "Network Disruption",
      message: "The Solana network is experiencing turbulence.",
      hint: "Wait a moment and try again."
    },
    FOUNDRY_DISCONNECTION: {
      title: "Route Disconnected",
      message: "The shadow route connection was lost.",
      hint: "Try a different route or retry."
    },
    RITUAL_REJECTED: {
      title: "Transaction Rejected",
      message: "Your wallet declined the transaction.",
      hint: "Approve the transaction in your wallet and try again."
    },
    POWER_OVERFLOW: {
      title: "Slippage Too High",
      message: "Network fees exceeded your tolerance.",
      hint: "Increase slippage tolerance or try again later."
    },
    SIGIL_MISALIGNMENT: {
      title: "Route Misconfigured",
      message: "The shadow route is not properly configured.",
      hint: "Try a different route."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        SUCCESS VARIATIONS
  //////////////////////////////////////////////////////////////*/

  SUCCESS_VARIATIONS: {
    SWIFT: {
      title: "Instant Shield",
      message: "Your tokens entered the dark with exceptional speed.",
      flavor: "The night moved fast."
    },
    EFFICIENT: {
      title: "Optimal Shield",
      message: "Privacy achieved with minimal fee cost.",
      flavor: "Nyx smiled on your efficiency."
    },
    PERFECT: {
      title: "Flawless Shield",
      message: "Your transaction achieved perfect shadow coverage.",
      flavor: "Even Nyx is impressed."
    },
    LEGENDARY: {
      title: "Absolute Darkness",
      message: "Your shield is beyond traceable.",
      flavor: "The night itself bows."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        RARE EVENTS
  //////////////////////////////////////////////////////////////*/

  RARE_EVENTS: [
    "This level of privacy was not meant to be witnessed.",
    "Nyx has only ever failed once.",
    "The dark opens wider for you.",
    "Your shield resonates through the network.",
    "Legends whisper of such shielding.",
    "Nyx grants you a fragment of true darkness.",
    "The shadows part, then close behind you.",
    "The old protocols take notice."
  ],

  /*//////////////////////////////////////////////////////////////
                        TOKEN LORE
  //////////////////////////////////////////////////////////////*/

  TOKEN_LORE: {
    SOL: {
      enchant: "SOL enters the dark as nSOL.",
      disenchant: "nSOL returns to native SOL.",
      flavor: "Solana's heartbeat, shielded."
    },
    USDC: {
      enchant: "USDC crystallizes into nUSDC in the dark.",
      disenchant: "nUSDC dissolves back to USDC.",
      flavor: "Stable value, unstable trail."
    },
    USDT: {
      enchant: "USDT anchors itself in Nyx's vault.",
      disenchant: "The anchor lifts, freeing bound value.",
      flavor: "Stability forged in the dark."
    },
    RAY: {
      enchant: "RAY flashes into the shadow network.",
      disenchant: "The flash subsides, energy returned.",
      flavor: "Speed and stealth made one."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        SHADOW ROUTES
  //////////////////////////////////////////////////////////////*/

  CHAMBERS: {
    AUTO: {
      name: "Auto Route",
      description: "Nyx selects the optimal shadow path",
      lore: "The dark chooses the perfect path."
    },
    HELIUS: {
      name: "Helius Shadow",
      description: "Maximum privacy through Helius relayers",
      lore: "Where light cannot reach, secrets are safe."
    },
    JITO: {
      name: "Jito Shield",
      description: "Protected from MEV extraction",
      lore: "Ancient wards against dark extraction."
    },
    OCTANE: {
      name: "Octane Route",
      description: "Gasless — pay fees in your token",
      lore: "The dark needs no gas."
    }
  },

  /*//////////////////////////////////////////////////////////////
                        PROGRESSION
  //////////////////////////////////////////////////////////////*/

  PROGRESSION: {
    FIRST_ENCHANTMENT: "Your first step into the dark.",
    TENTH_ENCHANTMENT: "Nyx begins to know your shape.",
    HUNDREDTH_ENCHANTMENT: "You are a true shadow of the network.",
    THOUSANDTH_ENCHANTMENT: "The dark itself bows to your mastery."
  }
};

// Utility functions
export const EnchantmentUtils = {
  getRandomFlavor: (flavorArray) => {
    return flavorArray[Math.floor(Math.random() * flavorArray.length)];
  },

  getRandomWhisper: () => {
    return SolFoundryMessages.WHISPERS[
      Math.floor(Math.random() * SolFoundryMessages.WHISPERS.length)
    ];
  },

  getEnchanterRank: (shieldCount) => {
    if (shieldCount < 5) return SolFoundryMessages.RECOGNITION.APPRENTICE;
    if (shieldCount < 25) return SolFoundryMessages.RECOGNITION.ADEPT;
    if (shieldCount < 100) return SolFoundryMessages.RECOGNITION.MASTER;
    if (shieldCount < 500) return SolFoundryMessages.RECOGNITION.GRANDMASTER;
    return SolFoundryMessages.RECOGNITION.ARCHENCHANTOR;
  },

  shouldShowRareEvent: () => {
    return Math.random() < 0.03;
  },

  getRareEvent: () => {
    return SolFoundryMessages.RARE_EVENTS[
      Math.floor(Math.random() * SolFoundryMessages.RARE_EVENTS.length)
    ];
  },

  getTokenLore: (tokenSymbol, action = 'enchant') => {
    const lore = SolFoundryMessages.TOKEN_LORE[tokenSymbol.toUpperCase()];
    return lore ? lore[action] : `${tokenSymbol} enters the dark.`;
  },

  getChamberInfo: (routeType) => {
    return SolFoundryMessages.CHAMBERS[routeType.toUpperCase()] || SolFoundryMessages.CHAMBERS.AUTO;
  },

  getSuccessVariation: (speed, cost, quality) => {
    if (quality > 0.95) return SolFoundryMessages.SUCCESS_VARIATIONS.LEGENDARY;
    if (quality > 0.9) return SolFoundryMessages.SUCCESS_VARIATIONS.PERFECT;
    if (cost < 0.1) return SolFoundryMessages.SUCCESS_VARIATIONS.EFFICIENT;
    if (speed > 0.9) return SolFoundryMessages.SUCCESS_VARIATIONS.SWIFT;
    return null;
  },

  getProgressionMessage: (shieldCount) => {
    if (shieldCount === 1) return SolFoundryMessages.PROGRESSION.FIRST_ENCHANTMENT;
    if (shieldCount === 10) return SolFoundryMessages.PROGRESSION.TENTH_ENCHANTMENT;
    if (shieldCount === 100) return SolFoundryMessages.PROGRESSION.HUNDREDTH_ENCHANTMENT;
    if (shieldCount === 1000) return SolFoundryMessages.PROGRESSION.THOUSANDTH_ENCHANTMENT;
    return null;
  }
};
