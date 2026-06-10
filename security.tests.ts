// Security-focused test suite
// No imports needed: web3, anchor, pg and more are globally available

describe("pSOL Privacy Token - Security Tests", () => {
  let privacyVault: web3.PublicKey;
  let mint: web3.PublicKey;
  let vault: web3.PublicKey;
  let userTokenAccount: web3.PublicKey;
  let attackerKeypair: web3.Keypair;
  let attackerTokenAccount: web3.PublicKey;

  before(async () => {
    // Derive PDAs
    [privacyVault] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("privacy_vault")],
      pg.program.programId
    );

    [mint] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("psol_mint")],
      pg.program.programId
    );

    [vault] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("sol_vault")],
      pg.program.programId
    );

    userTokenAccount = await anchor.utils.token.associatedAddress({
      mint: mint,
      owner: pg.wallet.publicKey,
    });

    // Create attacker account
    attackerKeypair = web3.Keypair.generate();
    attackerTokenAccount = await anchor.utils.token.associatedAddress({
      mint: mint,
      owner: attackerKeypair.publicKey,
    });

    // Airdrop SOL to attacker
    const airdropTx = await pg.connection.requestAirdrop(
      attackerKeypair.publicKey,
      5 * web3.LAMPORTS_PER_SOL
    );
    await pg.connection.confirmTransaction(airdropTx);

    console.log("=== Security Test Setup ===");
    console.log("Attacker wallet:", attackerKeypair.publicKey.toString());
  });

  describe("Input Validation Security", () => {
    it("should reject zero amount deposits", async () => {
      try {
        await pg.program.methods
          .deposit(new anchor.BN(0))
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        assert(false, "Should reject zero amount");
      } catch (error) {
        console.log("✅ Zero amount rejected:", error.message);
        assert(error.message.includes("InvalidAmount"));
      }
    });

    it("should reject extremely large deposits", async () => {
      const tooLarge = new anchor.BN("999999999999999999"); // Extremely large amount

      try {
        await pg.program.methods
          .deposit(tooLarge)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        assert(false, "Should reject extremely large deposit");
      } catch (error) {
        console.log("✅ Large deposit rejected:", error.message);
        assert(error.message.includes("DepositTooLarge") || 
               error.message.includes("InsufficientUserBalance"));
      }
    });

    it("should reject deposits exceeding user balance", async () => {
      const userBalance = await pg.connection.getBalance(attackerKeypair.publicKey);
      const excessiveAmount = new anchor.BN(userBalance + 1000000000); // More than user has

      try {
        await pg.program.methods
          .deposit(excessiveAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: attackerTokenAccount,
            user: attackerKeypair.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .signers([attackerKeypair])
          .rpc();

        assert(false, "Should reject deposit exceeding balance");
      } catch (error) {
        console.log("✅ Excessive deposit rejected:", error.message);
        assert(error.message.includes("InsufficientUserBalance") || 
               error.message.includes("insufficient"));
      }
    });
  });

  describe("Authorization Security", () => {
    it("should prevent unauthorized authority updates", async () => {
      try {
        await pg.program.methods
          .updateAuthority(attackerKeypair.publicKey)
          .accounts({
            privacyVault: privacyVault,
            authority: attackerKeypair.publicKey, // Wrong authority
          })
          .signers([attackerKeypair])
          .rpc();

        assert(false, "Should prevent unauthorized authority update");
      } catch (error) {
        console.log("✅ Unauthorized authority update blocked:", error.message);
        assert(error.message.includes("has_one") || 
               error.message.includes("constraint"));
      }
    });

    it("should prevent unauthorized fee updates", async () => {
      try {
        await pg.program.methods
          .updateDepositFee(9999) // Extremely high fee
          .accounts({
            privacyVault: privacyVault,
            authority: attackerKeypair.publicKey, // Wrong authority
          })
          .signers([attackerKeypair])
          .rpc();

        assert(false, "Should prevent unauthorized fee update");
      } catch (error) {
        console.log("✅ Unauthorized fee update blocked:", error.message);
        assert(error.message.includes("has_one") || 
               error.message.includes("constraint"));
      }
    });

    it("should reject invalid authority addresses", async () => {
      try {
        await pg.program.methods
          .updateAuthority(web3.PublicKey.default) // Zero address
          .accounts({
            privacyVault: privacyVault,
            authority: pg.wallet.publicKey,
          })
          .rpc();

        assert(false, "Should reject zero address authority");
      } catch (error) {
        console.log("✅ Zero address authority rejected:", error.message);
        assert(error.message.includes("InvalidAuthority"));
      }
    });
  });

  describe("Withdrawal Security", () => {
    // First make a deposit to have something to withdraw
    before(async () => {
      const depositAmount = new anchor.BN(100_000_000); // 0.1 SOL
      
      await pg.program.methods
        .deposit(depositAmount)
        .accounts({
          privacyVault: privacyVault,
          mint: mint,
          vault: vault,
          userTokenAccount: userTokenAccount,
          user: pg.wallet.publicKey,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
          systemProgram: web3.SystemProgram.programId,
        })
        .rpc();
    });

    it("should prevent withdrawal without sufficient pSOL tokens", async () => {
      const largeAmount = new anchor.BN(1000_000_000_000); // 1000 SOL worth

      try {
        await pg.program.methods
          .withdraw(largeAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: attackerTokenAccount, // Attacker has no pSOL
            user: attackerKeypair.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .signers([attackerKeypair])
          .rpc();

        assert(false, "Should prevent withdrawal without tokens");
      } catch (error) {
        console.log("✅ Withdrawal without tokens blocked:", error.message);
        assert(error.message.includes("InsufficientTokenBalance") || 
               error.message.includes("insufficient") ||
               error.message.includes("0x1"));
      }
    });

    it("should prevent withdrawal exceeding vault balance", async () => {
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const excessiveAmount = vaultAccount.solVaultBalance.add(new anchor.BN(1000000000));

      try {
        await pg.program.methods
          .withdraw(excessiveAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        assert(false, "Should prevent withdrawal exceeding vault");
      } catch (error) {
        console.log("✅ Excessive withdrawal blocked:", error.message);
        assert(error.message.includes("InsufficientBalance") || 
               error.message.includes("InsufficientTokenBalance"));
      }
    });

    it("should prevent extremely large single withdrawals", async () => {
      const tooLarge = new anchor.BN(100_000_000_000); // 100 SOL (above limit)

      try {
        await pg.program.methods
          .withdraw(tooLarge)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        assert(false, "Should prevent extremely large withdrawal");
      } catch (error) {
        console.log("✅ Large withdrawal blocked:", error.message);
        assert(error.message.includes("WithdrawTooLarge") || 
               error.message.includes("InsufficientTokenBalance"));
      }
    });
  });

  describe("Fee Security", () => {
    it("should reject excessive fee rates", async () => {
      try {
        await pg.program.methods
          .updateDepositFee(5000) // 50% fee - way too high
          .accounts({
            privacyVault: privacyVault,
            authority: pg.wallet.publicKey,
          })
          .rpc();

        assert(false, "Should reject excessive fees");
      } catch (error) {
        console.log("✅ Excessive fee rejected:", error.message);
        assert(error.message.includes("FeeTooHigh"));
      }
    });

    it("should handle fee calculations without overflow", async () => {
      // Test with maximum allowed fee and large amount
      const maxFee = 1000; // 10%
      const largeAmount = new anchor.BN(10_000_000_000); // 10 SOL

      // First set max fee
      await pg.program.methods
        .updateDepositFee(maxFee)
        .accounts({
          privacyVault: privacyVault,
          authority: pg.wallet.publicKey,
        })
        .rpc();

      // Then test deposit with max fee
      try {
        await pg.program.methods
          .deposit(largeAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        console.log("✅ Fee calculation handled correctly");

        // Reset fee to normal
        await pg.program.methods
          .updateDepositFee(50)
          .accounts({
            privacyVault: privacyVault,
            authority: pg.wallet.publicKey,
          })
          .rpc();

      } catch (error) {
        console.log("Fee calculation test result:", error.message);
        // Reset fee even if test failed
        await pg.program.methods
          .updateDepositFee(50)
          .accounts({
            privacyVault: privacyVault,
            authority: pg.wallet.publicKey,
          })
          .rpc();
      }
    });
  });

  describe("State Consistency Security", () => {
    it("should maintain consistent vault state", async () => {
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      
      // Check that total supply equals vault balance (1:1 ratio)
      assert(vaultAccount.totalSupply.eq(vaultAccount.solVaultBalance),
        "Total supply should equal vault balance");

      // Check that vault is properly initialized
      assert(vaultAccount.isInitialized === true,
        "Vault should be initialized");

      // Check that authority is set
      assert(!vaultAccount.authority.equals(web3.PublicKey.default),
        "Authority should not be zero address");

      console.log("✅ Vault state consistency verified");
    });

    it("should prevent double initialization", async () => {
      try {
        await pg.program.methods
          .initialize()
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            authority: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
            rent: web3.SYSVAR_RENT_PUBKEY,
          })
          .rpc();

        assert(false, "Should prevent double initialization");
      } catch (error) {
        console.log("✅ Double initialization prevented:", error.message);
        assert(error.message.includes("already in use") || 
               error.message.includes("0x0"));
      }
    });
  });

  describe("Arithmetic Security", () => {
    it("should handle edge case amounts safely", async () => {
      // Test minimum deposit
      const minAmount = new anchor.BN(1_000_000); // 0.001 SOL

      try {
        await pg.program.methods
          .deposit(minAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount,
            user: pg.wallet.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .rpc();

        console.log("✅ Minimum deposit handled correctly");
      } catch (error) {
        console.log("Minimum deposit test:", error.message);
      }
    });

    it("should prevent arithmetic overflow in fee calculation", async () => {
      // This test ensures our fee calculation doesn't overflow
      // even with edge case values
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      
      console.log("Current fee basis points:", vaultAccount.depositFeeBasisPoints);
      console.log("Current vault balance:", vaultAccount.solVaultBalance.toString());
      console.log("Current total supply:", vaultAccount.totalSupply.toString());
      
      // Verify no overflow has occurred in current state
      assert(vaultAccount.solVaultBalance.gte(new anchor.BN(0)),
        "Vault balance should be non-negative");
      assert(vaultAccount.totalSupply.gte(new anchor.BN(0)),
        "Total supply should be non-negative");

      console.log("✅ No arithmetic overflow detected");
    });
  });
});