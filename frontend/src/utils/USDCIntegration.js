/**
 * USDC Integration Utilities
 * Handles USDC token operations, balance management, and SPL token interactions
 */
import React from 'react';

import { 
  PublicKey, 
  Transaction, 
  SystemProgram,
  LAMPORTS_PER_SOL 
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAccount,
  getMint,
  createApproveInstruction,
  createRevokeInstruction
} from '@solana/spl-token';
import { BN } from '@coral-xyz/anchor';

// USDC Mint addresses for different networks
export const USDC_MINT_ADDRESSES = {
  'mainnet-beta': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'devnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  'testnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  'localnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'
};

// USDC decimals (always 6)
export const USDC_DECIMALS = 6;
export const USDC_SCALE = Math.pow(10, USDC_DECIMALS);

class USDCIntegration {
  constructor(connection, network = 'devnet') {
    this.connection = connection;
    this.network = network;
    this.usdcMint = new PublicKey(USDC_MINT_ADDRESSES[network]);
    this.cache = new Map();
    this.cacheTimeout = 30000; // 30 seconds
  }

  /**
   * Get USDC mint address for current network
   */
  getUSDCMint() {
    return this.usdcMint;
  }

  /**
   * Convert USDC amount to lamports (base units)
   */
  toUSDCLamports(amount) {
    if (typeof amount === 'string') {
      amount = parseFloat(amount);
    }
    return Math.floor(amount * USDC_SCALE);
  }

  /**
   * Convert USDC lamports to human readable amount
   */
  fromUSDCLamports(lamports) {
    return lamports / USDC_SCALE;
  }

  /**
   * Format USDC amount for display
   */
  formatUSDC(amount, decimals = 2) {
    if (typeof amount === 'number' && amount >= USDC_SCALE) {
      amount = this.fromUSDCLamports(amount);
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  }

  /**
   * Get user's USDC token account address
   */
  async getUserUSDCAccount(userPublicKey) {
    try {
      const associatedTokenAddress = await getAssociatedTokenAddress(
        this.usdcMint,
        userPublicKey,
        false,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      );
      return associatedTokenAddress;
    } catch (error) {
      console.error('Error getting USDC account:', error);
      throw new Error('Failed to get USDC account address');
    }
  }

  /**
   * Get user's USDC balance with caching
   */
  async getUserUSDCBalance(userPublicKey) {
    const cacheKey = `balance_${userPublicKey.toString()}`;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }

    try {
      const tokenAccount = await this.getUserUSDCAccount(userPublicKey);
      
      // Check if account exists
      const accountInfo = await this.connection.getAccountInfo(tokenAccount);
      if (!accountInfo) {
        const result = {
          balance: 0,
          balanceFormatted: this.formatUSDC(0),
          accountExists: false,
          tokenAccount
        };
        
        this.cache.set(cacheKey, {
          data: result,
          timestamp: Date.now()
        });
        
        return result;
      }

      // Get account data
      const account = await getAccount(
        this.connection,
        tokenAccount,
        'confirmed',
        TOKEN_PROGRAM_ID
      );

      const balance = Number(account.amount);
      const result = {
        balance,
        balanceFormatted: this.formatUSDC(balance),
        accountExists: true,
        tokenAccount,
        account
      };

      this.cache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;
    } catch (error) {
      console.error('Error getting USDC balance:', error);
      return {
        balance: 0,
        balanceFormatted: this.formatUSDC(0),
        accountExists: false,
        tokenAccount: null,
        error: error.message
      };
    }
  }

  /**
   * Create USDC token account if it doesn't exist
   */
  async createUSDCAccountInstruction(userPublicKey, payer = null) {
    const payerKey = payer || userPublicKey;
    const tokenAccount = await this.getUserUSDCAccount(userPublicKey);
    
    return createAssociatedTokenAccountInstruction(
      payerKey,
      tokenAccount,
      userPublicKey,
      this.usdcMint,
      TOKEN_PROGRAM_ID,
      ASSOCIATED_TOKEN_PROGRAM_ID
    );
  }

