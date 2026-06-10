// No imports needed: web3, anchor, pg and more are globally available

describe("pSOL Privacy Token Tests", () => {
  let privacyVault: web3.PublicKey;
  let mint: web3.PublicKey;
  let vault: web3.PublicKey;
  let userTokenAccount: web3.PublicKey;
  let privacyVaultBump: number;
  let mintBump: number;
  let vaultBump: number;

  before(async () => {
    // Derive PDAs with bumps
    [privacyVault, privacyVaultBump] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("privacy_vault")],
      pg.program.programId
    );

    [mint, mintBump] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("psol_mint")],
      pg.program.programId
    );

    [vault, vaultBump] = web3.PublicKey.findProgramAddressSync(
      [Buffer.from("sol_vault")],
      pg.program.programId
    );

    // Calculate user's associated token account
    userTokenAccount = await anchor.utils.token.associatedAddress({
      mint: mint,
      owner: pg.wallet.publicKey,
    });

    console.log("=== Test Setup ===");
    console.log("Privacy Vault PDA:", privacyVault.toString());
    console.log("Mint PDA:", mint.toString());
    console.log("Vault PDA:", vault.toString());
    console.log("User Token Account:", userTokenAccount.toString());
    console.log("User Wallet:", pg.wallet.publicKey.toString());
    console.log("Program ID:", pg.program.programId.toString());
  });

  it("initialize", async () => {
    console.log("\n=== Initialize Test ===");

    try {
      // Check if accounts already exist (for re-runs)
      try {
        const existingVault = await pg.program.account.privacyVaultState.fetch(privacyVault);
        console.log("⚠️  Vault already exists, skipping initialization");
        console.log("Existing vault authority:", existingVault.authority.toString());
        console.log("Current vault balance:", existingVault.solVaultBalance.toString());
        console.log("Current total supply:", existingVault.totalSupply.toString());
        return;
      } catch (e) {
        // Account doesn't exist, proceed with initialization
        console.log("✅ Vault doesn't exist, proceeding with initialization");
      }

      // Send initialize transaction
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

      console.log(`✅ Initialize transaction: ${txHash}`);

      // Wait for confirmation
      const latestBlockHash = await pg.connection.getLatestBlockhash();
      await pg.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: txHash,
      });

      // Fetch the created privacy vault account
      const privacyVaultAccount = await pg.program.account.privacyVaultState.fetch(
        privacyVault
      );

      console.log("✅ Privacy Vault initialized successfully!");
      console.log("Authority:", privacyVaultAccount.authority.toString());
      console.log("Mint:", privacyVaultAccount.mint.toString());
      console.log("Vault:", privacyVaultAccount.vault.toString());
      console.log("Is Initialized:", privacyVaultAccount.isInitialized);
      console.log("SOL Vault Balance:", privacyVaultAccount.solVaultBalance.toString());
      console.log("Total Supply:", privacyVaultAccount.totalSupply.toString());
      console.log("Deposit Fee (BP):", privacyVaultAccount.depositFeeBasisPoints);

      // Verify the initialization
      assert(privacyVaultAccount.isInitialized === true);
      assert(privacyVaultAccount.authority.equals(pg.wallet.publicKey));
      assert(privacyVaultAccount.solVaultBalance.eq(new anchor.BN(0)));
      assert(privacyVaultAccount.totalSupply.eq(new anchor.BN(0)));
      assert(privacyVaultAccount.depositFeeBasisPoints === 50); // 0.5%

    } catch (error) {
      console.error("Initialize failed:", error);
      console.error("Error logs:", error.logs);
      throw error;
    }
  });

  it("deposit", async () => {
    console.log("\n=== Deposit Test ===");

    // Deposit amount (0.1 SOL)
    const depositAmount = new anchor.BN(100_000_000); // 0.1 SOL in lamports

    console.log(`💰 Depositing ${depositAmount.toString()} lamports (0.1 SOL)`);

    try {
      // Get initial state - this is what we'll compare against
      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(privacyVault);
      const initialUserBalance = await pg.connection.getBalance(pg.wallet.publicKey);
      
      console.log("Initial user SOL balance:", initialUserBalance);
      console.log("Initial vault SOL balance (state):", initialVaultAccount.solVaultBalance.toString());
      console.log("Initial total supply:", initialVaultAccount.totalSupply.toString());
      console.log("Vault initialized:", initialVaultAccount.isInitialized);

      // Get initial user pSOL balance (if any)
      let initialUserPsolBalance = new anchor.BN(0);
      try {
        const userTokenAccountInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
        initialUserPsolBalance = new anchor.BN(userTokenAccountInfo.value.amount);
        console.log("Initial user pSOL balance:", initialUserPsolBalance.toString());
      } catch (e) {
        console.log("User token account doesn't exist yet, starting with 0 pSOL");
      }

      // Send deposit transaction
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

      console.log(`✅ Deposit transaction: ${txHash}`);

      // Wait for confirmation
      const latestBlockHash = await pg.connection.getLatestBlockhash();
      await pg.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: txHash,
      });

      // Fetch updated privacy vault account
      const updatedVaultAccount = await pg.program.account.privacyVaultState.fetch(
        privacyVault
      );

      // Calculate expected values based on THIS deposit
      const fee = depositAmount.mul(new anchor.BN(50)).div(new anchor.BN(10000)); // 0.5% fee
      const netAmount = depositAmount.sub(fee);

      console.log("✅ Deposit successful!");
      console.log("Fee deducted:", fee.toString(), "lamports");
      console.log("Net amount from this deposit:", netAmount.toString(), "lamports");
      console.log("Updated vault SOL balance:", updatedVaultAccount.solVaultBalance.toString());
      console.log("Updated total pSOL supply:", updatedVaultAccount.totalSupply.toString());

      // Verify the deposit - check the CHANGE, not absolute values
      const expectedVaultBalance = initialVaultAccount.solVaultBalance.add(netAmount);
      const expectedTotalSupply = initialVaultAccount.totalSupply.add(netAmount);

      assert(updatedVaultAccount.solVaultBalance.eq(expectedVaultBalance), 
        `Expected vault balance ${expectedVaultBalance.toString()}, got ${updatedVaultAccount.solVaultBalance.toString()}`);
      assert(updatedVaultAccount.totalSupply.eq(expectedTotalSupply),
        `Expected total supply ${expectedTotalSupply.toString()}, got ${updatedVaultAccount.totalSupply.toString()}`);

      // Check user's pSOL token balance increased by the net amount
      try {
        const userTokenAccountInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
        console.log("Updated user pSOL balance:", userTokenAccountInfo.value.amount);
        
        // Convert to BN for comparison
        const finalUserPsolBalance = new anchor.BN(userTokenAccountInfo.value.amount);
        const expectedUserBalance = initialUserPsolBalance.add(netAmount);
        
        assert(finalUserPsolBalance.eq(expectedUserBalance), 
          `User pSOL balance should increase by net deposit amount. Expected: ${expectedUserBalance.toString()}, Got: ${finalUserPsolBalance.toString()}`);
        
        console.log("✅ User token balance verified!");
        
      } catch (error) {
        console.log("User token account error:", error.message);
        throw error;
      }

      // Verify vault actually received SOL
      const vaultBalance = await pg.connection.getBalance(vault);
      console.log("Vault SOL balance (actual):", vaultBalance);

    } catch (error) {
      console.error("Deposit failed:", error);
      console.error("Error logs:", error.logs);
      throw error;
    }
  });

  it("withdraw", async () => {
    console.log("\n=== Withdraw Test ===");

    // Withdraw amount (0.05 SOL worth of pSOL)
    const withdrawAmount = new anchor.BN(50_000_000); // 0.05 SOL in lamports

    console.log(`💸 Withdrawing ${withdrawAmount.toString()} lamports (0.05 SOL)`);

    try {
      // Get initial balances
      const initialVaultAccount = await pg.program.account.privacyVaultState.fetch(
        privacyVault
      );
      const initialUserBalance = await pg.connection.getBalance(pg.wallet.publicKey);
      const initialVaultBalance = await pg.connection.getBalance(vault);

      console.log("Initial vault SOL balance (state):", initialVaultAccount.solVaultBalance.toString());
      console.log("Initial vault SOL balance (actual):", initialVaultBalance);
      console.log("Initial user SOL balance:", initialUserBalance);

      // Check user has enough pSOL tokens
      const userTokenAccountInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
      const userPsolBalance = new anchor.BN(userTokenAccountInfo.value.amount);
      console.log("User pSOL balance before withdraw:", userPsolBalance.toString());

      assert(userPsolBalance.gte(withdrawAmount), 
        `User doesn't have enough pSOL tokens. Has: ${userPsolBalance.toString()}, Needs: ${withdrawAmount.toString()}`);

      // Send withdraw transaction - ✅ CHANGE 1: Added systemProgram
      const txHash = await pg.program.methods
        .withdraw(withdrawAmount)
        .accounts({
          privacyVault: privacyVault,
          mint: mint,
          vault: vault,
          userTokenAccount: userTokenAccount,
          user: pg.wallet.publicKey,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          systemProgram: web3.SystemProgram.programId, // ✅ ADDED THIS LINE
        })
        .rpc();

      console.log(`✅ Withdraw transaction: ${txHash}`);

      // Wait for confirmation
      const latestBlockHash = await pg.connection.getLatestBlockhash();
      await pg.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature: txHash,
      });

      // Fetch updated accounts
      const updatedVaultAccount = await pg.program.account.privacyVaultState.fetch(
        privacyVault
      );
      const finalUserBalance = await pg.connection.getBalance(pg.wallet.publicKey);
      const finalVaultBalance = await pg.connection.getBalance(vault);

      console.log("✅ Withdraw successful!");
      console.log("Vault SOL balance (state):", updatedVaultAccount.solVaultBalance.toString());
      console.log("Total pSOL supply:", updatedVaultAccount.totalSupply.toString());
      console.log("Final vault SOL balance (actual):", finalVaultBalance);
      console.log("User SOL balance change:", (finalUserBalance - initialUserBalance).toString());

      // Verify the withdrawal
      const expectedVaultBalance = initialVaultAccount.solVaultBalance.sub(withdrawAmount);
      const expectedTotalSupply = initialVaultAccount.totalSupply.sub(withdrawAmount);

      assert(updatedVaultAccount.solVaultBalance.eq(expectedVaultBalance),
        `Expected vault balance ${expectedVaultBalance.toString()}, got ${updatedVaultAccount.solVaultBalance.toString()}`);
      assert(updatedVaultAccount.totalSupply.eq(expectedTotalSupply),
        `Expected total supply ${expectedTotalSupply.toString()}, got ${updatedVaultAccount.totalSupply.toString()}`);

      // User should have received SOL (minus transaction fees)
      // We can't check exact amount due to transaction fees, but should be positive
      console.log("SOL received (minus tx fees):", finalUserBalance - initialUserBalance);

      // Check updated pSOL token balance
      const finalTokenAccountInfo = await pg.connection.getTokenAccountBalance(userTokenAccount);
      console.log("Updated user pSOL balance:", finalTokenAccountInfo.value.amount);
      
      const finalUserPsolBalance = new anchor.BN(finalTokenAccountInfo.value.amount);
      const expectedPsolBalance = userPsolBalance.sub(withdrawAmount);
      assert(finalUserPsolBalance.eq(expectedPsolBalance), 
        `User pSOL balance should be reduced by withdraw amount. Expected: ${expectedPsolBalance.toString()}, Got: ${finalUserPsolBalance.toString()}`);
      
      console.log("✅ User token balance after withdrawal verified!");

    } catch (error) {
      console.error("Withdraw failed:", error);
      console.error("Error logs:", error.logs);
      throw error;
    }
  });

  it("error handling - insufficient balance", async () => {
    console.log("\n=== Error Handling Test ===");

    // Try to withdraw more than available
    const excessiveAmount = new anchor.BN(10_000_000_000); // 10 SOL

    try {
      // ✅ CHANGE 2: Added systemProgram
      await pg.program.methods
        .withdraw(excessiveAmount)
        .accounts({
          privacyVault: privacyVault,
          mint: mint,
          vault: vault,
          userTokenAccount: userTokenAccount,
          user: pg.wallet.publicKey,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          systemProgram: web3.SystemProgram.programId, // ✅ ADDED THIS LINE
        })
        .rpc();

      // Should not reach here
      assert(false, "Expected transaction to fail");

    } catch (error) {
      console.log("✅ Expected error caught:", error.message);
      console.log("Error code:", error.code);
      console.log("Error logs:", error.logs);
      
      // Check for specific error conditions
      const hasInsufficientError = error.message.includes("InsufficientBalance") ||
                                   error.message.includes("insufficient") ||
                                   error.code === 6002 || // Our custom error code
                                   (error.logs && error.logs.some(log => 
                                     log.includes("InsufficientBalance") || 
                                     log.includes("insufficient")
                                   ));
      
      assert(hasInsufficientError, "Should fail with insufficient balance error");
      console.log("✅ Insufficient balance error correctly detected!");
    }
  });

  it("error handling - invalid amount", async () => {
    console.log("\n=== Invalid Amount Test ===");

    // Try to deposit 0 amount
    const zeroAmount = new anchor.BN(0);

    try {
      await pg.program.methods
        .deposit(zeroAmount)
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

      // Should not reach here
      assert(false, "Expected transaction to fail");

    } catch (error) {
      console.log("✅ Expected error caught:", error.message);
      console.log("Error code:", error.code);
      
      // Check for specific error conditions
      const hasInvalidAmountError = error.message.includes("InvalidAmount") ||
                                    error.message.includes("invalid") ||
                                    error.code === 6000 || // Our custom error code
                                    (error.logs && error.logs.some(log => 
                                      log.includes("InvalidAmount") || 
                                      log.includes("invalid")
                                    ));
      
      assert(hasInvalidAmountError, "Should fail with invalid amount error");
      console.log("✅ Invalid amount error correctly detected!");
    }
  });
});