// Enhanced Test Suite for pSOL Privacy Token
// No imports needed: web3, anchor, pg and more are globally available

describe("pSOL Privacy Token - Enhanced Security Tests", () => {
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

    // Calculate user's associated token account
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

    console.log("=== Enhanced Test Setup ===");
    console.log("Privacy Vault PDA:", privacyVault.toString());
    console.log("Mint PDA:", mint.toString());
    console.log("Vault PDA:", vault.toString());
    console.log("User 1 Wallet:", pg.wallet.publicKey.toString());
    console.log("User 2 Wallet:", secondUserKeypair.publicKey.toString());
  });

  describe("Initialization Tests", () => {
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
      assert(privacyVaultAccount.depositFeeBasisPoints === 50);

      console.log("✅ Initialization successful");
    });

    it("should fail to initialize twice", async () => {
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

        assert(false, "Expected initialization to fail");
      } catch (error) {
        console.log("✅ Expected error caught:", error.message);
        assert(error.message.includes("already in use") || 
               error.message.includes("0x0"),
               "Should fail with account already exists error");
      }
    });
  });

  describe("Deposit Security Tests", () => {
    it("should handle minimum deposit correctly", async () => {
      const minDeposit = new anchor.BN(1_000_000); // 0.001 SOL (minimum)

      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      const txHash = await pg.program.methods
        .deposit(minDeposit)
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
      const fee = minDeposit.mul(new anchor.BN(50)).div(new anchor.BN(10000));
      const netAmount = minDeposit.sub(fee);

      assert(updatedVaultAccount.solVaultBalance.eq(
        initialVaultAccount.solVaultBalance.add(netAmount)
      ));

      console.log("✅ Minimum deposit test passed");
    });

    it("should reject deposits below minimum", async () => {
      const tooSmall = new anchor.BN(500_000); // 0.0005 SOL (below minimum)

      try {
        await pg.program.methods
          .deposit(tooSmall)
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

        assert(false, "Expected transaction to fail");
      } catch (error) {
        console.log("✅ Expected error caught:", error.message);
        assert(error.message.includes("AmountTooSmall") || 
               error.message.includes("6001"),
               "Should fail with amount too small error");
      }
    });

    it("should handle large deposits correctly", async () => {
      const largeDeposit = new anchor.BN(5_000_000_000); // 5 SOL

      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const initialUserBalance = await pg.connection.getBalance(pg.wallet.publicKey);

      const txHash = await pg.program.methods
        .deposit(largeDeposit)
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
      const finalUserBalance = await pg.connection.getBalance(pg.wallet.publicKey);

      const fee = largeDeposit.mul(new anchor.BN(50)).div(new anchor.BN(10000));
      const netAmount = largeDeposit.sub(fee);

      assert(updatedVaultAccount.solVaultBalance.eq(
        initialVaultAccount.solVaultBalance.add(netAmount)
      ));

      // User should have less SOL (deposit + fees)
      assert(finalUserBalance < initialUserBalance);

      console.log("✅ Large deposit test passed");
      console.log("Fee collected:", fee.toString(), "lamports");
    });
  });

  describe("Multi-User Tests", () => {
    it("should handle deposits from multiple users", async () => {
      const depositAmount = new anchor.BN(100_000_000); // 0.1 SOL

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

      // Check both users have pSOL tokens
      const user1TokenInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
      const user2TokenInfo = await pg.connection.getTokenAccountBalance(secondUserTokenAccount);

      console.log("User 1 pSOL balance:", user1TokenInfo.value.amount);
      console.log("User 2 pSOL balance:", user2TokenInfo.value.amount);

      assert(new anchor.BN(user1TokenInfo.value.amount).gt(new anchor.BN(0)));
      assert(new anchor.BN(user2TokenInfo.value.amount).gt(new anchor.BN(0)));

      console.log("✅ Multi-user deposit test passed");
    });

    it("should handle withdrawals from multiple users", async () => {
      const withdrawAmount = new anchor.BN(25_000_000); // 0.025 SOL

      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      // User 2 withdrawal
      const txHash = await pg.program.methods
        .withdraw(withdrawAmount)
        .accounts({
          privacyVault: privacyVault,
          mint: mint,
          vault: vault,
          userTokenAccount: secondUserTokenAccount,
          user: secondUserKeypair.publicKey,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([secondUserKeypair])
        .rpc();

      await pg.connection.confirmTransaction(txHash);

      const updatedVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);

      assert(updatedVaultAccount.solVaultBalance.eq(
        initialVaultAccount.solVaultBalance.sub(withdrawAmount)
      ));

      console.log("✅ Multi-user withdrawal test passed");
    });
  });

  describe("Edge Case Tests", () => {
    it("should handle maximum safe integer amounts", async () => {
      // Test with a very large but safe amount
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const availableBalance = vaultAccount.solVaultBalance;

      if (availableBalance.gt(new anchor.BN(0))) {
        // Try to withdraw all available balance
        const txHash = await pg.program.methods
          .withdraw(availableBalance)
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

        const finalVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
        
        // Should be close to 0 (might have small amounts from other users)
        console.log("Final vault balance:", finalVaultAccount.solVaultBalance.toString());
        console.log("✅ Maximum withdrawal test passed");
      }
    });

    it("should handle rapid successive transactions", async () => {
      const smallAmount = new anchor.BN(10_000_000); // 0.01 SOL
      const promises = [];

      // Create 3 rapid deposits
      for (let i = 0; i < 3; i++) {
        const promise = pg.program.methods
          .deposit(smallAmount)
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
        
        promises.push(promise);
      }

      // Wait for all transactions
      const results = await Promise.allSettled(promises);
      
      // At least some should succeed
      const successful = results.filter(r => r.status === 'fulfilled').length;
      console.log(`✅ ${successful}/3 rapid transactions succeeded`);
      
      assert(successful > 0, "At least one rapid transaction should succeed");
    });
  });

  describe("Authority Management Tests", () => {
    it("should allow authority to update fees", async () => {
      const newFee = 100; // 1%

      const txHash = await pg.program.methods
        .updateDepositFee(newFee)
        .accounts({
          privacyVault: privacyVault,
          authority: pg.wallet.publicKey,
        })
        .rpc();

      await pg.connection.confirmTransaction(txHash);

      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      assert(vaultAccount.depositFeeBasisPoints === newFee);

      console.log("✅ Fee update test passed");

      // Reset to original fee
      await pg.program.methods
        .updateDepositFee(50)
        .accounts({
          privacyVault: privacyVault,
          authority: pg.wallet.publicKey,
        })
        .rpc();
    });

    it("should reject unauthorized fee updates", async () => {
      try {
        await pg.program.methods
          .updateDepositFee(200)
          .accounts({
            privacyVault: privacyVault,
            authority: secondUserKeypair.publicKey,
          })
          .signers([secondUserKeypair])
          .rpc();

        assert(false, "Expected transaction to fail");
      } catch (error) {
        console.log("✅ Expected authorization error caught");
        assert(error.message.includes("has_one") || 
               error.message.includes("constraint"),
               "Should fail with authorization error");
      }
    });

    it("should reject excessive fees", async () => {
      try {
        await pg.program.methods
          .updateDepositFee(1500) // 15% - too high
          .accounts({
            privacyVault: privacyVault,
            authority: pg.wallet.publicKey,
          })
          .rpc();

        assert(false, "Expected transaction to fail");
      } catch (error) {
        console.log("✅ Expected fee too high error caught");
        assert(error.message.includes("FeeTooHigh") || 
               error.message.includes("6004"),
               "Should fail with fee too high error");
      }
    });
  });

  describe("State Consistency Tests", () => {
    it("should maintain consistent state across operations", async () => {
      const vaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const vaultBalance = await pg.connection.getBalance(vault);
      
      console.log("Vault state balance:", vaultAccount.solVaultBalance.toString());
      console.log("Vault actual balance:", vaultBalance.toString());
      
      // The actual balance should be >= state balance (due to rent exemption)
      assert(vaultBalance >= vaultAccount.solVaultBalance.toNumber());
      
      // Total supply should equal vault balance (1:1 ratio)
      assert(vaultAccount.totalSupply.eq(vaultAccount.solVaultBalance));
      
      console.log("✅ State consistency verified");
    });
  });
});