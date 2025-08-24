import React, { useState } from 'react';
import { useWeb3React } from '@web3-react/core';
import { Web3Provider } from '@ethersproject/providers';
import { ethers } from 'ethers';
import { CONTRACTS } from '../config/contracts';
import {
  ENABLER_MODULE_ABI,
  CORE_WRITER_MODULE_ABI,
  FLASH_LOAN_MODULE_ABI,
  ERC20_ABI
} from '../config/abis';

interface ModuleInteractionProps {
  moduleAddress: string;
  walletAddress: string;
}

const ModuleInteraction: React.FC<ModuleInteractionProps> = ({ moduleAddress, walletAddress }) => {
  const { library, account } = useWeb3React<Web3Provider>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Core Writer Module states
  const [actionData, setActionData] = useState('');
  const [multipleActions, setMultipleActions] = useState<string[]>(['']);

  // Flash Loan Module states
  const [flashLoanToken, setFlashLoanToken] = useState('');
  const [flashLoanAmount, setFlashLoanAmount] = useState('');
  const [flashLoanRecipient, setFlashLoanRecipient] = useState('');
  const [useCustomRecipient, setUseCustomRecipient] = useState(false);

  const handleEnableWalletOnCore = async () => {
    if (!library) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const signer = library.getSigner();
      
      // First approve USDC
      const usdcContract = new ethers.Contract(CONTRACTS.USDC, ERC20_ABI, signer);
      const decimals = await usdcContract.decimals();
      const approvalAmount = ethers.utils.parseUnits('1', decimals);
      
      console.log('Approving USDC...');
      const approveTx = await usdcContract.approve(moduleAddress, approvalAmount);
      await approveTx.wait();
      console.log('USDC approved');

      // Then call enableWalletOnCore with HYPE value
      const enabler = new ethers.Contract(moduleAddress, ENABLER_MODULE_ABI, signer);
      const hypeAmount = ethers.utils.parseEther('0.0004');
      
      console.log('Enabling wallet on core...');
      const tx = await enabler.enableWalletOnCore(walletAddress, { value: hypeAmount });
      await tx.wait();
      
      setSuccess('Wallet enabled on core successfully!');
    } catch (err: any) {
      console.error('Error enabling wallet on core:', err);
      setError(err.message || 'Failed to enable wallet on core');
    } finally {
      setLoading(false);
    }
  };

  const handleDoAction = async () => {
    if (!library || !actionData) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const signer = library.getSigner();
      const coreWriter = new ethers.Contract(
        moduleAddress,
        CORE_WRITER_MODULE_ABI,
        signer
      );

      const tx = await coreWriter.doAction(walletAddress, actionData);
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      setSuccess('Action executed successfully!');
    } catch (err: any) {
      console.error('Error executing action:', err);
      setError(err.message || 'Failed to execute action');
    } finally {
      setLoading(false);
    }
  };

  const handleDoActions = async () => {
    if (!library || multipleActions.some(data => !data)) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const signer = library.getSigner();
      const coreWriter = new ethers.Contract(
        moduleAddress,
        CORE_WRITER_MODULE_ABI,
        signer
      );

      const tx = await coreWriter.doActions(walletAddress, multipleActions);
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      setSuccess('Multiple actions executed successfully!');
    } catch (err: any) {
      console.error('Error executing multiple actions:', err);
      setError(err.message || 'Failed to execute multiple actions');
    } finally {
      setLoading(false);
    }
  };



  const handleDoFlashLoan = async () => {
    if (!library || !flashLoanToken || !flashLoanAmount) return;
    if (useCustomRecipient && !flashLoanRecipient) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const signer = library.getSigner();
      const flashLoan = new ethers.Contract(
        moduleAddress,
        FLASH_LOAN_MODULE_ABI,
        signer
      );

      const amount = BigInt(flashLoanAmount); // uint64
      let tx;
      
      if (useCustomRecipient) {
        tx = await flashLoan.doFlashLoan(walletAddress, flashLoanRecipient, flashLoanToken, amount);
      } else {
        tx = await flashLoan.doFlashLoan(walletAddress, flashLoanToken, amount);
      }
      
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      setSuccess('Flash loan executed successfully!');
    } catch (err: any) {
      console.error('Error executing flash loan:', err);
      setError(err.message || 'Failed to execute flash loan');
    } finally {
      setLoading(false);
    }
  };

  const addActionInput = () => {
    setMultipleActions([...multipleActions, '']);
  };

  const updateAction = (index: number, value: string) => {
    const newActions = [...multipleActions];
    newActions[index] = value;
    setMultipleActions(newActions);
  };

  const removeAction = (index: number) => {
    if (multipleActions.length > 1) {
      const newActions = multipleActions.filter((_, i) => i !== index);
      setMultipleActions(newActions);
    }
  };

  if (!library || !account) {
    return (
      <div className="text-gray-400">
        Please connect your wallet to interact with modules.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="status-message error">
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="status-message success">
          <p>{success}</p>
        </div>
      )}

      {moduleAddress === CONTRACTS.ENABLER_MODULE && (
        <div className="space-y-4">
          <p className="text-gray-400">
            Enable your wallet on Hyperliquid Core. This requires:
          </p>
          <ul className="list-disc list-inside text-gray-500 space-y-1">
            <li>0.0004 HYPE (native token)</li>
            <li>1 USDC approval</li>
          </ul>
          <button
            onClick={handleEnableWalletOnCore}
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                <span>Enabling...</span>
              </div>
            ) : (
              'Enable Wallet on Core'
            )}
          </button>
        </div>
      )}

      {moduleAddress === CONTRACTS.CORE_WRITER_MODULE && (
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[#3772ff]">Single Action</h3>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-400">
                Action Data (hex)
              </label>
              <input
                type="text"
                value={actionData}
                onChange={(e) => setActionData(e.target.value)}
                placeholder="0x..."
                className="input-primary"
              />
            </div>
            <button
              onClick={handleDoAction}
              disabled={loading || !actionData}
              className="btn-primary w-full"
            >
              {loading ? 'Executing...' : 'Execute Action'}
            </button>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-[#3772ff]">Multiple Actions</h3>
            {multipleActions.map((action, index) => (
              <div key={index} className="flex space-x-2">
                <input
                  type="text"
                  value={action}
                  onChange={(e) => updateAction(index, e.target.value)}
                  placeholder="0x..."
                  className="input-primary"
                />
                {multipleActions.length > 1 && (
                  <button
                    onClick={() => removeAction(index)}
                    className="px-3 py-2 bg-red-900/20 text-red-500 rounded-lg hover:bg-red-900/40 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <div className="flex space-x-2">
              <button
                onClick={addActionInput}
                className="btn-secondary"
              >
                Add Action
              </button>
              <button
                onClick={handleDoActions}
                disabled={loading || multipleActions.some(a => !a)}
                className="btn-primary flex-1"
              >
                {loading ? 'Executing...' : 'Execute All Actions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {moduleAddress === CONTRACTS.FLASH_LOAN_MODULE && (
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-400">
                Token Address
              </label>
              <input
                type="text"
                value={flashLoanToken}
                onChange={(e) => setFlashLoanToken(e.target.value)}
                placeholder="0x..."
                className="input-primary"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-400">
                Amount (uint64)
              </label>
              <input
                type="text"
                value={flashLoanAmount}
                onChange={(e) => setFlashLoanAmount(e.target.value)}
                placeholder="0"
                className="input-primary"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="useCustomRecipient"
                checked={useCustomRecipient}
                onChange={(e) => setUseCustomRecipient(e.target.checked)}
                className="rounded border-gray-700 bg-[#1a1a1a] text-[#3772ff] focus:ring-[#3772ff]"
              />
              <label htmlFor="useCustomRecipient" className="text-sm font-medium text-gray-400">
                Use Custom Recipient
              </label>
            </div>

            {useCustomRecipient && (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-400">
                  Recipient Address
                </label>
                <input
                  type="text"
                  value={flashLoanRecipient}
                  onChange={(e) => setFlashLoanRecipient(e.target.value)}
                  placeholder="0x..."
                  className="input-primary"
                />
              </div>
            )}

            <button
              onClick={handleDoFlashLoan}
              disabled={loading || !flashLoanToken || !flashLoanAmount || (useCustomRecipient && !flashLoanRecipient)}
              className="btn-primary w-full"
            >
              {loading ? 'Executing...' : 'Execute Flash Loan'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleInteraction;