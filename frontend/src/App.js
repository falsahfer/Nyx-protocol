import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter, SolflareWalletAdapter } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';
import '@solana/wallet-adapter-react-ui/styles.css';

import WrapInterface from './pages/WrapInterface';
import LPDashboard from './pages/LPDashboard';
import VaultDashboard from './pages/VaultDashboard';
import SimpleDeposit from './pages/SimpleDeposit';
import LendingBorrow from './pages/LendingBorrow';
import Staking from './pages/Staking';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Layout from './components/Layout';

import { ProgramProvider } from './contexts/ProgramContext';
import { RelayerProvider } from './contexts/RelayerContext';
import { ProModeProvider } from './contexts/ProModeContext';

const NYX_BG = { background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 60%, #0d0d1a 100%)' };

const LayoutPage = ({ children }) => <Layout>{children}</Layout>;

function App() {
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = process.env.REACT_APP_SOLANA_RPC_URL || clusterApiUrl(network);
  const wallets = React.useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <ProgramProvider>
            <RelayerProvider>
              <ProModeProvider>
                <Router>
                  <div className="App min-h-screen" style={NYX_BG}>
                    <Routes>
                      {/* Full-screen shield interface */}
                      <Route path="/" element={<WrapInterface />} />
                      <Route path="/shield" element={<WrapInterface />} />

                      {/* Layout-wrapped pages */}
                      <Route path="/lp" element={<LayoutPage><LPDashboard /></LayoutPage>} />
                      <Route path="/vault" element={<LayoutPage><VaultDashboard /></LayoutPage>} />
                      <Route path="/deposit" element={<LayoutPage><SimpleDeposit /></LayoutPage>} />
                      <Route path="/lend" element={<LayoutPage><LendingBorrow /></LayoutPage>} />
                      <Route path="/stake" element={<LayoutPage><Staking /></LayoutPage>} />
                      <Route path="/analytics" element={<LayoutPage><Analytics /></LayoutPage>} />
                      <Route path="/settings" element={<LayoutPage><Settings /></LayoutPage>} />
                    </Routes>

                    <Toaster
                      position="top-right"
                      toastOptions={{
                        duration: 4000,
                        style: { background: '#0d0d1a', color: '#e2e8f0', border: '1px solid #2d1b69' },
                        success: { iconTheme: { primary: '#7c3aed', secondary: '#ffffff' } },
                        error: { iconTheme: { primary: '#ef4444', secondary: '#ffffff' } },
                      }}
                    />
                  </div>
                </Router>
              </ProModeProvider>
            </RelayerProvider>
          </ProgramProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;
