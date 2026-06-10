# USDC Frontend Integration

This document provides a comprehensive overview of the USDC integration for the pSOL privacy-enhanced Solana protocol frontend.

## Overview

The USDC integration enables users to:
- Deposit USDC tokens into the privacy vault
- Withdraw USDC tokens from the privacy vault
- View USDC balances and transaction history
- Use relayer services for enhanced privacy and gasless transactions
- Monitor USDC vault integrity and security

## Components

### Core Integration Files

#### 1. `USDCIntegration.js`
**Location**: `/src/utils/USDCIntegration.js`

Core utility class that handles all USDC-related operations:
- **Balance Management**: Get user USDC balances with caching
- **Transaction Building**: Create USDC transfer and deposit transactions
- **Validation**: Validate USDC amounts and check sufficient balances
- **Formatting**: Format USDC amounts for display
- **Account Management**: Create USDC token accounts if needed
- **Fee Estimation**: Calculate transaction fees including account creation

**Key Methods**:
```javascript
// Get user's USDC balance
const balance = await usdcIntegration.getUserUSDCBalance(userPublicKey);

// Check if user has sufficient balance
const check = await usdcIntegration.checkSufficientBalance(userPublicKey, amount);

// Build complete deposit transaction
const tx = await usdcIntegration.buildUSDCDepositTransaction(userPublicKey, programId, amount);

// Format USDC amount for display
const formatted = usdcIntegration.formatUSDC(amount);
```

#### 2. `USDCDepositComponent.js`
**Location**: `/src/components/USDCDepositComponent.js`

Specialized React component for USDC deposits:
- **Multi-Mode Support**: Standard, Privacy Enhanced, and Gasless deposits
- **Real-time Validation**: Amount validation with error display
- **Balance Checking**: Automatic balance verification
- **Transaction Preview**: Show fees and final amounts
- **Relayer Integration**: Support for Helius and Octane relayers

**Features**:
- Quick amount buttons (10, 50, 100, Max)
- Real-time balance updates
- Account creation warnings
- Transaction cost estimation
- Error handling and user feedback

#### 3. `USDCWithdrawComponent.js`
**Location**: `/src/components/USDCWithdrawComponent.js`

Specialized React component for USDC withdrawals:
- **Vault Balance Checking**: Verify sufficient pUSDC balance
- **Withdrawal Modes**: Standard and Privacy Enhanced
- **Confirmation Flow**: Large withdrawal confirmations
- **Fee Calculation**: Network and service fee display

**Features**:
- Percentage-based withdrawal buttons (25%, 50%, 75%, Max)
- Large withdrawal confirmation dialog
- Real-time vault balance checking
- Privacy mode selection

#### 4. `USDCDashboard.js`
**Location**: `/src/components/USDCDashboard.js`

Comprehensive dashboard for USDC portfolio management:
- **Balance Overview**: Wallet, vault, and total portfolio balances
- **Privacy Controls**: Toggle private balance visibility
- **Transaction History**: Recent USDC transactions
- **Quick Actions**: Direct access to deposit/withdraw
- **USDC Information**: Mint details and supply information

## Integration Points

### 1. Updated Deposit Page
**Location**: `/src/pages/Deposit.js`

Enhanced to support both SOL and USDC deposits:
- **Asset Selection**: Toggle between SOL and USDC
- **Conditional Rendering**: Show appropriate component based on selected asset
- **URL Parameters**: Support for `?asset=USDC` parameter
- **Unified Interface**: Consistent design across both asset types

### 2. Updated Withdraw Page
**Location**: `/src/pages/Withdraw.js`

Enhanced to support both SOL and USDC withdrawals:
- **Asset Selection**: Toggle between SOL and USDC
- **Conditional Rendering**: Show appropriate component based on selected asset
- **Balance Management**: Separate vault balances for each asset
- **Unified Interface**: Consistent design across both asset types

### 3. Enhanced Program Context
**Location**: `/src/contexts/ProgramContext.js`

Updated to include USDC functionality:
- **USDC Integration**: Initialize USDCIntegration class
- **Token Methods**: `depositToken()` and `withdrawToken()` methods
- **Balance Queries**: `getUSDCBalance()` and `getTokenVaultBalance()` methods
- **Transaction Building**: USDC-specific transaction construction

## Configuration

### Network Configuration
The USDC integration supports multiple networks:

```javascript
const USDC_MINT_ADDRESSES = {
  'mainnet-beta': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'devnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  'testnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  'localnet': '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'
};
```

### Environment Variables
Add to your `.env` file:
```bash
REACT_APP_SOLANA_NETWORK=devnet
REACT_APP_USDC_MINT=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
```

