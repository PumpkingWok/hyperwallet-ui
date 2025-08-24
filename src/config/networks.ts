export const NETWORKS = {
  HYPERLIQUID_TESTNET: {
    chainId: 998,  // Hyperliquid testnet chain ID
    name: 'Hyperliquid Testnet',
    rpcUrl: 'https://rpc.hyperliquid-testnet.xyz/evm',  // Official Hyperliquid testnet RPC
    nativeCurrency: {
      name: 'ETH',
      symbol: 'ETH',
      decimals: 18
    },
    blockExplorer: 'https://explorer.hyperliquid-testnet.xyz'
  }
} as const;

export const DEFAULT_NETWORK = NETWORKS.HYPERLIQUID_TESTNET;