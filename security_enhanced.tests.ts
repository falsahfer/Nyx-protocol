// Enhanced Security Test Suite - Compatible with existing tests
// No imports needed: web3, anchor, pg and more are globally available

describe("pSOL Privacy Token - Security Enhanced Tests", () => {
  let privacyVault: web3.PublicKey;
  let mint: web3.PublicKey;
  let vault: web3.PublicKey;
  let userTokenAccount: web3.PublicKey;
  let secondUserKeypair: web3.Keypair;
  let secondUserTokenAccount: web3.PublicKey;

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

    // Create second user for multi-user tests
    secondUserKeypair = web3.Keypair.generate();
    secondUserTokenAccount = await anchor.utils.token.associatedAddress({
      mint: mint,
      owner: secondUserKeypair.publicKey,
    });

    // Airdrop SOL to second user
    const airdropTx = await pg.connection.requestAirdrop(
      secondUserKeypair.publicKey,
      2 * web3.LAMPORTS_PER_SOL
    );
    await pg.connection.confirmTransaction(airdropTx);

    console.log("=== Enhanced Security Test Setup ===");
    console.log("Privacy Vault PDA:", privacyVault.toString());
    console.log("User 1 Wallet:", pg.wallet.publicKey.toString());
    console.log("User 2 Wallet:", secondUserKeypair.publicKey.toString());
  });

  describe("Basic Functionality (Compatibility Check)", () => {
    it("should initialize successfully", async () => {
      try {
        const existingVault = await pg.program.account.privacyVaultState.fetch(privacyVault);
        console.log("⚠️  Vault already exists, skipping initialization");
        return;
      } catch (e) {
        console.log("✅ Vault doesn't exist, proceeding with initialization");
      }

      const txHash = await pg.program.methods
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

      await pg.connection.confirmTransaction(txHash);

      const privacyVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      
      assert(privacyVaultAccount.isInitialized === true);
      assert(privacyVaultAccount.authority.equals(pg.wallet.publicKey));
      assert(privacyVaultAccount.solVaultBalance.eq(new anchor.BN(0)));
      assert(privacyVaultAccount.totalSupply.eq(new anchor.BN(0)));

      console.log("✅ Enhanced initialization successful");
    });

    it("should handle standard deposits", async () => {
      const depositAmount = new anchor.BN(100_000_000); // 0.1 SOL

      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      const txHash = await pg.program.methods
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

      await pg.connection.confirmTransaction(txHash);

      const updatedVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const fee = depositAmount.mul(new anchor.BN(50)).div(new anchor.BN(10000));
      const netAmount = depositAmount.sub(fee);

      assert(updatedVaultAccount.solVaultBalance.eq(
        initialVaultAccount.solVaultBalance.add(netAmount)
      ));

      console.log("✅ Enhanced deposit successful");
    });

    it("should handle standard withdrawals", async () => {
      const withdrawAmount = new anchor.BN(25_000_000); // 0.025 SOL

      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      const txHash = await pg.program.methods
        .withdraw(withdrawAmount)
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

      await pg.connection.confirmTransaction(txHash);

      const updatedVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      assert(updatedVaultAccount.solVaultBalance.eq(
        initialVaultAccount.solVaultBalance.sub(withdrawAmount)
      ));

      console.log("✅ Enhanced withdrawal successful");
    });
  });

  describe("Enhanced Security Features", () => {
    it("should reject deposits exceeding maximum limit", async () => {
      const tooLarge = new anchor.BN(200_000_000_000); // 200 SOL (above 100 SOL limit)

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

        assert(false, "Should reject large deposit");
      } catch (error) {
        console.log("✅ Large deposit rejected:", error.message);
        assert(error.message.includes("DepositTooLarge") || 
               error.message.includes("InsufficientUserBalance"));
      }
    });

    it("should reject withdrawals exceeding maximum limit", async () => {
      const tooLarge = new anchor.BN(100_000_000_000); // 100 SOL (above 50 SOL limit)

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

        assert(false, "Should reject large withdrawal");
      } catch (error) {
        console.log("✅ Large withdrawal rejected:", error.message);
        assert(error.message.includes("WithdrawTooLarge") || 
               error.message.includes("InsufficientTokenBalance"));
      }
    });

    it("should validate user balance before deposit", async () => {
      const userBalance = await pg.connection.getBalance(secondUserKeypair.publicKey);
      const excessiveAmount = new anchor.BN(userBalance + 1000000000); // More than user has

      try {
        await pg.program.methods
          .deposit(excessiveAmount)
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: secondUserTokenAccount,
            user: secondUserKeypair.publicKey,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .signers([secondUserKeypair])
          .rpc();

        assert(false, "Should reject deposit exceeding balance");
      } catch (error) {
        console.log("✅ Excessive deposit rejected:", error.message);
        assert(error.message.includes("InsufficientUserBalance") || 
               error.message.includes("insufficient"));
      }
    });

    it("should prevent unauthorized authority updates", async () => {
      try {
        await pg.program.methods
          .updateAuthority(secondUserKeypair.publicKey)
          .accounts({
            privacyVault: privacyVault,
            authority: secondUserKeypair.publicKey, // Wrong authority
          })
          .signers([secondUserKeypair])
          .rpc();

        assert(false, "Should prevent unauthorized authority update");
      } catch (error) {
        console.log("✅ Unauthorized authority update blocked:", error.message);
        assert(error.message.includes("has_one") || 
               error.message.includes("constraint"));
      }
    });

    it("should reject zero address authority", async () => {
      try {
        await pg.program.methods
          .updateAuthority(web3.PublicKey.default)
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

    it("should reject excessive fees", async () => {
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
  });

  describe("Multi-User Security", () => {
    it("should handle concurrent user operations safely", async () => {
      const depositAmount = new anchor.BN(50_000_000); // 0.05 SOL

      // User 2 deposit
      const txHash = await pg.program.methods
        .deposit(depositAmount)
        .accounts({
          privacyVault: privacyVault,
          mint: mint,
          vault: vault,
          userTokenAccount: secondUserTokenAccount,
          user: secondUserKeypair.publicKey,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: anchor.utils.token.ASSOCIATED_PROGRAM_ID,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([secondUserKeypair])
        .rpc();

      await pg.connection.confirmTransaction(txHash);

      // Verify both users have tokens
      const user1TokenInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
      const user2TokenInfo = await pg.connection.getTokenAccountBalance(secondUserTokenAccount);

      assert(new anchor.BN(user1TokenInfo.value.amount).gt(new anchor.BN(0)));
      assert(new anchor.BN(user2TokenInfo.value.amount).gt(new anchor.BN(0)));

      console.log("✅ Multi-user operations secure");
    });

    it("should prevent users from withdrawing others' tokens", async () => {
      // User 2 tries to withdraw using User 1's token account
      try {
        await pg.program.methods
          .withdraw(new anchor.BN(10_000_000))
          .accounts({
            privacyVault: privacyVault,
            mint: mint,
            vault: vault,
            userTokenAccount: userTokenAccount, // User 1's account
            user: secondUserKeypair.publicKey, // User 2 trying to use it
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            systemProgram: web3.SystemProgram.programId,
          })
          .signers([secondUserKeypair])
          .rpc();

        assert(false, "Should prevent cross-user token access");
      } catch (error) {
        console.log("✅ Cross-user access prevented:", error.message);
        assert(error.message.includes("constraint") || 
               error.message.includes("owner"));
      }
    });
  });

  describe("State Consistency Validation", () => {
    it("should maintain vault state consistency", async () => {
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const vaultBalance = await pg.connection.getBalance(vault);
      
      // Total supply should equal vault balance (1:1 ratio)
      assert(vaultAccount.totalSupply.eq(vaultAccount.solVaultBalance),
        "Total supply should equal vault balance");

      // Vault should be initialized
      assert(vaultAccount.isInitialized === true,
        "Vault should be initialized");

      // Authority should not be zero
      assert(!vaultAccount.authority.equals(web3.PublicKey.default),
        "Authority should not be zero address");

      // Actual balance should be >= state balance (due to rent exemption)
      assert(vaultBalance >= vaultAccount.solVaultBalance.toNumber(),
        "Actual balance should be >= state balance");

      console.log("✅ State consistency verified");
      console.log("Vault state balance:", vaultAccount.solVaultBalance.toString());
      console.log("Vault actual balance:", vaultBalance.toString());
      console.log("Total supply:", vaultAccount.totalSupply.toString());
    });
  });
});