import { InjectedConnector } from '@web3-react/injected-connector';
import { NETWORKS } from '../config/networks';

export const injectedConnector = new InjectedConnector({
  supportedChainIds: [NETWORKS.HYPERLIQUID_TESTNET.chainId] // Hyperliquid testnet chain ID
});