  /**
   * Check if user has sufficient USDC balance
   */
  async checkSufficientBalance(userPublicKey, requiredAmount) {
    const balance = await this.getUserUSDCBalance(userPublicKey);
    const requiredLamports = this.toUSDCLamports(requiredAmount);
    
    return {
      sufficient: balance.balance >= requiredLamports,
      currentBalance: balance.balance,
      currentBalanceFormatted: balance.balanceFormatted,
      requiredAmount: requiredLamports,
      requiredAmountFormatted: this.formatUSDC(requiredAmount),
      shortfall: Math.max(0, requiredLamports - balance.balance),
      shortfallFormatted: this.formatUSDC(Math.max(0, requiredLamports - balance.balance))
    };
  }

  /**
   * Create USDC transfer instruction
   */
  async createUSDCTransferInstruction(
    fromPublicKey,
    toPublicKey,
    amount,
    authority = null
  ) {
    const fromTokenAccount = await this.getUserUSDCAccount(fromPublicKey);
    const toTokenAccount = await this.getUserUSDCAccount(toPublicKey);
    const transferAuthority = authority || fromPublicKey;
    
    const amountLamports = typeof amount === 'number' && amount < USDC_SCALE 
      ? this.toUSDCLamports(amount) 
      : amount;

    return createTransferInstruction(
      fromTokenAccount,
      toTokenAccount,
      transferAuthority,
      amountLamports,
      [],
      TOKEN_PROGRAM_ID
    );
  }

  /**
   * Create USDC approve instruction (for program spending)
   */
  async createUSDCApproveInstruction(
    userPublicKey,
    delegatePublicKey,
    amount
  ) {
    const tokenAccount = await this.getUserUSDCAccount(userPublicKey);
    const amountLamports = typeof amount === 'number' && amount < USDC_SCALE 
      ? this.toUSDCLamports(amount) 
      : amount;

    return createApproveInstruction(
      tokenAccount,
      delegatePublicKey,
      userPublicKey,
      amountLamports,
      [],
      TOKEN_PROGRAM_ID
    );
  }

  /**
   * Create USDC revoke instruction
   */
  async createUSDCRevokeInstruction(userPublicKey) {
    const tokenAccount = await this.getUserUSDCAccount(userPublicKey);
    
    return createRevokeInstruction(
      tokenAccount,
      userPublicKey,
      [],
      TOKEN_PROGRAM_ID
    );
  }

  /**
   * Build complete USDC deposit transaction
   */
  async buildUSDCDepositTransaction(
    userPublicKey,
    programId,
    amount,
    options = {}
  ) {
    const transaction = new Transaction();
    const amountLamports = this.toUSDCLamports(amount);
    
    // Check if user has USDC account
    const balance = await this.getUserUSDCBalance(userPublicKey);
    
    // Create USDC account if it doesn't exist
    if (!balance.accountExists) {
      const createAccountIx = await this.createUSDCAccountInstruction(userPublicKey);
      transaction.add(createAccountIx);
    }

    // Check sufficient balance
    const balanceCheck = await this.checkSufficientBalance(userPublicKey, amount);
    if (!balanceCheck.sufficient) {
      throw new Error(
        `Insufficient USDC balance. Required: ${balanceCheck.requiredAmountFormatted}, Available: ${balanceCheck.currentBalanceFormatted}`
      );
    }

    // Add program-specific deposit instruction
    // This would be replaced with actual program instruction
    const depositInstruction = await this.createProgramDepositInstruction(
      userPublicKey,
      programId,
      amountLamports,
      options
    );
    
    transaction.add(depositInstruction);

    return transaction;
  }

  /**
   * Create program-specific deposit instruction (placeholder)
   */
  async createProgramDepositInstruction(userPublicKey, programId, amount, options) {
    // This is a placeholder - replace with actual program instruction
    // For now, return a simple transfer instruction
    const vaultPublicKey = options.vaultPublicKey || programId;
    
    return await this.createUSDCTransferInstruction(
      userPublicKey,
      vaultPublicKey,
      amount
    );
  }

