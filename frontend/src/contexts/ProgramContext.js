import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Program, AnchorProvider, BN } from '@coral-xyz/anchor';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import toast from 'react-hot-toast';
import IDL from '../idl/psol_privacy_token.json';
import USDCIntegration from '../utils/USDCIntegration';

const PROGRAM_ID = new PublicKey(
  process.env.REACT_APP_PROGRAM_ID || 'HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4'
);

// Stable program PDAs (seeds are constant)
const [PRIVACY_VAULT_PDA] = PublicKey.findProgramAddressSync(
  [Buffer.from('privacy_vault')], PROGRAM_ID
);
const [PSOL_MINT_PDA] = PublicKey.findProgramAddressSync(
  [Buffer.from('psol_mint')], PROGRAM_ID
);
const [SOL_VAULT_PDA] = PublicKey.findProgramAddressSync(
  [Buffer.from('sol_vault')], PROGRAM_ID
);

// ── Privacy primitive: Token-2022 ConfidentialTransfer + per-user vault PDAs.
// (Off-chain crypto helpers are not needed — Token-2022 manages encryption
// keys; per-user vault ownership is proven by the wallet signature.) ──

// ── Context ───────────────────────────────────────────────────────────────────
const ProgramContext = createContext();

export const useProgram = () => {
  const ctx = useContext(ProgramContext);
  if (!ctx) throw new Error('useProgram must be used within a ProgramProvider');
  return ctx;
};

