import { ethers } from 'ethers';

export const FACTORY_ABI = [
  'function walletId() external view returns (uint256)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function wallets(uint256 tokenId) external view returns (address)',
  'function createWallet(address user) external returns (address)',
  'function toggleModule(address wallet, address module) external',
  'event WalletCreated(address indexed user, address indexed wallet, uint256 indexed tokenId)',
];

export const WALLET_ABI = [
  'function modules(address) external view returns (bool)',
  'function toggleModule(address module, bool enabled) external',
];

export const MODULE_ABI = [
  'function name() external view returns (string)',
  'function version() external view returns (string)',
];

export const ENABLER_MODULE_ABI = [
  'function enableWalletOnCore(address hyperWallet) external payable',
];

export const CORE_WRITER_MODULE_ABI = [
  'function doAction(address hyperWallet, bytes calldata data) external',
  'function doActions(address hyperWallet, bytes[] calldata data) external',
];

export const FLASH_LOAN_MODULE_ABI = [
  'function doFlashLoan(address hyperWallet, address recipient, address token, uint64 amount) external',
  'function doFlashLoan(address hyperWallet, address token, uint64 amount) external',
];

export const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)',
];