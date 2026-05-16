import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { ethers } from 'ethers';
import { ABI, CONTRACT_ADDRESS } from '../utils/contractABI';

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account,    setAccount]    = useState(null);
  const [provider,   setProvider]   = useState(null);
  const [signer,     setSigner]     = useState(null);
  const [contract,   setContract]   = useState(null);
  const [isDoctor,   setIsDoctor]   = useState(false);  // registered AND approved
  const [isPending,  setIsPending]  = useState(false);  // registered but NOT yet approved
  const [isAdmin,    setIsAdmin]    = useState(false);
  const [doctorName, setDoctorName] = useState('');
  const [isLoading,  setIsLoading]  = useState(false);
  const [error,      setError]      = useState(null);
  const [txPending,  setTxPending]  = useState(false);
  const [mounted,    setMounted]    = useState(false);  // true once auto-connect attempt finishes

  const connectingRef = useRef(false);

  const hashFile = async (file) => {
    const buffer = await file.arrayBuffer();
    return ethers.keccak256(new Uint8Array(buffer));
  };

  // ── Connect wallet ────────────────────────────────────────────────────────
  const connectWallet = useCallback(async (forceSelect = false) => {
    if (connectingRef.current) return;
    connectingRef.current = true;
    setError(null);
    setIsLoading(true);
    try {
      if (!window.ethereum) throw new Error('MetaMask not detected. Please install it first.');

      if (forceSelect) {
        
        await window.ethereum.request({
          method: 'wallet_requestPermissions',
          params: [{ eth_accounts: {} }],
        });
      } else {
        const existingAccounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (existingAccounts.length === 0) {
          await window.ethereum.request({ method: 'eth_requestAccounts' });
        }
      }

    
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0xaa36a7' }],
        });
      } catch (switchErr) {
        if (switchErr.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId:           '0xaa36a7',
              chainName:         'Sepolia Testnet',
              nativeCurrency:    { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
              rpcUrls:           ['https://rpc.sepolia.org'],
              blockExplorerUrls: ['https://sepolia.etherscan.io'],
            }],
          });
        } else {
          throw switchErr;
        }
      }

      const _provider = new ethers.BrowserProvider(window.ethereum);
      const _signer   = await _provider.getSigner();
      const _account  = await _signer.getAddress();
      const _contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, _signer);

      // Verify bytecode exists
      const code = await _provider.getCode(CONTRACT_ADDRESS);
      if (code === '0x') {
        throw new Error(
          `No contract found at ${CONTRACT_ADDRESS}. Deploy MedicalIntegrity.sol to Sepolia via Remix and update CONTRACT_ADDRESS in contractABI.js.`
        );
      }

      // Check admin
      let _isAdmin = false;
      try {
        const adminAddr = await _contract.admin();
        _isAdmin = adminAddr.toLowerCase() === _account.toLowerCase();
      } catch { /* non-critical */ }

      // Check doctor status from on-chain struct
      let _isDoctor   = false;
      let _isPending  = false;
      let _doctorName = '';
      try {
        const info = await _contract.doctors(_account);
        if (info.isRegistered) {
          _doctorName = info.name;
          if (info.isApproved) {
            _isDoctor = true;
          } else {
            _isPending = true;
          }
        }
      } catch { /* not registered */ }

      setProvider(_provider);
      setSigner(_signer);
      setAccount(_account);
      setContract(_contract);
      setIsAdmin(_isAdmin);
      setIsDoctor(_isDoctor);
      setIsPending(_isPending);
      setDoctorName(_doctorName);

      window.ethereum.on('accountsChanged', () => window.location.reload());
      window.ethereum.on('chainChanged',    () => window.location.reload());

      return { account: _account, isDoctor: _isDoctor, isPending: _isPending, isAdmin: _isAdmin };
    } catch (err) {
      const msg =
        err?.code === -32002 || err?.error?.code === -32002
          ? 'MetaMask popup is already open. Click the MetaMask extension icon to respond.'
          : err.message || 'Connection failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
      connectingRef.current = false;
    }
  }, []);

  // ── Auto-reconnect on page load if MetaMask already has an active session ──
  useEffect(() => {
    if (!window.ethereum || !window.ethereum.selectedAddress) {
      setMounted(true);
      return;
    }
    connectWallet()
      .catch(() => {})
      .finally(() => setMounted(true));
  }, []); // eslint-disable-line

  // ── Register doctor (saves name + hashed ID; admin must approve before NFT mints) ──
  const registerDoctor = useCallback(async (idFile, name) => {
    if (!contract) throw new Error('Wallet not connected');
    setError(null);
    setTxPending(true);
    try {
      const idHash = await hashFile(idFile);
      const tx     = await contract.registerDoctor(idHash, name);
      await tx.wait();
      setIsPending(true);
      setDoctorName(name);
      return tx.hash;
    } catch (err) {
      const msg = err?.reason || err?.message || 'Registration failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setTxPending(false);
    }
  }, [contract]);

  // ── Approve a doctor (admin only — mints their soulbound NFT) ────────────
  const approveDoctor = useCallback(async (doctorAddress) => {
    if (!contract) throw new Error('Wallet not connected');
    if (!isAdmin)  throw new Error('Not authorized');
    setTxPending(true);
    try {
      const tx = await contract.approveDoctor(doctorAddress);
      await tx.wait();
      return tx.hash;
    } catch (err) {
      const msg = err?.reason || err?.message || 'Approval failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setTxPending(false);
    }
  }, [contract, isAdmin]);

  // ── Fetch all pending (registered but not approved) doctors ──────────────
  const getPendingDoctors = useCallback(async () => {
    if (!contract) return [];
    try {
      const addrs = await contract.getPendingDoctors();
      const infos = await Promise.all(addrs.map(async (addr) => {
        const info = await contract.doctors(addr);
        return {
          address:      addr,
          name:         info.name,
          registeredAt: Number(info.registeredAt),
        };
      }));
      return infos;
    } catch {
      return [];
    }
  }, [contract]);

  // ── Issue record (hash PDF → attest on-chain) ─────────────────────────────
  const issueRecord = useCallback(async (docFile, patientName, documentType) => {
    if (!contract) throw new Error('Wallet not connected');
    if (!isDoctor)  throw new Error('Must be an approved doctor');
    setError(null);
    setTxPending(true);
    try {
      const docHash = await hashFile(docFile);
      const tx      = await contract.issueRecord(docHash, patientName, documentType);
      await tx.wait();
      return { txHash: tx.hash, docHash };
    } catch (err) {
      const msg = err?.reason || err?.message || 'Record issuance failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setTxPending(false);
    }
  }, [contract, isDoctor]);

  // ── Verify record (works without wallet via read-only Sepolia RPC) ────────
  const verifyRecord = useCallback(async (documentHash) => {
    let readContract = contract;
    if (!readContract) {
      const readProvider = new ethers.JsonRpcProvider('https://rpc.sepolia.org');
      readContract = new ethers.Contract(CONTRACT_ADDRESS, ABI, readProvider);
    }
    try {
      const result = await readContract.verifyRecord(documentHash);
      return {
        exists:       result.exists,
        patientName:  result.patientName,
        documentType: result.documentType,
        timestamp:    Number(result.timestamp),
        issuedBy:     result.issuedBy,
        status:       Number(result.status),
      };
    } catch (err) {
      const isBadData = err?.code === 'BAD_DATA' || String(err?.message).includes('BAD_DATA');
      const msg = isBadData
        ? 'Contract not found on Sepolia. Check that the contract is deployed and CONTRACT_ADDRESS is correct.'
        : (err?.reason || err?.message || 'Verification failed');
      setError(msg);
      throw new Error(msg);
    }
  }, [contract]);

  // ── Revoke a record ───────────────────────────────────────────────────────
  const revokeRecord = useCallback(async (documentHash) => {
    if (!contract) throw new Error('Wallet not connected');
    setTxPending(true);
    try {
      const tx = await contract.revokeRecord(documentHash);
      await tx.wait();
      return tx.hash;
    } catch (err) {
      const msg = err?.reason || err?.message || 'Revocation failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setTxPending(false);
    }
  }, [contract]);

  // ── Disconnect (clears local state; MetaMask stays connected at OS level) ─
  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContract(null);
    setIsAdmin(false);
    setIsDoctor(false);
    setIsPending(false);
    setDoctorName('');
    setError(null);
  }, []);

  // ── Hash a file without sending a tx (for UI preview) ────────────────────
  const previewHash = useCallback(async (file) => hashFile(file), []);

  return (
    <Web3Context.Provider value={{
      account, provider, signer, contract,
      isDoctor, isPending, isAdmin, doctorName,
      isLoading, error, txPending, mounted,
      connectWallet, disconnectWallet, registerDoctor, approveDoctor, getPendingDoctors,
      issueRecord, verifyRecord, revokeRecord, previewHash,
    }}>
      {children}
    </Web3Context.Provider>
  );
}

export const useWeb3 = () => {
  const ctx = useContext(Web3Context);
  if (!ctx) throw new Error('useWeb3 must be used inside <Web3Provider>');
  return ctx;
};
