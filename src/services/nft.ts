import { ethers } from 'ethers';
import type { providers, BigNumber } from 'ethers';
import type { WalletMetadata } from '../types/wallet';

const HYPERWALLET_NFT_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function walletToTokenId(address wallet) view returns (uint256)',
  'function tokenIdToWallet(uint256 tokenId) view returns (address)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)'
];

export class NFTService {
  private contract: ethers.Contract;

  constructor(contractAddress: string, signerOrProvider: providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(contractAddress, HYPERWALLET_NFT_ABI, signerOrProvider);
  }

  async getTokenIdForWallet(walletAddress: string): Promise<string> {
    try {
      const tokenId: BigNumber = await this.contract.walletToTokenId(walletAddress);
      return tokenId.toString();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Error getting token ID for wallet: ${errorMessage}`);
    }
  }

  async getWalletForTokenId(tokenId: string): Promise<string> {
    try {
      return await this.contract.tokenIdToWallet(tokenId);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Error getting wallet for token ID: ${errorMessage}`);
    }
  }

  async getOwnedWallets(address: string): Promise<string[]> {
    try {
      const balance: BigNumber = await this.contract.balanceOf(address);
      const walletIds: string[] = [];
      
      for (let i = 0; i < balance.toNumber(); i++) {
        const tokenId: BigNumber = await this.contract.tokenOfOwnerByIndex(address, i);
        const walletAddress = await this.getWalletForTokenId(tokenId.toString());
        walletIds.push(walletAddress);
      }
      
      return walletIds;
    } catch (error) {
      console.error('Error fetching owned wallets:', error);
      return [];
    }
  }

  async getWalletMetadata(tokenId: string): Promise<WalletMetadata | undefined> {
    try {
      const uri: string = await this.contract.tokenURI(tokenId);
      // Handle both HTTP and IPFS URIs
      const url = uri.startsWith('ipfs://') 
        ? `https://ipfs.io/ipfs/${uri.slice(7)}`
        : uri;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const metadata: WalletMetadata = await response.json();
      return metadata;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Error fetching wallet metadata: ${errorMessage}`);
      return undefined;
    }
  }
}