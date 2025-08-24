import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useWeb3React } from '@web3-react/core';
import { Web3Provider } from '@ethersproject/providers';
import { FactoryService } from '../services/factory';
import { CONTRACTS } from '../config/contracts';
import { WalletInfo } from '../types/wallet';

interface WalletContextType {
  selectedWalletId: string | null;
  ownedWallets: WalletInfo[];
  setSelectedWalletId: (tokenId: string | null) => void;
  refreshWallets: () => Promise<void>;
  createNewWallet: () => Promise<void>;
  error: string | null;
  isLoading: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

interface WalletProviderProps {
  children: React.ReactNode;
}

const STORAGE_KEY = 'selectedWalletId';

export const WalletProvider: React.FC<WalletProviderProps> = ({ children }) => {
  const { library, account } = useWeb3React<Web3Provider>();
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [ownedWallets, setOwnedWallets] = useState<WalletInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const factoryAddress = CONTRACTS.HYPERWALLET_FACTORY;

  // Persist selected wallet ID to localStorage
  const handleSetSelectedWalletId = useCallback((tokenId: string | null) => {
    console.log('Setting selected wallet ID:', tokenId);
    if (tokenId) {
      localStorage.setItem(STORAGE_KEY, tokenId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    setSelectedWalletId(tokenId);
  }, []);

  const refreshWallets = useCallback(async () => {
    if (!library || !account) {
      setOwnedWallets([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      console.log('Fetching wallets for account:', account);
      const factory = new FactoryService(factoryAddress, library);
      const wallets = await factory.getWalletsByOwner(account);
      console.log('Fetched wallets:', wallets);
      
      setOwnedWallets(wallets);
      setError(null);

      // Validate selected wallet still exists
      if (selectedWalletId) {
        const walletExists = wallets.some(w => w.tokenId === selectedWalletId);
        if (!walletExists) {
          console.log('Selected wallet no longer exists:', selectedWalletId);
          handleSetSelectedWalletId(wallets.length > 0 ? wallets[0].tokenId : null);
        }
      } else if (wallets.length > 0) {
        // If no wallet selected but we have wallets, select the first one
        handleSetSelectedWalletId(wallets[0].tokenId);
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Error refreshing wallets';
      console.error('Error refreshing wallets:', err);
      setError(errorMessage);
      setOwnedWallets([]);
    } finally {
      setIsLoading(false);
    }
  }, [library, account, factoryAddress, selectedWalletId, handleSetSelectedWalletId]);

  const createNewWallet = useCallback(async () => {
    if (!library || !account) {
      const errorMsg = 'No wallet connected. Please connect your wallet first.';
      console.error(errorMsg);
      setError(errorMsg);
      return;
    }

    try {
      setError(null);
      console.log('Creating wallet for account:', account);
      
      const signer = library.getSigner();
      const signerAddress = await signer.getAddress();
      console.log('Signer address:', signerAddress);
      
      const factory = new FactoryService(factoryAddress, signer);
      console.log('Factory service initialized');
      
      const { address: newWalletAddress } = await factory.createWallet(signerAddress);
      console.log('Created new wallet:', newWalletAddress);
      
      await refreshWallets();
      
      // Find the newly created wallet in the updated list
      const newWallet = (await factory.getWalletsByOwner(account))
        .find(w => w.address.toLowerCase() === newWalletAddress.toLowerCase());

      if (newWallet) {
        handleSetSelectedWalletId(newWallet.tokenId);
      }
    } catch (err: any) {
      let errorMessage = 'Failed to create wallet: ';
      
      if (err.error && err.error.message) {
        errorMessage += err.error.message;
      } else if (err.message) {
        errorMessage += err.message;
      } else {
        errorMessage += 'Unknown error occurred';
      }
      
      console.error('Error creating new wallet:', {
        error: err,
        message: err.message,
        code: err.code,
        data: err.data,
        transaction: err.transaction
      });
      
      setError(errorMessage);
      throw err;
    }
  }, [library, account, factoryAddress, refreshWallets, handleSetSelectedWalletId]);

  // Refresh wallets when account changes
  useEffect(() => {
    if (account) {
      console.log('Account changed, refreshing wallets');
      refreshWallets();
    } else {
      // Clear wallets and selected wallet when disconnected
      setOwnedWallets([]);
      handleSetSelectedWalletId(null);
      setIsLoading(false);
    }
  }, [account, refreshWallets, handleSetSelectedWalletId]);

  return (
    <WalletContext.Provider
      value={{
        selectedWalletId,
        ownedWallets,
        setSelectedWalletId: handleSetSelectedWalletId,
        refreshWallets,
        createNewWallet,
        error,
        isLoading
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};