export const ProgramProvider = ({ children }) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const programRef = useRef(null);

  const [program, setProgram] = useState(null);
  const [vaultState, setVaultState] = useState(null);
  const [vaultAccount, setVaultAccount] = useState(null);
  const [userAccount, setUserAccount] = useState(null);
  const [psolBalance, setPsolBalance] = useState(0);
  const [usdcBalance, setUsdcBalance] = useState(null);
  const [usdcIntegration, setUsdcIntegration] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Load on-chain state for the connected wallet
  const loadUserState = useCallback(async (prog) => {
    const p = prog || programRef.current;
    if (!p || !wallet.publicKey) return;
    try {
      const sol = await connection.getBalance(wallet.publicKey);
      setUserAccount({
        publicKey: wallet.publicKey,
        balance: sol,
        balanceSOL: sol / LAMPORTS_PER_SOL,
      });

      // nSOL ATA balance
      try {
        const psolAta = getAssociatedTokenAddressSync(PSOL_MINT_PDA, wallet.publicKey);
        const ataInfo = await connection.getTokenAccountBalance(psolAta);
        setPsolBalance(ataInfo.value.uiAmount || 0);
      } catch { setPsolBalance(0); }

      // Privacy vault state (only exists after initialize())
      try {
        const vs = await p.account.privacyVaultState.fetch(PRIVACY_VAULT_PDA);
        setVaultState(vs);
        setVaultAccount({
          publicKey: PRIVACY_VAULT_PDA,
          balance: vs.solVaultBalance.toNumber(),
          totalSupply: vs.totalSupply.toNumber(),
        });
        setInitialized(true);
      } catch { /* vault not initialized yet */ }

      // USDC balance via USDCIntegration
      const usdc = new USDCIntegration(connection, 'devnet');
      setUsdcIntegration(usdc);
      try {
        const bal = await usdc.getUserUSDCBalance(wallet.publicKey);
        setUsdcBalance(bal);
      } catch { setUsdcBalance(null); }

    } catch (err) {
      console.error('loadUserState error:', err);
    }
  }, [wallet.publicKey, connection]);

  // Wire Anchor program whenever the wallet connects / changes
  useEffect(() => {
    if (wallet.connected && wallet.publicKey) {
      const provider = new AnchorProvider(connection, wallet, { commitment: 'confirmed' });
      const p = new Program(IDL, provider);
      programRef.current = p;
      setProgram(p);
      loadUserState(p);
      toast.success('Program initialized successfully');
    } else {
      programRef.current = null;
      setProgram(null);
      setVaultState(null);
      setVaultAccount(null);
      setUserAccount(null);
      setPsolBalance(0);
      setUsdcBalance(null);
      setInitialized(false);
    }
  }, [wallet.connected, wallet.publicKey, connection]); // eslint-disable-line

  // ── Initialize the global privacy vault (authority-only, one-time) ──────────
  const initialize = async () => {
    if (!program || !wallet.publicKey) throw new Error('Wallet not connected');
    setLoading(true);
    try {
      await program.methods.initialize().accounts({
        privacyVault: PRIVACY_VAULT_PDA,
        mint: PSOL_MINT_PDA,
        vault: SOL_VAULT_PDA,
        authority: wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      }).rpc();
      await loadUserState();
      toast.success('Privacy vault initialized');
    } catch (err) {
      toast.error(`Initialize failed: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // ── deposit SOL → nSOL ───────────────────────────────────────────────────────
  const deposit = async (amountSOL, options = {}) => {
    if (!program || !wallet.publicKey) throw new Error('Wallet not connected');
    if (!vaultState) throw new Error('Privacy vault not initialized');
    setLoading(true);
    try {
      const amountLamports = new BN(Math.round(amountSOL * LAMPORTS_PER_SOL));
      const userTokenAccount = getAssociatedTokenAddressSync(PSOL_MINT_PDA, wallet.publicKey);

      const sig = await program.methods.deposit(amountLamports).accounts({
        privacyVault: PRIVACY_VAULT_PDA,
        mint: PSOL_MINT_PDA,
        vault: SOL_VAULT_PDA,
        userTokenAccount,
        user: wallet.publicKey,
        protocolFeeRecipient: vaultState.protocolFeeRecipient,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      }).rpc();

      await loadUserState();
      toast.success(`Shielded ${amountSOL} SOL → nSOL`);
      return sig;
    } catch (err) {
      toast.error(`Deposit failed: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // ── withdraw nSOL → SOL ──────────────────────────────────────────────────────
  const withdraw = async (amountSOL, options = {}) => {
    if (!program || !wallet.publicKey) throw new Error('Wallet not connected');
    setLoading(true);
    try {
      const amountLamports = new BN(Math.round(amountSOL * LAMPORTS_PER_SOL));
      const userTokenAccount = getAssociatedTokenAddressSync(PSOL_MINT_PDA, wallet.publicKey);

      const sig = await program.methods.withdraw(amountLamports).accounts({
        privacyVault: PRIVACY_VAULT_PDA,
        mint: PSOL_MINT_PDA,
        vault: SOL_VAULT_PDA,
        userTokenAccount,
        user: wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      }).rpc();

      await loadUserState();
      toast.success(`Retrieved ${amountSOL} SOL from nSOL`);
      return sig;
    } catch (err) {
      toast.error(`Withdraw failed: ${err.message}`);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // ── depositToken / withdrawToken — call the Rust `deposit_token` / `withdraw_token`
  // instructions. Currently throw because the Rust handler bodies are stubbed
  // pending an anchor-spl 0.32 rewrite session (see src/instructions/{deposit,withdraw}_token.rs).
  const depositToken = async (_tokenSymbol, _amount, _options = {}) => {
    throw new Error('Token deposit wiring pending: deposit_token Rust handler is stubbed pending anchor-spl 0.32 rewrite');
  };

  const withdrawToken = async (_tokenSymbol, _amount, _options = {}) => {
    throw new Error('Token withdraw wiring pending: withdraw_token Rust handler is stubbed pending anchor-spl 0.32 rewrite');
  };

  // Legacy helpers kept for component compat
  const getVaultBalance = async () => vaultAccount?.balance / LAMPORTS_PER_SOL || 0;
  const getUSDCBalance = async () => usdcBalance;
  const getTokenVaultBalance = async () => null;
  const refreshAccounts = () => loadUserState();

  return (
    <ProgramContext.Provider value={{
      // State
      program,
      vaultState,
      vaultAccount,
      userAccount,
      psolBalance,
      usdcBalance,
      usdcIntegration,
      loading,
      initialized,
      // Methods
      initialize,
      deposit,
      withdraw,
      depositToken,
      withdrawToken,
      getVaultBalance,
      getUSDCBalance,
      getTokenVaultBalance,
      refreshAccounts,
      // Utils
      connection,
      wallet,
      programId: PROGRAM_ID,
    }}>
      {children}
    </ProgramContext.Provider>
  );
};
