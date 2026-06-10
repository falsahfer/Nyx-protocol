import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";
import { PublicKey, Keypair, SystemProgram, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROGRAM_ID = new PublicKey("HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4");
const idl = JSON.parse(readFileSync(join(__dirname, "..", "target", "idl", "psol_privacy_token.json"), "utf-8"));

function pdas(programId: PublicKey) {
  const [privacyVault] = PublicKey.findProgramAddressSync([Buffer.from("privacy_vault")], programId);
  const [mint] = PublicKey.findProgramAddressSync([Buffer.from("psol_mint")], programId);
  const [vault] = PublicKey.findProgramAddressSync([Buffer.from("sol_vault")], programId);
  return { privacyVault, mint, vault };
}

describe("pSOL Privacy Token", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = new anchor.Program(idl, provider) as anchor.Program<any>;
  const { privacyVault, mint, vault } = pdas(PROGRAM_ID);
  let userTokenAccount: PublicKey;

  before(async () => {
    userTokenAccount = await getAssociatedTokenAddress(mint, provider.wallet.publicKey);
  });

  it("initialize (idempotent on re-run)", async () => {
    const existing = await program.account.privacyVaultState.fetchNullable(privacyVault);
    if (existing) {
      assert.ok(existing.isInitialized, "vault exists but is not marked initialized");
      return;
    }

    await program.methods.initialize().accounts({
      privacyVault, mint, vault,
      authority: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    }).rpc();

    const s = await program.account.privacyVaultState.fetch(privacyVault);
    assert.ok(s.isInitialized);
    assert.ok((s.authority as PublicKey).equals(provider.wallet.publicKey));
    assert.equal(s.depositFeeBasisPoints, 50);
    assert.ok((s.solVaultBalance as BN).eqn(0));
  });

  it("deposit mints pSOL minus 0.5% fee", async () => {
    const amount = new BN(100_000_000);
    const net = amount.sub(amount.muln(50).divn(10_000));
    const before = await program.account.privacyVaultState.fetch(privacyVault);

    await program.methods.deposit(amount).accounts({
      privacyVault, mint, vault, userTokenAccount,
      user: provider.wallet.publicKey,
      protocolFeeRecipient: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    }).rpc();

    const after = await program.account.privacyVaultState.fetch(privacyVault);
    assert.ok((after.solVaultBalance as BN).eq((before.solVaultBalance as BN).add(net)));
    assert.ok((after.totalSupply as BN).eq((before.totalSupply as BN).add(net)));
  });

  it("withdraw burns pSOL and returns SOL", async () => {
    const amount = new BN(50_000_000);
    const before = await program.account.privacyVaultState.fetch(privacyVault);

    await program.methods.withdraw(amount).accounts({
      privacyVault, mint, vault, userTokenAccount,
      user: provider.wallet.publicKey,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    }).rpc();

    const after = await program.account.privacyVaultState.fetch(privacyVault);
    assert.ok((after.solVaultBalance as BN).eq((before.solVaultBalance as BN).sub(amount)));
  });

  it("deposit rejects zero amount", async () => {
    await assert.rejects(
      program.methods.deposit(new BN(0)).accounts({
        privacyVault, mint, vault, userTokenAccount,
        user: provider.wallet.publicKey, protocolFeeRecipient: provider.wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID, associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      }).rpc(),
      (e: any) => e.message?.includes("InvalidAmount") || e.error?.errorCode?.code === "InvalidAmount"
    );
  });

  it("deposit rejects sub-minimum amount", async () => {
    await assert.rejects(
      program.methods.deposit(new BN(999_999)).accounts({
        privacyVault, mint, vault, userTokenAccount,
        user: provider.wallet.publicKey, protocolFeeRecipient: provider.wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID, associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      }).rpc(),
      (e: any) => e.message?.includes("AmountTooSmall") || e.error?.errorCode?.code === "AmountTooSmall"
    );
  });

  it("withdraw rejects excess amount", async () => {
    await assert.rejects(
      program.methods.withdraw(new BN(10 * LAMPORTS_PER_SOL)).accounts({
        privacyVault, mint, vault, userTokenAccount,
        user: provider.wallet.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID, systemProgram: SystemProgram.programId,
      }).rpc(),
      (e: any) => e.message?.includes("InsufficientBalance") || e.error?.errorCode?.code === "InsufficientBalance"
    );
  });

  it("non-authority cannot update fee", async () => {
    const attacker = Keypair.generate();
    const sig = await provider.connection.requestAirdrop(attacker.publicKey, LAMPORTS_PER_SOL);
    await provider.connection.confirmTransaction(sig);
    await assert.rejects(
      program.methods.updateDepositFee(25).accounts({
        privacyVault, authority: attacker.publicKey,
      }).signers([attacker]).rpc(),
      (e: any) => e.message?.includes("ConstraintHasOne") || e.error?.errorCode?.code === "ConstraintHasOne"
    );
  });

  it("fee update rejects > 10%", async () => {
    await assert.rejects(
      program.methods.updateDepositFee(1001).accounts({
        privacyVault, authority: provider.wallet.publicKey,
      }).rpc(),
      (e: any) => e.message?.includes("FeeTooHigh") || e.error?.errorCode?.code === "FeeTooHigh"
    );
  });
});
