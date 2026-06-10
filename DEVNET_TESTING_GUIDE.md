# 🚀 pSOL Privacy Token - Complete Devnet Testing Guide

## 📋 Prerequisites

Before starting, ensure you have:

- ✅ **Rust** installed (`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`)
- ✅ **Solana CLI** installed (`sh -c "$(curl -sSfL https://release.solana.com/v1.17.0/install)"`)
- ✅ **Anchor** installed (`cargo install --git https://github.com/coral-xyz/anchor avm --locked --force`)
- ✅ **Node.js** installed (for frontend testing)

## 🎯 Step-by-Step Deployment Process

### Step 1: Environment Setup

```bash
# Navigate to your project
cd /home/verdiii6464/projectS

# Make scripts executable
chmod +x deploy_devnet.sh test_devnet.sh

# Set Solana to devnet
solana config set --url https://api.devnet.solana.com

# Check your configuration
solana config get
```

### Step 2: Wallet Setup

```bash
# Check if you have a wallet
solana address

# If no wallet exists, create one
solana-keygen new

# Request devnet SOL for testing
solana airdrop 5

# Verify balance
solana balance
```

### Step 3: Deploy to Devnet

```bash
# Run the deployment script
./deploy_devnet.sh
```

This script will:
- ✅ Verify your environment
- ✅ Create/update Anchor.toml
- ✅ Build your program
- ✅ Deploy to devnet
- ✅ Verify deployment

### Step 4: Run Comprehensive Tests

```bash
# Run the testing script
./test_devnet.sh
```

This script will:
- ✅ Generate test accounts
- ✅ Fund test accounts
- ✅ Initialize all program components
- ✅ Test core functionality
- ✅ Verify everything works

### Step 5: Frontend Integration

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Update configuration for devnet
# (The devnet.js config file is already created)

# Start frontend in devnet mode
REACT_APP_NETWORK=devnet npm start
```

## 🧪 Manual Testing Commands

### Basic Program Testing

```bash
# Check program deployment
solana program show Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY

# Monitor program logs
solana logs Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY

# Check your wallet balance
solana balance

# Request more SOL if needed
solana airdrop 5
```

### Account Verification

```bash
# Check program accounts
solana account Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY

# Check test user balance
solana balance -k test_accounts/test_user.json

# Check test relayer balance
solana balance -k test_accounts/test_relayer.json
```

### Advanced Testing

```bash
# Run Anchor tests on devnet
anchor test --provider.cluster devnet

# Run specific test files
cargo test --test integration_tests
cargo test --test security_tests
cargo test --test user_vault_tests

# Run JavaScript tests
node test_protocol.js
```

## 🔍 Verification Checklist

After deployment, verify these components:

### ✅ Core Program
- [ ] Program deployed successfully
- [ ] Program is executable
- [ ] Privacy vault initialized
- [ ] Main mint created

### ✅ User Vault System
- [ ] User vault registry initialized
- [ ] Test user identity created
- [ ] Test user vault created
- [ ] User vault metadata set

### ✅ Relayer Network
- [ ] Relayer registry initialized
- [ ] Test relayer registered
- [ ] Fee tracking system active

### ✅ Security Features
- [ ] Rate limiting active
- [ ] Emergency controls functional
- [ ] Access controls working

## 🌐 Devnet Resources

### Solana Explorer Links
- **Program**: https://explorer.solana.com/address/Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY?cluster=devnet
- **Your Wallet**: https://explorer.solana.com/address/YOUR_WALLET_ADDRESS?cluster=devnet

### Useful Devnet Tools
- **Solana Faucet**: https://faucet.solana.com/
- **Devnet RPC**: https://api.devnet.solana.com
- **WebSocket**: wss://api.devnet.solana.com/

## 🐛 Troubleshooting

### Common Issues and Solutions

#### 1. "Program not found" Error
```bash
# Redeploy the program
anchor build
anchor deploy --provider.cluster devnet
```

#### 2. "Insufficient funds" Error
```bash
# Request more SOL
solana airdrop 5
```

#### 3. "Account already exists" Error
```bash
# This is usually fine - the account was already initialized
# Check the account state instead
solana account ACCOUNT_ADDRESS
```

#### 4. Build Errors
```bash
# Clean and rebuild
cargo clean
anchor build
```

#### 5. Network Issues
```bash
# Verify devnet connection
solana config get
solana cluster-version
```

## 📊 Testing Scenarios

### Scenario 1: Basic Privacy Operations
1. Initialize program
2. Deposit SOL → mint pSOL
3. Perform confidential transfer
4. Withdraw SOL ← burn pSOL

### Scenario 2: User Vault Management
1. Create user identity
2. Initialize user vault
3. Deposit to user vault
4. Update vault metadata
5. Withdraw from user vault

### Scenario 3: Relayer Network
1. Initialize relayer registry
2. Register test relayer
3. Execute relayed transaction
4. Verify fee collection

### Scenario 4: Multi-Token Support
1. Initialize token vault (USDC)
2. Deposit tokens
3. Confidential token transfers
4. Withdraw tokens

## 🚀 Next Steps After Successful Testing

1. **Frontend Integration**
   - Connect wallet to devnet
   - Test all UI components
   - Verify transaction flows

2. **Advanced Testing**
   - Load testing with multiple users
   - Security testing scenarios
   - Performance benchmarking

3. **Integration Testing**
   - Test with external relayers (Helius, Jito, Octane)
   - Cross-program interactions
   - Multi-signature scenarios

4. **Monitoring Setup**
   - Set up transaction monitoring
   - Error tracking and alerting
   - Performance metrics

5. **Documentation**
   - API documentation
   - User guides
   - Developer integration guides

## 💡 Pro Tips

- **Always check logs**: `solana logs PROGRAM_ID` is your best friend
- **Use Solana Explorer**: Visual verification of all transactions
- **Keep test accounts funded**: Automate airdrop requests
- **Monitor rate limits**: Devnet has generous limits but they exist
- **Test incrementally**: Start with basic operations, then add complexity

## 🎉 Success Indicators

You'll know everything is working when:

✅ All deployment scripts complete without errors
✅ Program shows as executable on Solana Explorer  
✅ Test transactions appear on Solana Explorer
✅ Frontend connects and displays correct data
✅ All test scenarios pass
✅ Logs show expected program execution

---

**Ready to deploy?** Run `./deploy_devnet.sh` to get started! 🚀