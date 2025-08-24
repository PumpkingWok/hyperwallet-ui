import React from 'react';
import { useWeb3React } from '@web3-react/core';
import { Link } from 'react-router-dom';
import { CONTRACTS } from '../config/contracts';
import { useWallet } from '../contexts/WalletContext';
import { FactoryService } from '../services/factory';

interface Module {
  address: string;
  name: string;
  description: string;
}

const AVAILABLE_MODULES: Module[] = [
  {
    address: CONTRACTS.ENABLER_MODULE,
    name: "Enabler Module",
    description: "Enables wallets on Hyperliquid core, requiring HYPE and USDC payments"
  },
  {
    address: CONTRACTS.CORE_WRITER_MODULE,
    name: "Core Writer Module",
    description: "Interacts with Hyperliquid core functions for advanced operations"
  },
  {
    address: CONTRACTS.FLASH_LOAN_MODULE,
    name: "Flash Loan Module",
    description: "Provides flash loan capabilities for HyperWallet users"
  }
];

const Modules: React.FC = () => {
  const { active, library } = useWeb3React();
  const { selectedWalletId, ownedWallets, isLoading: isWalletLoading } = useWallet();
  const [isLoading, setIsLoading] = React.useState<Record<string, boolean>>({});
  const [moduleInfos, setModuleInfos] = React.useState<Record<string, boolean>>({});
  const [error, setError] = React.useState<string | null>(null);

  const selectedWallet = selectedWalletId
    ? ownedWallets.find(w => w.tokenId === selectedWalletId)
    : null;

  const checkModuleStatus = async (moduleAddress: string, walletAddress: string) => {
    if (!library) return;
    
    try {
      const factory = new FactoryService(CONTRACTS.HYPERWALLET_FACTORY, library);
      const info = await factory.isModuleEnabled(walletAddress, moduleAddress);
      setModuleInfos(prev => ({ ...prev, [moduleAddress]: info }));
    } catch (err) {
      console.error('Error checking module status:', err);
    }
  };

  React.useEffect(() => {
    if (selectedWallet && active && library) {
      AVAILABLE_MODULES.forEach(module => {
        checkModuleStatus(module.address, selectedWallet.address);
      });
    }
  }, [selectedWallet, active, library]);

  const handleToggleModule = async (moduleAddress: string) => {
    if (!selectedWallet || !library) {
      setError('Please select a wallet first');
      return;
    }

    setIsLoading(prev => ({ ...prev, [moduleAddress]: true }));
    setError(null);

    try {
      const signer = library.getSigner();
      const factory = new FactoryService(CONTRACTS.HYPERWALLET_FACTORY, signer);
      await factory.toggleModule(selectedWallet.address, moduleAddress);
      await checkModuleStatus(moduleAddress, selectedWallet.address);
    } catch (err: any) {
      console.error('Error toggling module:', err);
      setError(err.message || 'Failed to toggle module');
    } finally {
      setIsLoading(prev => ({ ...prev, [moduleAddress]: false }));
    }
  };

  if (!active || isWalletLoading) {
    return (
      <div className="text-center p-8 card">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        <p className="text-gray-400 mt-4">Loading...</p>
      </div>
    );
  }

  if (!selectedWallet) {
    return (
      <div className="text-center p-8 card">
        <h1 className="text-3xl font-bold gradient-text mb-4">Select a Wallet</h1>
        <p className="text-gray-400">
          Please select a wallet from the dropdown above to manage modules.
        </p>
        <Link 
          to="/" 
          className="mt-4 inline-block px-6 py-2 font-semibold rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600 transition-all duration-200 transform hover:scale-105"
        >
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-3xl font-bold gradient-text mb-8">Available Modules</h1>
      
      {error && (
        <div className="p-4 mb-6 bg-red-900/50 border border-red-500 rounded-lg">
          <p className="text-red-500">{error}</p>
        </div>
      )}

      <div className="grid gap-6">
        {AVAILABLE_MODULES.map((module) => {
          const isEnabled = moduleInfos[module.address];
          
          return (
            <div key={module.address} className="card p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold gradient-text">{module.name}</h3>
                  <p className="text-gray-400 mt-2">{module.description}</p>
                  <p className="text-gray-500 font-mono text-sm mt-2">{module.address}</p>
                  <p className="text-gray-400 mt-2">
                    Status: {isEnabled ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <button
                  onClick={() => handleToggleModule(module.address)}
                  disabled={isLoading[module.address]}
                  className={`px-6 py-2 font-semibold rounded-lg transition-all duration-200 transform hover:scale-105 ${
                    isLoading[module.address]
                      ? 'bg-gray-700 cursor-not-allowed'
                      : isEnabled
                      ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700'
                      : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600'
                  } text-white`}
                >
                  {isLoading[module.address]
                    ? 'Processing...'
                    : isEnabled
                    ? 'Disable'
                    : 'Enable'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Modules;