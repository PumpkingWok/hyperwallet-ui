import { ethers } from 'ethers';
import { Provider } from '@ethersproject/providers';
import { Signer } from '@ethersproject/abstract-signer';

const CORE_USER_EXISTS_PRECOMPILE_ADDRESS = '0x0000000000000000000000000000000000000810';

// Interface matching the CoreUserExists struct in the contract
interface CoreUserExists {
  exists: boolean;
  marginAccountId: number;
}

export class CoreService {
  private provider: Provider;

  constructor(providerOrSigner: Provider | Signer) {
    if (Signer.isSigner(providerOrSigner)) {
      this.provider = providerOrSigner.provider as Provider;
    } else {
      this.provider = providerOrSigner;
    }
  }

  async coreUserExists(userAddress: string): Promise<CoreUserExists> {
    try {
      console.log('Checking core user exists for:', userAddress);

      // Encode the function call
      const encodedData = ethers.utils.defaultAbiCoder.encode(['address'], [userAddress]);
      console.log('Encoded data:', encodedData);

      // Make the static call
      const result = await this.provider.call({
        to: CORE_USER_EXISTS_PRECOMPILE_ADDRESS,
        data: encodedData
      }).catch(err => {
        console.error('Static call failed:', err);
        throw err;
      });

      console.log('Raw result:', result);

      // If result is empty or '0x', return false
      if (!result || result === '0x') {
        console.log('Empty result, user does not exist');
        return {
          exists: false,
          marginAccountId: 0
        };
      }

      try {
        // Decode the result
        const [exists, marginAccountId] = ethers.utils.defaultAbiCoder.decode(
          ['bool', 'uint256'],
          result
        );
        
        console.log('Decoded result:', { exists, marginAccountId });

        return {
          exists,
          marginAccountId: marginAccountId.toNumber()
        };
      } catch (decodeError) {
        console.error('Failed to decode result:', decodeError);
        console.log('Result that failed to decode:', result);
        
        // If we can't decode properly, check if the result is non-zero
        // This is a fallback in case the precompile returns a different format
        const exists = result !== '0x' && result !== '0x0000000000000000000000000000000000000000000000000000000000000000';
        
        return {
          exists,
          marginAccountId: 0
        };
      }
    } catch (error) {
      console.error('Error in coreUserExists:', error);
      // Don't throw, just return false
      return {
        exists: false,
        marginAccountId: 0
      };
    }
  }
}