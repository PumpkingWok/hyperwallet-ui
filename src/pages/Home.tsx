import React, { useState, useEffect } from 'react';
import { useWeb3React } from '@web3-react/core';
import { useNavigate } from 'react-router-dom';
import { FactoryService } from '../services/factory';
import { CoreService } from '../services/core';
import { CONTRACTS } from '../config/contracts';
import ModuleInteraction from '../components/ModuleInteraction';
import { useWallet } from '../contexts/WalletContext';

interface WalletCoreStatus {
  isChecking: boolean;
  exists: boolean;
}

const Home: React.FC = () => {
  const { active, library } = useWeb3React();
  const { selectedWalletId, ownedWallets } = useWallet();
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coreStatus, setCoreStatus] = useState<WalletCoreStatus>({
    isChecking: true,
    exists: false
  });
  const navigate = useNavigate();

  const selectedWallet = selectedWalletId
    ? ownedWallets.find(w => w.tokenId === selectedWalletId)
    : null;

  // Check core status
  useEffect(() => {
    const checkCoreStatus = async () => {
      if (!selectedWallet || !library) {
        setCoreStatus({ isChecking: false, exists: false });
        return;
      }

      setCoreStatus({ isChecking: true, exists: false });
      try {
        const coreService = new CoreService(library);
        const status = await coreService.coreUserExists(selectedWallet.address);
        setCoreStatus({ isChecking: false, exists: status.exists });
      } catch (err) {
        console.error('Error checking core status:', err);
        setCoreStatus({ isChecking: false, exists: false });
      }
    };

    checkCoreStatus();
  }, [selectedWallet, library]);

  // Fetch enabled modules for the selected wallet
  useEffect(() => {
    const fetchEnabledModules = async () => {
      if (!selectedWallet || !active || !library) {
        setEnabledModules([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        console.log('Fetching enabled modules for wallet:', selectedWallet.address);
        const factory = new FactoryService(CONTRACTS.HYPERWALLET_FACTORY, library);
        const modules = [
          CONTRACTS.ENABLER_MODULE,
          CONTRACTS.CORE_WRITER_MODULE,
          CONTRACTS.FLASH_LOAN_MODULE
        ];
        const enabled = [];

        for (const moduleAddress of modules) {
          const isEnabled = await factory.isModuleEnabled(selectedWallet.address, moduleAddress);
          console.log('Module status:', { moduleAddress, isEnabled });
          if (isEnabled) {
            enabled.push(moduleAddress);
          }
        }

        setEnabledModules(enabled);
      } catch (err: any) {
        console.error('Error fetching enabled modules:', err);
        setError(err.message || 'Failed to fetch enabled modules');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEnabledModules();
  }, [selectedWallet, active, library]);

  const handleVisitModules = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate('/modules');
  };

  const handleModuleClick = (moduleAddress: string) => {
    if (selectedModule === moduleAddress) {
      // If clicking the same module, close it
      setSelectedModule(null);
    } else {
      // If clicking a different module, switch to it (this automatically closes the previous one)
      setSelectedModule(moduleAddress);
    }
  };

  const renderCoreStatusMessage = () => {
    if (!selectedWallet) return null;

    if (coreStatus.isChecking) {
      return (
        <div className="p-4 bg-gray-800/50 border border-gray-700 rounded-lg flex items-center space-x-3">
          <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500"></div>
          <p className="text-gray-300">Checking core status...</p>
        </div>
      );
    }

    if (!coreStatus.exists) {
      return (
        <div className="p-4 bg-yellow-900/20 border border-yellow-700 rounded-lg space-y-2">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3 className="text-lg font-semibold text-yellow-500">Core Not Enabled</h3>
          </div>
          <p className="text-gray-300">
            This wallet is not enabled on Hyperliquid Core. You can enable it by either:
          </p>
          <ul className="list-disc list-inside text-gray-400 space-y-1 ml-2">
            <li>
              Sending funds directly to the wallet on Hyperliquid Core
            </li>
            <li>
              Using the Enabler Module to enable it from EVM (requires HYPE and USDC)
            </li>
          </ul>
          {!enabledModules.includes(CONTRACTS.ENABLER_MODULE) && (
            <p className="text-gray-400 mt-2">
              Note: Enable the Enabler Module first to use the EVM enablement option.
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="p-4 bg-green-900/20 border border-green-700 rounded-lg flex items-center space-x-2">
        <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <p className="text-green-400">Wallet is enabled on Hyperliquid Core</p>
      </div>
    );
  };

  if (!active) {
    return (
      <div className="text-center p-8 card">
        <h1 className="text-4xl font-bold gradient-text mb-4">
          Welcome to HyperWallet
        </h1>
        <p className="text-gray-400 text-lg mb-8">
          A modern interface for managing your HyperWallet NFTs
        </p>
        <p className="text-yellow-500">
          Please connect your wallet to get started.
        </p>
      </div>
    );
  }

  if (!selectedWallet) {
    return (
      <div className="text-center p-8 card">
        <h1 className="text-3xl font-bold gradient-text mb-4">Select a Wallet</h1>
        <p className="text-gray-400">
          Please select a wallet from the dropdown above to view its enabled modules.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold gradient-text">
          Wallet #{selectedWallet.tokenId} Dashboard
        </h1>
      </div>

      {error && (
        <div className="p-4 bg-red-900/50 border border-red-500 rounded-lg">
          <p className="text-red-500">{error}</p>
        </div>
      )}

      {/* Core Status Section */}
      {renderCoreStatusMessage()}

      <div className="space-y-4">
        <h2 className="text-2xl font-semibold text-[#3772ff]">Enabled Modules</h2>
        
        {isLoading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#3772ff]"></div>
            <p className="text-gray-400 mt-4">Loading modules...</p>
          </div>
        ) : enabledModules.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">No modules enabled for this wallet.</p>
            <p className="text-gray-500 mt-2">
              <button
                onClick={handleVisitModules}
                className="text-[#3772ff] hover:underline"
              >
                Visit the Modules page
              </button>
              {" "}to enable some modules.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {enabledModules.map((moduleAddress) => (
              <div
                key={moduleAddress}
                className="bg-[#111111] border border-[#2a2a2a] rounded-lg overflow-hidden"
              >
                <div 
                  className="p-4 cursor-pointer hover:bg-[#1a1a1a] transition-colors"
                  onClick={() => handleModuleClick(moduleAddress)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-[#3772ff] font-semibold">
                        {moduleAddress === CONTRACTS.ENABLER_MODULE && 'Enabler Module'}
                        {moduleAddress === CONTRACTS.CORE_WRITER_MODULE && 'Core Writer Module'}
                        {moduleAddress === CONTRACTS.FLASH_LOAN_MODULE && 'Flash Loan Module'}
                      </h3>
                      <p className="text-gray-500 font-mono text-sm mt-1">{moduleAddress}</p>
                    </div>
                    <svg
                      className={`w-5 h-5 text-[#3772ff] transition-transform ${
                        selectedModule === moduleAddress ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {selectedModule === moduleAddress && (
                  <div className="border-t border-[#2a2a2a] p-4 bg-[#0a0a0a]">
                    <ModuleInteraction
                      moduleAddress={moduleAddress}
                      walletAddress={selectedWallet.address}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;