  /**
   * Estimate transaction fees for USDC operations
   */
  async estimateUSDCTransactionFee(userPublicKey, amount, includeAccountCreation = false) {
    let baseFee = 5000; // Base Solana transaction fee
    
    // Add account creation fee if needed
    if (includeAccountCreation) {
      const balance = await this.getUserUSDCBalance(userPublicKey);
      if (!balance.accountExists) {
        const rentExemption = await this.connection.getMinimumBalanceForRentExemption(165); // Token account size
        baseFee += rentExemption;
      }
    }

    return {
      networkFee: baseFee,
      networkFeeSOL: baseFee / LAMPORTS_PER_SOL,
      accountCreationFee: includeAccountCreation ? await this.connection.getMinimumBalanceForRentExemption(165) : 0,
      totalFee: baseFee,
      totalFeeSOL: baseFee / LAMPORTS_PER_SOL
    };
  }

  /**
   * Get USDC mint information
   */
  async getUSDCMintInfo() {
    const cacheKey = 'mint_info';
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout * 2) {
      return cached.data;
    }

    try {
      const mintInfo = await getMint(
        this.connection,
        this.usdcMint,
        'confirmed',
        TOKEN_PROGRAM_ID
      );

      const result = {
        address: this.usdcMint.toString(),
        decimals: mintInfo.decimals,
        supply: Number(mintInfo.supply),
        supplyFormatted: this.formatUSDC(Number(mintInfo.supply)),
        isInitialized: mintInfo.isInitialized,
        freezeAuthority: mintInfo.freezeAuthority?.toString(),
        mintAuthority: mintInfo.mintAuthority?.toString()
      };

      this.cache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      });

      return result;
    } catch (error) {
      console.error('Error getting USDC mint info:', error);
      throw new Error('Failed to get USDC mint information');
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Validate USDC amount
   */
  validateUSDCAmount(amount) {
    const errors = [];
    
    if (amount === null || amount === undefined || amount === '') {
      errors.push('Amount is required');
      return { valid: false, errors };
    }

    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(numAmount)) {
      errors.push('Amount must be a valid number');
    }

    if (numAmount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    if (numAmount > 1000000) {
      errors.push('Amount exceeds maximum limit (1,000,000 USDC)');
    }

    // Check for too many decimal places
    const amountStr = amount.toString();
    if (amountStr.includes('.')) {
      const decimalPlaces = amountStr.split('.')[1].length;
      if (decimalPlaces > USDC_DECIMALS) {
        errors.push(`Amount cannot have more than ${USDC_DECIMALS} decimal places`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      amount: numAmount
    };
  }

  /**
   * Get transaction history for USDC account
   */
  async getUSDCTransactionHistory(userPublicKey, limit = 50) {
    try {
      const tokenAccount = await this.getUserUSDCAccount(userPublicKey);
      
      const signatures = await this.connection.getSignaturesForAddress(
        tokenAccount,
        { limit }
      );

      const transactions = await Promise.all(
        signatures.map(async (sig) => {
          try {
            const tx = await this.connection.getTransaction(sig.signature, {
              commitment: 'confirmed'
            });
            
            return {
              signature: sig.signature,
              blockTime: sig.blockTime,
              slot: sig.slot,
              err: sig.err,
              transaction: tx
            };
          } catch (error) {
            console.error('Error fetching transaction:', error);
            return null;
          }
        })
      );

      return transactions.filter(tx => tx !== null);
    } catch (error) {
      console.error('Error getting transaction history:', error);
      return [];
    }
  }
}

// React Hook for USDC Integration
export const useUSDCIntegration = (connection, network = 'devnet') => {
  const [usdcIntegration] = React.useState(() => new USDCIntegration(connection, network));
  
  return usdcIntegration;
};

export default USDCIntegration;