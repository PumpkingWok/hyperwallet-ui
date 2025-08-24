import { ethers } from 'ethers';
import type { providers, ContractTransaction } from 'ethers';

const MODULE_ABI = [
  'function modules(address) public view returns (bool)',  // Added modules mapping check
  'function enableModule(address module) external',
  'function disableModule(address module) external',
];

export class ModuleService {
  private contract: ethers.Contract;

  constructor(walletAddress: string, signerOrProvider: providers.Provider | ethers.Signer) {
    this.contract = new ethers.Contract(walletAddress, MODULE_ABI, signerOrProvider);
  }

  async isModuleEnabled(moduleAddress: string): Promise<boolean> {
    try {
      console.log(`Checking if module ${moduleAddress} is enabled for wallet ${this.contract.address}`);
      const isEnabled = await this.contract.modules(moduleAddress);
      console.log(`Module ${moduleAddress} enabled status:`, isEnabled);
      return isEnabled;
    } catch (error) {
      console.error('Error checking module status:', error);
      throw error;
    }
  }

  async toggleModule(moduleAddress: string, enable: boolean): Promise<ContractTransaction> {
    try {
      console.log(`${enable ? 'Enabling' : 'Disabling'} module ${moduleAddress} for wallet ${this.contract.address}`);
      const tx = enable
        ? await this.contract.enableModule(moduleAddress)
        : await this.contract.disableModule(moduleAddress);
      
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      console.log('Transaction confirmed');
      return tx;
    } catch (error) {
      console.error('Error toggling module:', error);
      throw error;
    }
  }
}