## Dependencies

### Required NPM Packages
```json
{
  "@solana/spl-token": "^0.3.8",
  "@solana/web3.js": "^1.87.6",
  "@solana/wallet-adapter-react": "^0.15.35"
}
```

### Installation
```bash
npm install @solana/spl-token
```

## Usage Examples

### Basic USDC Deposit
```javascript
import { useProgram } from '../contexts/ProgramContext';

const { depositToken } = useProgram();

// Deposit 100 USDC
await depositToken('USDC', 100);
```

### Check USDC Balance
```javascript
import { useProgram } from '../contexts/ProgramContext';

const { getUSDCBalance } = useProgram();

const balance = await getUSDCBalance();
console.log(`USDC Balance: ${balance.balanceFormatted}`);
```

### Build Custom USDC Transaction
```javascript
import USDCIntegration from '../utils/USDCIntegration';

const usdcIntegration = new USDCIntegration(connection, 'devnet');

// Check balance
const sufficient = await usdcIntegration.checkSufficientBalance(userPublicKey, 50);

if (sufficient.sufficient) {
  // Build transaction
  const tx = await usdcIntegration.buildUSDCDepositTransaction(
    userPublicKey,
    programId,
    50
  );
  
  // Send transaction
  const signature = await wallet.sendTransaction(tx, connection);
}
```

## Security Features

### 1. Balance Validation
- Real-time balance checking before transactions
- Insufficient balance warnings
- Account existence verification

### 2. Amount Validation
- Decimal place limits (6 decimals for USDC)
- Minimum/maximum amount checks
- Input sanitization

### 3. Transaction Safety
- Fee estimation before execution
- Account creation cost calculation
- Transaction preview with all costs

### 4. Error Handling
- Comprehensive error messages
- Network error recovery
- User-friendly error display

## Relayer Integration

### Supported Relayers
1. **Helius**: Privacy-enhanced transactions
2. **Octane**: Gasless transactions (pay fees with USDC)

### Usage
```javascript
// Privacy-enhanced USDC deposit
<USDCDepositComponent 
  mode="privacy"
  onSuccess={(result) => console.log('Deposit successful')}
  onError={(error) => console.error('Deposit failed')}
/>

// Gasless USDC deposit
<USDCDepositComponent 
  mode="gasless"
  onSuccess={(result) => console.log('Gasless deposit successful')}
  onError={(error) => console.error('Gasless deposit failed')}
/>
```

## Testing

### Unit Tests
Test the USDC integration components:
```bash
npm test -- --testPathPattern=USDC
```

### Integration Tests
Test with devnet USDC:
1. Get devnet USDC from faucet
2. Test deposit flow
3. Test withdrawal flow
4. Verify balance updates

### Manual Testing Checklist
- [ ] USDC account creation
- [ ] Balance display accuracy
- [ ] Deposit transaction success
- [ ] Withdrawal transaction success
- [ ] Error handling for insufficient balance
- [ ] Relayer integration functionality
- [ ] Transaction history display

## Troubleshooting

### Common Issues

#### 1. "USDC account not found"
**Solution**: The component will automatically create the USDC account. Ensure the user has enough SOL for account creation rent.

#### 2. "Insufficient balance" errors
**Solution**: Verify the user has enough USDC tokens and SOL for transaction fees.

#### 3. "Invalid mint address"
**Solution**: Ensure the correct USDC mint address for your network is configured.

#### 4. Transaction failures
**Solution**: Check network connectivity and ensure the program is deployed correctly.

### Debug Mode
Enable debug logging:
```javascript
const usdcIntegration = new USDCIntegration(connection, 'devnet');
usdcIntegration.debug = true;
```

## Future Enhancements

### Planned Features
1. **Multi-token Support**: Support for other SPL tokens
2. **Advanced Analytics**: Portfolio performance tracking
3. **Batch Operations**: Multiple deposits/withdrawals in one transaction
4. **Mobile Optimization**: Enhanced mobile user experience
5. **DeFi Integration**: Yield farming and lending protocols

### Performance Optimizations
1. **Caching**: Enhanced balance and transaction caching
2. **Lazy Loading**: Component-level lazy loading
3. **Batch Queries**: Multiple balance queries in single RPC call
4. **WebSocket**: Real-time balance updates

## Support

For issues or questions regarding the USDC integration:
1. Check the troubleshooting section above
2. Review the component documentation
3. Test with devnet first
4. Verify all dependencies are installed correctly

## License

This USDC integration is part of the pSOL privacy-enhanced Solana protocol and follows the same licensing terms.