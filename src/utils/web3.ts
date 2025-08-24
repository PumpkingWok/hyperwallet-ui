import { Web3Provider } from '@ethersproject/providers';
import { InjectedConnector } from '@web3-react/injected-connector';
import { NETWORKS } from '../config/networks';

export const injectedConnector = new InjectedConnector({
  supportedChainIds: [NETWORKS.HYPERLIQUID_TESTNET.chainId], // Hyperliquid testnet
});

export function getLibrary(provider: any): Web3Provider {
  const library = new Web3Provider(provider);
  library.pollingInterval = 12000;
  return library;
}

export const CHAIN_ID = NETWORKS.HYPERLIQUID_TESTNET.chainId;

export const NETWORK_CONFIG = {
  chainId: `0x${CHAIN_ID.toString(16)}`,
  chainName: NETWORKS.HYPERLIQUID_TESTNET.name,
  nativeCurrency: NETWORKS.HYPERLIQUID_TESTNET.nativeCurrency,
  rpcUrls: [NETWORKS.HYPERLIQUID_TESTNET.rpcUrl],
  blockExplorerUrls: [NETWORKS.HYPERLIQUID_TESTNET.blockExplorer]
};