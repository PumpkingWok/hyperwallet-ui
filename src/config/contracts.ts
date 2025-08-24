export const CONTRACTS = {
  HYPERWALLET_FACTORY: '0xB8e846D9D468Fac7B09d64010D2Db691dfF412b0',
  ENABLER_MODULE: '0x6f2073b16FF0605FaC1b2a8C36c24A57AAEa3a0C',
  CORE_WRITER_MODULE: '0xcbcfb0cad9ec79e07c545f7b955f86096529150d',
  FLASH_LOAN_MODULE: '0x2A2a87B8501001b751a944e57a2eB6BedB81d5d3',
  USDC: '0xd9CBEC81df392A88AEff575E962d149d57F4d6bc'
} as const;

export const REQUIRED_AMOUNTS = {
  NATIVE_TOKEN: '0.0004', // HYPE amount required (in ETH units)
  USDC: '1' // USDC amount required (in USDC units)
} as const;

export const MODULE_METADATA = {
  [CONTRACTS.ENABLER_MODULE]: {
    defaultName: 'Enabler Module',
    description: 'Enables wallets on Hyperliquid core, requiring HYPE and USDC payments'
  },
  [CONTRACTS.CORE_WRITER_MODULE]: {
    defaultName: 'Core Writer Module',
    description: 'Interacts with Hyperliquid core functions for advanced operations'
  },
  [CONTRACTS.FLASH_LOAN_MODULE]: {
    defaultName: 'Flash Loan Module',
    description: 'Provides flash loan capabilities for HyperWallet users'
  }
} as const;