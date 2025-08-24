import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useWeb3React } from '@web3-react/core';
import Navigation from './components/Navigation';
import Home from './pages/Home';
import Modules from './pages/Modules';
import { WalletProvider } from './contexts/WalletContext';
import { injectedConnector } from './utils/connectors';

const App: React.FC = () => {
  const { activate, active } = useWeb3React();
  const location = useLocation();

  // Try to reconnect wallet on mount and route changes
  useEffect(() => {
    const connectWallet = async () => {
      try {
        // Check if we were previously connected
        const isAuthorized = await injectedConnector.isAuthorized();
        if (isAuthorized && !active) {
          await activate(injectedConnector);
        }
      } catch (error) {
        console.error('Failed to reconnect wallet:', error);
      }
    };

    connectWallet();
  }, [activate, active, location]);

  return (
    <WalletProvider>
      <div className="min-h-screen bg-[#0a0a0a] text-gray-100 font-sans">
        <Navigation />
        <main className="container mx-auto p-4 mt-4">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/modules" element={<Modules />} />
          </Routes>
        </main>
      </div>
    </WalletProvider>
  );
};

export default App;