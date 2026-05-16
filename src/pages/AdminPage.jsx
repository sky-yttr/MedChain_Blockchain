import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

export default function AdminPage() {
  const navigate = useNavigate();
  const { account, isAdmin, getPendingDoctors, approveDoctor, txPending, disconnectWallet } = useWeb3();

  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [approvingAddr,  setApprovingAddr]  = useState(null);
  const [txMsg,          setTxMsg]          = useState('');
  const [localError,     setLocalError]     = useState('');

  const loadPending = useCallback(async () => {
    setLoading(true);
    const docs = await getPendingDoctors();
    setPendingDoctors(docs);
    setLoading(false);
  }, [getPendingDoctors]);

  useEffect(() => {
    if (isAdmin) loadPending();
  }, [isAdmin, loadPending]);

  const handleApprove = async (addr) => {
    setApprovingAddr(addr);
    setLocalError('');
    setTxMsg('');
    try {
      await approveDoctor(addr);
      setTxMsg('Doctor approved and NFT minted successfully.');
      await loadPending();
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setApprovingAddr(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <p className="text-error font-label-md">Access denied — admin only.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-on-surface">

      {/* Header */}
      <header className="bg-surface-bright border-b border-outline-variant/30 shadow-sm flex justify-between items-center h-16 px-margin-desktop sticky top-0 z-40">
        <div className="flex items-center gap-base">
          <span className="font-headline-md text-headline-md font-bold text-primary">MedChain Portal</span>
          <span className="px-2 py-0.5 bg-error/10 text-error text-xs font-bold rounded-full border border-error/20">Admin</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono-hash text-xs text-on-surface-variant hidden md:block">
            {account ? `${account.slice(0, 6)}…${account.slice(-4)}` : '—'}
          </span>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-primary font-label-md hover:underline"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Dashboard
          </button>
          <button
            onClick={() => { disconnectWallet(); navigate('/login'); }}
            className="flex items-center gap-2 text-error font-label-md hover:underline"
          >
            <span className="material-symbols-outlined text-sm">logout</span>
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-margin-desktop space-y-section-gap">

        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Admin Panel</h1>
          <p className="text-on-surface-variant">Review and approve pending doctor registrations.</p>
        </div>

        {txMsg && (
          <div className="bg-secondary-container/20 border border-secondary/20 rounded-xl p-4 flex items-center gap-3 text-secondary font-label-md">
            <span className="material-symbols-outlined fill-icon">check_circle</span>
            {txMsg}
          </div>
        )}
        {localError && (
          <div className="bg-error-container/20 border border-error/20 rounded-xl p-4 flex items-center gap-3 text-error font-label-md">
            <span className="material-symbols-outlined">error</span>
            {localError}
          </div>
        )}

        <div className="neumorphic-card bg-surface-container-lowest rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="p-gutter border-b border-outline-variant/20 flex items-center justify-between">
            <h2 className="font-headline-md text-headline-md text-primary flex items-center gap-2">
              Pending Approvals
              {!loading && (
                <span className="text-sm font-body-md text-on-surface-variant">
                  ({pendingDoctors.length})
                </span>
              )}
            </h2>
            <button
              onClick={loadPending}
              disabled={loading}
              className="material-symbols-outlined text-primary hover:scale-110 transition-transform disabled:opacity-40"
            >
              refresh
            </button>
          </div>

          {loading ? (
            <div className="p-gutter text-center text-on-surface-variant flex items-center justify-center gap-2">
              <span className="material-symbols-outlined animate-spin text-primary">autorenew</span>
              Loading…
            </div>
          ) : pendingDoctors.length === 0 ? (
            <div className="p-margin-desktop text-center text-on-surface-variant">
              <span className="material-symbols-outlined text-4xl block mb-2 text-secondary">check_circle</span>
              No pending approvals. All doctors are up to date.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container/50 text-on-surface-variant font-label-md text-xs uppercase tracking-wider">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Wallet</th>
                  <th className="px-6 py-4">Registered</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {pendingDoctors.map((doc) => (
                  <tr key={doc.address} className="hover:bg-surface-container-low transition-colors">
                    <td className="px-6 py-4 font-medium text-on-surface">{doc.name}</td>
                    <td className="px-6 py-4 font-mono-hash text-xs text-on-surface-variant">
                      {doc.address.slice(0, 6)}…{doc.address.slice(-4)}
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">
                      {new Date(doc.registeredAt * 1000).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleApprove(doc.address)}
                        disabled={approvingAddr === doc.address || txPending}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-secondary text-on-secondary rounded-lg font-label-md text-sm hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all"
                      >
                        {approvingAddr === doc.address
                          ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span> Approving…</>
                          : <><span className="material-symbols-outlined text-sm">verified_user</span> Approve</>
                        }
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className="text-xs text-on-surface-variant text-center">
          Approving a doctor mints their soulbound NFT and grants access to issue medical records.
        </p>
      </main>
    </div>
  );
}
