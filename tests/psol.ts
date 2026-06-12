import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";
import {
  PublicKey,
  Keypair,
  SystemProgram,
  LAMPORTS_PER_SOL,
  SYSVAR_RENT_PUBKEY,
  Transaction,
} from "@solana/web3.js";
import {
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  getAccount,
} from "@solana/spl-token";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PROGRAM_ID = new PublicKey("HBBPLdesXq8L9NmMpHSxd2jypTy4cL9VYBAiyXAN2ik4");
const idl = JSON.parse(
  readFileSync(
    join(__dirname, "..", "target", "idl", "psol_privacy_token.json"),
    "utf-8",
  ),
);

function pdas(programId: PublicKey) {
  const [privacyVault] = PublicKey.findProgramAddressSync(
    [Buffer.from("privacy_vault")],
    programId,
  );
  const [mint] = PublicKey.findProgramAddressSync(
    [Buffer.from("psol_mint")],
    programId,
  );
  return { privacyVault, mint };
}

describe("pSOL Privacy Token — SOL ↔ pSOL wrap/unwrap", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = new anchor.Program(idl, provider) as anchor.Program<any>;
  const { privacyVault, mint } = pdas(PROGRAM_ID);
  // For the test, the wallet plays the role of "multisig fee recipient" —
  // in production this would be a Squads vault PDA. The contract requires a
  // system-owned account, which any regular wallet (including this one) is.
  const feeRecipient = provider.wallet.publicKey;
  let userPsolAta: PublicKey;

  before(async () => {
    userPsolAta = getAssociatedTokenAddressSync(
      mint,
      provider.wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID,
    );
  });

  it("initialize: creates the Token-2022 CT mint + PrivacyVaultState", async () => {
    const existing = await program.account.privacyVaultState.fetchNullable(
      privacyVault,
    );
    if (existing) {
      assert.ok(existing.isInitialized, "vault exists but isn't marked initialized");
      assert.ok((existing.mint as PublicKey).equals(mint));
      console.log("    (already initialized — idempotent skip)");
      return;
    }

    await program.methods
      .initialize(null, feeRecipient)
      .accounts({
        authority: provider.wallet.publicKey,
        privacyVault,
        mint,
        protocolFeeRecipient: feeRecipient,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .rpc();

    const s = await program.account.privacyVaultState.fetch(privacyVault);
    assert.ok(s.isInitialized);
    assert.ok((s.authority as PublicKey).equals(provider.wallet.publicKey));
    assert.ok((s.mint as PublicKey).equals(mint));
    assert.ok((s.protocolFeeRecipient as PublicKey).equals(feeRecipient));
    assert.equal(s.depositFeeBasisPoints, 50);
    assert.ok((s.solVaultBalance as BN).eqn(0));
    console.log("    pSOL mint:", mint.toBase58());
    console.log("    fee recipient:", feeRecipient.toBase58());
  });

  it("deposit: wraps 0.1 SOL into 0.0995 pSOL with 0.0005 SOL fee to multisig", async () => {
    const amount = new BN(100_000_000); // 0.1 SOL
    const fee = amount.muln(50).divn(10_000); // 0.5%
    const net = amount.sub(fee);

    // Make sure the user has a pSOL ATA (Token-2022).
    const ataIx = createAssociatedTokenAccountIdempotentInstruction(
      provider.wallet.publicKey,
      userPsolAta,
      provider.wallet.publicKey,
      mint,
      TOKEN_2022_PROGRAM_ID,
    );
    await provider.sendAndConfirm(new Transaction().add(ataIx));

    const vaultBefore = await program.account.privacyVaultState.fetch(privacyVault);
    const feeRecipientBalBefore = await provider.connection.getBalance(feeRecipient);

    await program.methods
      .deposit(amount)
      .accounts({
        user: provider.wallet.publicKey,
        privacyVault,
        mint,
        userTokenAccount: userPsolAta,
        feeRecipient,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const vaultAfter = await program.account.privacyVaultState.fetch(privacyVault);
    const ataInfo = await getAccount(
      provider.connection,
      userPsolAta,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    assert.equal(
      (vaultAfter.solVaultBalance as BN).sub(vaultBefore.solVaultBalance as BN).toString(),
      net.toString(),
      "vault should grow by net amount",
    );
    assert.equal(ataInfo.amount.toString(), net.toString(), "pSOL minted = net");

    // Fee recipient is the same as the wallet in this test, so its balance net
    // change is (fee) − (tx fees paid as signer) — we just sanity-check that
    // the fee CPI didn't blow up and the ATA actually has pSOL.
    console.log("    net deposited:", net.toString(), "lamports");
    console.log("    fee charged:  ", fee.toString(), "lamports");
    console.log("    pSOL balance: ", ataInfo.amount.toString());
  });

  it("withdraw: burns 0.05 pSOL and returns 0.05 SOL", async () => {
    const amount = new BN(50_000_000);
    const vaultBefore = await program.account.privacyVaultState.fetch(privacyVault);
    const ataBefore = await getAccount(
      provider.connection,
      userPsolAta,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    await program.methods
      .withdraw(amount)
      .accounts({
        user: provider.wallet.publicKey,
        privacyVault,
        mint,
        userTokenAccount: userPsolAta,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const vaultAfter = await program.account.privacyVaultState.fetch(privacyVault);
    const ataAfter = await getAccount(
      provider.connection,
      userPsolAta,
      undefined,
      TOKEN_2022_PROGRAM_ID,
    );

    assert.equal(
      (vaultBefore.solVaultBalance as BN).sub(vaultAfter.solVaultBalance as BN).toString(),
      amount.toString(),
      "vault should shrink by exactly the withdraw amount",
    );
    assert.equal(
      (ataBefore.amount - ataAfter.amount).toString(),
      amount.toString(),
      "user's pSOL should shrink by exactly the withdraw amount",
    );
    console.log("    burned/returned:", amount.toString(), "lamports");
    console.log("    pSOL left:      ", ataAfter.amount.toString());
  });
});
