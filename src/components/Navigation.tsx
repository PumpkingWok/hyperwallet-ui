import React, { useState, useEffect } from 'react';
import { useWeb3React } from '@web3-react/core';
import { Link, useLocation } from 'react-router-dom';
import { injectedConnector } from '../utils/connectors';
import { NETWORKS } from '../config/networks';
import { useWallet } from '../contexts/WalletContext';
import { CoreService } from '../services/core';
import { FactoryService } from '../services/factory';
import { CONTRACTS } from '../config/contracts';

interface WalletCoreStatus {
  [key: string]: {
    isChecking: boolean;
    exists: boolean;
  };
}

const Navigation: React.FC = () => {
  const { active, account, activate, deactivate, library } = useWeb3React();
  const { ownedWallets, selectedWalletId, setSelectedWalletId, refreshWallets } = useWallet();
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isWalletDropdownOpen, setIsWalletDropdownOpen] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);
  const [coreStatuses, setCoreStatuses] = useState<WalletCoreStatus>({});
  const location = useLocation();

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleWalletSelect = (tokenId: string) => {
    setSelectedWalletId(tokenId);
    setIsWalletDropdownOpen(false);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAddress(text);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Check core status for wallets
  useEffect(() => {
    const checkCoreStatuses = async () => {
      if (!library || !active || ownedWallets.length === 0) return;

      const coreService = new CoreService(library);
      const newStatuses: WalletCoreStatus = {};

      // Initialize all wallets as checking
      ownedWallets.forEach(wallet => {
        newStatuses[wallet.address] = { isChecking: true, exists: false };
      });
      setCoreStatuses(newStatuses);

      // Check each wallet one by one
      for (const wallet of ownedWallets) {
        try {
          console.log('Checking core status for wallet:', wallet.address);
          const status = await coreService.coreUserExists(wallet.address);
          console.log('Core status result:', status);
          
          setCoreStatuses(prev => ({
            ...prev,
            [wallet.address]: {
              isChecking: false,
              exists: status.exists
            }
          }));
        } catch (err) {
          console.error('Error checking core status for wallet:', wallet.address, err);
          setCoreStatuses(prev => ({
            ...prev,
            [wallet.address]: {
              isChecking: false,
              exists: false
            }
          }));
        }
      }
    };

    checkCoreStatuses();
  }, [library, active, ownedWallets]);

  // Reset copied state after 2 seconds
  // Handle account and chain changes
  useEffect(() => {
    const ethereum = window.ethereum;
    if (ethereum && 'on' in ethereum) {
      const handleAccountsChanged = async (accounts: string[]) => {
        if (accounts.length === 0) {
          // No accounts - user disconnected
          await disconnectWallet();
        } else if (account && accounts[0] !== account) {
          // Different account - clear state but don't disconnect
          setSelectedWalletId(null);
          setIsWalletDropdownOpen(false);
          deactivate();
        }
      };

      const handleChainChanged = () => {
        // Reload the page when chain changes
        window.location.reload();
      };

      ethereum.on('accountsChanged', handleAccountsChanged);
      ethereum.on('chainChanged', handleChainChanged);

      return () => {
        if (window.ethereum) {
          try {
            ethereum.removeListener('accountsChanged', handleAccountsChanged);
            ethereum.removeListener('chainChanged', handleChainChanged);
          } catch (err) {
            console.log('Error removing listeners:', err);
          }
        }
      };
    }
  }, [account, deactivate]);

  useEffect(() => {
    if (copiedAddress) {
      const timer = setTimeout(() => {
        setCopiedAddress(null);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [copiedAddress]);

  const connectWallet = async () => {
    setIsConnecting(true);
    setError(null);
    try {
      if (window.ethereum) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${NETWORKS.HYPERLIQUID_TESTNET.chainId.toString(16)}` }],
          });
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [
                  {
                    chainId: `0x${NETWORKS.HYPERLIQUID_TESTNET.chainId.toString(16)}`,
                    chainName: NETWORKS.HYPERLIQUID_TESTNET.name,
                    rpcUrls: [NETWORKS.HYPERLIQUID_TESTNET.rpcUrl],
                    nativeCurrency: NETWORKS.HYPERLIQUID_TESTNET.nativeCurrency,
                    blockExplorerUrls: [NETWORKS.HYPERLIQUID_TESTNET.blockExplorer]
                  },
                ],
              });
            } catch (addError) {
              console.error('Error adding Hyperliquid testnet:', addError);
              setError('Failed to add network');
              setIsConnecting(false);
              return;
            }
          } else {
            console.error('Failed to switch network:', switchError);
            setError('Failed to switch network');
            setIsConnecting(false);
            return;
          }
        }
      }

      await activate(injectedConnector);
    } catch (err) {
      console.error('Failed to connect:', err);
      setError('Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const createWallet = async () => {
    if (!library || !account) return;
    
    setIsConnecting(true);
    setError(null);
    
    try {
      const signer = library.getSigner();
      const factory = new FactoryService(CONTRACTS.HYPERWALLET_FACTORY, signer);
      const { tx, address } = await factory.createWallet(account);
      console.log('Creating wallet...', tx.hash);
      console.log('New wallet address:', address);
      console.log('Wallet created!');
      await refreshWallets();
    } catch (err: any) {
      console.error('Failed to create wallet:', err);
      // Handle user rejection more gracefully
      if (err.code === 4001 || err.message?.includes('User denied transaction')) {
        setError('Transaction was rejected');
      } else {
        setError('Failed to create wallet. Please try again.');
      }
    } finally {
      setIsConnecting(false);
      // Auto-hide error after 5 seconds
      setTimeout(() => setError(null), 5000);
    }
  };

  const disconnectWallet = async () => {
    try {
      // Clear local state first
      setError(null);
      setSelectedWalletId(null);
      setIsWalletDropdownOpen(false);
      
      // Deactivate web3-react
      deactivate();
      
      // Clear any cached provider connections
      if (window.ethereum) {
        try {
          // Clear permissions
          await window.ethereum.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }]
          });
        } catch (err) {
          console.log('No permissions to revoke');
        }
      }
    } catch (err) {
      console.error('Failed to disconnect:', err);
    }
  };

  const renderStatusDot = (walletAddress: string) => {
    const status = coreStatuses[walletAddress];
    if (!status) return null;

    if (status.isChecking) {
      return (
        <span className="relative flex h-2.5 w-2.5 mr-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gray-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-gray-500"></span>
        </span>
      );
    }

    return (
      <span className={`h-2.5 w-2.5 rounded-full mr-2 ${
        status.exists 
          ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' 
          : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
      }`}></span>
    );
  };

  const selectedWallet = selectedWalletId 
    ? ownedWallets.find(w => w.tokenId === selectedWalletId)
    : null;

  const commonButtonClasses = "px-6 py-2 font-semibold rounded-lg bg-gradient-to-r text-white transition-all duration-200 transform hover:scale-105";
  const commonLinkClasses = "text-gray-300 hover:text-[#3772ff] transition-colors";

  return (
    <nav className="border-b border-[var(--hl-border)] bg-[#0a0a0a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
              HyperWallet
            </Link>

            {active && (
              <div className="hidden md:flex items-center space-x-6">
                <Link
                  to="/"
                  className={`${commonLinkClasses} ${isActive('/') ? 'text-[#3772ff]' : ''}`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/modules"
                  className={`${commonLinkClasses} ${isActive('/modules') ? 'text-[#3772ff]' : ''}`}
                >
                  Modules
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {active ? (
              <>
                <div className="relative">
                  <button
                    onClick={() => setIsWalletDropdownOpen(!isWalletDropdownOpen)}
                    className={`${commonButtonClasses} from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 flex items-center space-x-2`}
                  >
                    <span>
                      {selectedWallet 
                        ? `Wallet #${selectedWallet.tokenId}`
                        : `Wallets (${ownedWallets.length})`}
                    </span>
                    <svg
                      className={`w-4 h-4 transition-transform ${isWalletDropdownOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {isWalletDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-96 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg shadow-xl z-50">
                      {ownedWallets.length > 0 ? (
                        ownedWallets.map((wallet) => (
                          <div
                            key={wallet.tokenId}
                            className={`p-4 border-b border-[#2a2a2a] last:border-0 hover:bg-[#2a2a2a] transition-colors ${
                              selectedWalletId === wallet.tokenId 
                                ? 'bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-l-2 border-[#3772ff]'
                                : ''
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <button
                                onClick={() => handleWalletSelect(wallet.tokenId)}
                                className="flex-1 text-left"
                              >
                                <div className="flex items-center">
                                  {renderStatusDot(wallet.address)}
                                  <span className="font-mono text-sm text-gray-300">
                                    Wallet #{wallet.tokenId}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500 mt-1 font-mono pl-4">
                                  {truncateAddress(wallet.address)}
                                </div>
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(wallet.address);
                                }}
                                className={`ml-2 p-2 rounded-lg transition-colors ${
                                  copiedAddress === wallet.address
                                    ? 'bg-green-500/20 text-green-400'
                                    : 'hover:bg-[#3a3a3a] text-gray-400'
                                }`}
                                title="Copy address"
                              >
                                {copiedAddress === wallet.address ? (
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                ) : (
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                                  </svg>
                                )}
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-gray-400 text-sm">
                          No wallets found. Create one from the dashboard.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-4">
                  <button
                    onClick={createWallet}
                    disabled={isConnecting}
                    className={`${commonButtonClasses} from-green-500 to-green-600 hover:from-green-600 hover:to-green-700`}
                  >
                    {isConnecting ? 'Creating...' : 'Create Wallet'}
                  </button>
                  <span className="text-gray-400 font-mono">
                    {account ? truncateAddress(account) : ''}
                  </span>
                  <button
                    onClick={disconnectWallet}
                    className={`${commonButtonClasses} from-red-500 to-red-600 hover:from-red-600 hover:to-red-700`}
                  >
                    Disconnect
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className={`${commonButtonClasses} from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600`}
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div 
          className="fixed top-4 right-4 bg-[#1a1a1a] border border-red-500 text-white p-4 rounded-lg shadow-xl z-50 max-w-md"
          style={{ animation: 'slideIn 0.3s ease-out' }}
        >
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 text-red-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-300">
                {error === 'MetaMask Tx Signature: User denied transaction signature.' 
                  ? 'Transaction was rejected'
                  : error}
              </p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="flex-shrink-0 text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;