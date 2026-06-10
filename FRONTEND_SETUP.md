# pSOL Privacy Token Frontend Setup

## Quick Setup Commands

```bash
# Create React app
npx create-react-app psol-frontend
cd psol-frontend

# Install Solana dependencies
npm install @solana/web3.js @solana/wallet-adapter-react @solana/wallet-adapter-react-ui @solana/wallet-adapter-wallets @solana/wallet-adapter-base @coral-xyz/anchor

# Install UI dependencies
npm install @mui/material @emotion/react @emotion/styled @mui/icons-material

# Install additional utilities
npm install react-hot-toast recharts

# Start development server
npm start
```

## Project Structure
```
psol-frontend/
├── src/
│   ├── components/
│   │   ├── WalletConnection.js
│   │   ├── DepositForm.js
│   │   ├── WithdrawForm.js
│   │   ├── BalanceDisplay.js
│   │   └── TransactionHistory.js
│   ├── hooks/
│   │   ├── useProgram.js
│   │   └── useBalance.js
│   ├── utils/
│   │   ├── anchor.js
│   │   └── constants.js
│   ├── App.js
│   └── index.js
```

## Key Features to Implement

### 1. **Wallet Connection**
- Support for Phantom, Solflare, Backpack
- Auto-connect on page load
- Disconnect functionality

### 2. **Main Dashboard**
- SOL balance display
- pSOL balance display
- Vault statistics (TVL, total supply)
- Recent transactions

### 3. **Deposit Interface**
- Amount input with validation
- Fee calculation preview
- Transaction confirmation
- Success/error handling

### 4. **Withdraw Interface**
- pSOL balance check
- Daily limit display
- Amount validation
- Transaction processing

### 5. **Admin Panel** (for authority)
- Pause/unpause contract
- Update fees
- Update withdrawal limits
- View vault statistics

## Environment Variables (.env)
```
REACT_APP_SOLANA_NETWORK=devnet
REACT_APP_PROGRAM_ID=Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY
REACT_APP_RPC_ENDPOINT=https://api.devnet.solana.com
```

## Next Steps
1. Set up the basic React structure
2. Implement wallet connection
3. Create program interaction hooks
4. Build deposit/withdraw forms
5. Add transaction history
6. Implement admin functions
7. Add responsive design
8. Deploy to Vercel/Netlify