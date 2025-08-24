import React, { useEffect, useState } from 'react';
import { useWeb3React } from '@web3-react/core';
import { CONTRACTS } from '../config/contracts';
import { NETWORKS } from '../config/networks';
import { FactoryService } from '../services/factory';

interface WalletEntry {
  id: string;
  address: string;
  owner: string;
}

const Wallets: React.FC = () => {
  const { active, library } = useWeb3React();
  const [wallets, setWallets] = useState<WalletEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWallets = async () => {
      if (!active || !library) {
        setWallets([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const factory = new FactoryService(CONTRACTS.HYPERWALLET_FACTORY, library);
        const currentWalletId = await factory.getCurrentWalletId();
        const walletsData: WalletEntry[] = [];

        for (let i = 0; i < currentWalletId; i++) {
          try {
            const [owner, address] = await Promise.all([
              factory.getOwnerOf(i),
              factory.getWalletAddressByTokenId(i)
            ]);

            walletsData.push({
              id: i.toString(),
              address,
              owner
            });
          } catch (err) {
            console.error(`Error fetching wallet ${i}:`, err);
            // Continue with the next wallet if one fails
          }
        }

        setWallets(walletsData);
      } catch (err: any) {
        console.error('Error fetching wallets:', err);
        setError(err.message || 'Failed to fetch wallets');
      } finally {
        setIsLoading(false);
      }
    };

    fetchWallets();
  }, [active, library]);

  if (!active) {
    return (
      <div className="text-center p-8 card">
        <p className="text-yellow-500">Please connect your wallet to view HyperWallets.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="text-center p-8 card">
        <p className="text-gray-400">Loading wallets...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 card">
        <div className="p-4 bg-red-900/50 border border-red-500 rounded-lg">
          <p className="text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4">
      <h1 className="text-3xl font-bold gradient-text mb-8">All HyperWallets</h1>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#2a2a2a]">
              <th className="py-4 px-6 text-left text-gray-400">ID</th>
              <th className="py-4 px-6 text-left text-gray-400">Wallet Address</th>
              <th className="py-4 px-6 text-left text-gray-400">Owner</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a2a2a]">
            {wallets.map((wallet) => (
              <tr key={wallet.id} className="hover:bg-[#1a1a1a] transition-colors">
                <td className="py-4 px-6 font-mono">#{wallet.id}</td>
                <td className="py-4 px-6">
                  <a
                    href={`${NETWORKS.HYPERLIQUID_TESTNET.blockExplorer}/address/${wallet.address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-[#00c2ff] font-mono transition-colors"
                  >
                    {wallet.address.slice(0, 8)}...{wallet.address.slice(-6)}
                  </a>
                </td>
                <td className="py-4 px-6">
                  <a
                    href={`${NETWORKS.HYPERLIQUID_TESTNET.blockExplorer}/address/${wallet.owner}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-300 hover:text-[#00c2ff] font-mono transition-colors"
                  >
                    {wallet.owner.slice(0, 8)}...{wallet.owner.slice(-6)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Wallets;