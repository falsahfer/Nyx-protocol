# pSOL Frontend

A modern, responsive React frontend for the pSOL (Privacy-Enhanced Solana Protocol) with integrated relayer services.

## 🚀 Features

- **Modern React Architecture**: Built with React 18, React Router, and Context API
- **Wallet Integration**: Full Solana wallet adapter support (Phantom, Solflare, Backpack, Glow)
- **Smart Relayer Selection**: Automatic routing between Helius, Octane, and Jito relayers
- **Privacy-First Design**: Enhanced transaction privacy with multiple relayer options
- **Responsive UI**: Mobile-first design with Tailwind CSS
- **Real-time Analytics**: Transaction monitoring and performance metrics
- **Fee Protection**: Built-in fee validation and protection mechanisms

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript support ready
- **Styling**: Tailwind CSS with custom design system
- **Wallet**: Solana Wallet Adapter
- **Charts**: Recharts for analytics visualization
- **Notifications**: React Hot Toast
- **Icons**: Heroicons
- **Build Tool**: Create React App

## 📦 Installation

1. **Clone and navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Run the setup script**:
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```

3. **Or install manually**:
   ```bash
   npm install
   ```

## ⚙️ Configuration

### Environment Variables

Create a `.env.local` file in the frontend directory:

```env
# Solana Configuration
REACT_APP_SOLANA_RPC_URL=https://api.devnet.solana.com
REACT_APP_PROGRAM_ID=Af8882dfoUCosdzVHuksbCHAw3CgjvKLjLyuNpJZzcXY

# Relayer Service URLs
REACT_APP_HELIUS_RELAYER_URL=http://localhost:3001
REACT_APP_OCTANE_RELAYER_URL=http://localhost:3002
REACT_APP_JITO_RELAYER_URL=http://localhost:3003

# Network
REACT_APP_NETWORK=devnet
```

### Required Services

Make sure these relayer services are running:

1. **Helius Relayer** (Port 3001): Privacy-enhanced transactions
2. **Octane Relayer** (Port 3002): Gasless transactions
3. **Jito Relayer** (Port 3003): MEV protection

## 🚀 Getting Started

1. **Start the development server**:
   ```bash
   npm start
   ```

2. **Open your browser**:
   Navigate to `http://localhost:3000`

3. **Connect your wallet**:
   Click "Connect Wallet" and select your preferred Solana wallet

## 📱 Application Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.js       # Main layout wrapper
│   ├── StatsCard.js    # Statistics display component
│   ├── QuickActions.js # Quick action buttons
│   ├── RelayerComponents.jsx # Relayer selection UI
│   └── ...
├── contexts/           # React contexts
│   ├── ProgramContext.js    # Solana program integration
│   └── RelayerContext.js    # Relayer management
├── pages/              # Main application pages
│   ├── Dashboard.js    # Main dashboard
│   ├── Deposit.js      # Deposit interface
│   ├── Withdraw.js     # Withdrawal interface
│   ├── Relayers.js     # Relayer management
│   ├── Analytics.js    # Analytics dashboard
│   └── Settings.js     # User settings
├── utils/              # Utility functions
│   ├── UnifiedRelayerManager.js # Smart relayer routing
│   └── RelayerFeeProtection.js  # Fee protection system
└── App.js              # Main application component
```

## 🎯 Key Features

### Smart Relayer Selection

The frontend automatically selects the best relayer based on:

- **Transaction size**: Large transactions → Jito (MEV protection)
- **User preferences**: Privacy → Helius, Gasless → Octane
- **Network conditions**: Service availability and performance
- **Fee optimization**: Best cost-effectiveness

### Transaction Modes

1. **Smart Mode**: Automatic relayer selection
2. **Privacy Mode**: Enhanced privacy via Helius
3. **Gasless Mode**: Pay fees with USDC via Octane
4. **MEV Protected**: High-value protection via Jito
5. **Standard Mode**: Direct program interaction

### Fee Protection

- Maximum fee limits (configurable)
- Trusted relayer verification
- Real-time fee breakdown
- User approval workflow

## 🔧 Development

### Available Scripts

- `npm start`: Start development server
- `npm run build`: Build for production
- `npm test`: Run test suite
- `npm run eject`: Eject from Create React App

### Code Style

The project uses:
- ESLint for code linting
- Prettier for code formatting
- Tailwind CSS for styling

### Component Guidelines

1. **Functional Components**: Use React hooks
2. **Context Usage**: Access program and relayer state via contexts
3. **Error Handling**: Comprehensive error boundaries and user feedback
4. **Responsive Design**: Mobile-first approach

## 🎨 Styling

### Design System

The app uses a custom design system built on Tailwind CSS:

- **Colors**: Purple/blue gradient theme with Solana branding
- **Typography**: Inter font family
- **Components**: Reusable component classes
- **Dark Theme**: Optimized for dark mode usage

### Custom Classes

```css
.btn-primary     # Primary action buttons
.btn-secondary   # Secondary buttons
.card           # Content cards
.input-field    # Form inputs
.gradient-text  # Gradient text effect
.glass-effect   # Glassmorphism effect
```

## 🔐 Security

### Best Practices

1. **Private Key Safety**: Never store private keys in frontend
2. **RPC Security**: Validate all RPC responses
3. **Fee Validation**: Built-in fee protection mechanisms
4. **Input Sanitization**: All user inputs are validated

### Wallet Security

- Uses official Solana Wallet Adapter
- Supports hardware wallets
- Transaction confirmation required
- Auto-lock functionality

## 📊 Analytics

The analytics dashboard provides:

- **Transaction Volume**: Historical volume tracking
- **Relayer Usage**: Service utilization metrics
- **Fee Analysis**: Cost optimization insights
- **Performance Metrics**: Speed and success rates

## 🔧 Troubleshooting

### Common Issues

1. **Wallet Connection Issues**:
   - Ensure wallet extension is installed
   - Check network compatibility (Devnet/Mainnet)
   - Clear browser cache if needed

2. **Relayer Service Errors**:
   - Verify relayer services are running
   - Check service URLs in environment variables
   - Monitor service health in Relayers page

3. **Transaction Failures**:
   - Check wallet balance
   - Verify network connectivity
   - Review transaction parameters

### Debug Mode

Enable debug logging by setting:
```javascript
localStorage.setItem('debug', 'psol:*');
```

## 🚀 Deployment

### Production Build

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Deploy to your hosting service**:
   - Vercel, Netlify, or any static hosting
   - Configure environment variables
   - Set up custom domain (optional)

### Environment Configuration

For production, update environment variables:
- Use Mainnet RPC endpoints
- Update program ID to production version
- Configure production relayer URLs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the troubleshooting section
- Review the relayer service documentation
- Open an issue on GitHub

---

**Built with ❤️ for the Solana ecosystem**