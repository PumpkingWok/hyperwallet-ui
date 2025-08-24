import { ethers, Contract } from 'ethers';
import { Provider } from '@ethersproject/providers';
import { Signer } from '@ethersproject/abstract-signer';
import { WalletInfo } from '../types/wallet';

const WALLET_ABI = [
  'function modules(address) external view returns (bool)',
  'function toggleModule(address module, bool enabled) external'
];

const FACTORY_ABI = [
  'function createWallet(address user) external returns (address)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)',
  'function wallets(uint256) external view returns (address)',
  'function walletId() external view returns (uint256)'
];

const MODULE_ABI = [
  'function name() external view returns (string)',
  'function version() external view returns (string)'
];

export interface ModuleInfo {
  address: string;
  name: string;
  version: string;
  isEnabled: boolean;
}

export class FactoryService {
  private contract: Contract;
  private provider: Provider;
  private signer?: Signer;

  constructor(factoryAddress: string, providerOrSigner: Provider | Signer) {
    if (Signer.isSigner(providerOrSigner)) {
      this.signer = providerOrSigner;
      this.provider = providerOrSigner.provider as Provider;
      this.contract = new ethers.Contract(factoryAddress, FACTORY_ABI, providerOrSigner);
      console.log('Contract initialized with signer');
    } else {
      this.provider = providerOrSigner;
      this.contract = new ethers.Contract(factoryAddress, FACTORY_ABI, providerOrSigner);
      console.log('Contract initialized with provider');
    }
  }

  async createWallet(userAddress: string): Promise<{ tx: ethers.ContractTransaction; address: string }> {
    if (!this.signer) {
      throw new Error('Signer required for creating wallet');
    }
    const tx = await this.contract.createWallet(userAddress);
    const receipt = await tx.wait();
    
    // Get the created wallet address from the transaction receipt
    const walletAddress = receipt.events?.[0]?.args?.wallet;
    if (!walletAddress) {
      throw new Error('Failed to get created wallet address from event');
    }

    return { tx, address: walletAddress };
  }

  async getWalletsByOwner(ownerAddress: string): Promise<WalletInfo[]> {
    try {
      // First get the current walletId to know how many wallets exist
      const currentWalletId = await this.contract.walletId();
      console.log('Current wallet ID:', currentWalletId.toString());

      const wallets: WalletInfo[] = [];
      
      // Check each wallet up to currentWalletId
      for (let i = 0; i < currentWalletId.toNumber(); i++) {
        try {
          console.log('Checking wallet', i);
          const [owner, walletAddress] = await Promise.all([
            this.contract.ownerOf(i),
            this.contract.wallets(i)
          ]);

          // If this wallet belongs to the owner, add it to the list
          if (owner.toLowerCase() === ownerAddress.toLowerCase()) {
            console.log('Found wallet owned by user:', {
              tokenId: i,
              address: walletAddress,
              owner
            });
            wallets.push({
              tokenId: i.toString(),
              address: walletAddress,
              owner
            });
          }
        } catch (err) {
          // If the wallet doesn't exist, just continue to the next one
          console.log(`Wallet ${i} does not exist or error:`, err);
          continue;
        }
      }

      console.log('Found wallets:', wallets);
      return wallets;
    } catch (error) {
      console.error('Error getting wallets:', error);
      throw error;
    }
  }

  async getModuleInfo(moduleAddress: string, walletAddress: string): Promise<ModuleInfo> {
    try {
      const moduleContract = new ethers.Contract(moduleAddress, MODULE_ABI, this.provider);
      const walletContract = new ethers.Contract(walletAddress, WALLET_ABI, this.provider);

      const [name, version, isEnabled] = await Promise.all([
        moduleContract.name().catch(() => ''),
        moduleContract.version().catch(() => ''),
        walletContract.modules(moduleAddress)
      ]);

      console.log('Module info:', {
        address: moduleAddress,
        name,
        version,
        isEnabled,
        walletAddress
      });

      return {
        address: moduleAddress,
        name: name || 'Unknown Module',
        version: version || '0.0.0',
        isEnabled
      };
    } catch (error) {
      console.error('Error getting module info:', error);
      return {
        address: moduleAddress,
        name: 'Unknown Module',
        version: '0.0.0',
        isEnabled: false
      };
    }
  }

  async isModuleEnabled(walletAddress: string, moduleAddress: string): Promise<boolean> {
    try {
      const walletContract = new ethers.Contract(walletAddress, WALLET_ABI, this.provider);
      const isEnabled = await walletContract.modules(moduleAddress);
      console.log('Module status:', { walletAddress, moduleAddress, isEnabled });
      return isEnabled;
    } catch (error) {
      console.error('Error checking module status:', error);
      return false;
    }
  }

  async toggleModule(walletAddress: string, moduleAddress: string): Promise<void> {
    if (!this.signer) {
      throw new Error('Signer required for toggling modules');
    }

    try {
      console.log('Toggling module:', { walletAddress, moduleAddress });
      const isEnabled = await this.isModuleEnabled(walletAddress, moduleAddress);
      const walletContract = new ethers.Contract(walletAddress, WALLET_ABI, this.signer);
      
      console.log('Sending toggle transaction:', {
        module: moduleAddress,
        enabled: !isEnabled
      });
      
      const tx = await walletContract.toggleModule(moduleAddress, !isEnabled);
      console.log('Transaction sent:', tx.hash);
      
      await tx.wait();
      console.log('Module toggled successfully');
    } catch (error) {
      console.error('Error toggling module:', error);
      throw error;
    }
  }

  async getCurrentWalletId(): Promise<number> {
    try {
      const walletId = await this.contract.walletId();
      return walletId.toNumber();
    } catch (error) {
      console.error('Error getting current wallet ID:', error);
      throw error;
    }
  }

  async getOwnerOf(tokenId: number | string): Promise<string> {
    const id = typeof tokenId === 'string' ? parseInt(tokenId) : tokenId;
    return await this.contract.ownerOf(id);
  }

  async getWalletAddress(tokenId: number | string): Promise<string> {
    const id = typeof tokenId === 'string' ? parseInt(tokenId) : tokenId;
    return await this.contract.wallets(id);
  }

  // Alias for getWalletAddress to match the error message
  async getWalletAddressByTokenId(tokenId: number | string): Promise<string> {
    return this.getWalletAddress(tokenId);
  }
}