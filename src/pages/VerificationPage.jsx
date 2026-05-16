import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';
import { ethers } from 'ethers';

const BLOCKCHAIN_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDGaq6WaN9zlsSPXfmxtnnYnU9wZTbFB5V7_OzZh2qy_80ZjGzn9MKYchaVLGZL47JJR0gaWWjezWN1n7sWNaVnFVjrHChKV5PBaKrdm35qEm5_dV0YPPPIog-TuFFNdlhouc88gb4oxTPApE2lnog14vtLowBSHKA89ngKU8smIoQ8An9iylIrPU1Z4nsHRaI663f3PAh3FpmjwbX4q9j1GSv6FGJLJsQYM6u_ANaPndoX8eUEddXbyLGY4wpThYbKIxH45dUo4T0';

const STATUS_LABELS = ['Live', 'Expired', 'Revoked'];

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <span
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="material-symbols-outlined text-[16px] cursor-pointer hover:text-secondary transition-colors"
      title="Copy"
    >
      {copied ? 'check' : 'content_copy'}
    </span>
  );
}

function VerifiedCard({ result }) {
  const ts = new Date(result.timestamp * 1000);
  const dateStr = ts.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });
  return (
    <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-margin-desktop border border-outline-variant/10 flex flex-col items-center text-center">
      <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mb-base">
        <span className="material-symbols-outlined text-[48px] text-secondary fill-icon">verified_user</span>
      </div>
      <div className="bg-secondary/10 text-secondary px-3 py-1 rounded-full text-[12px] font-bold uppercase tracking-wider mb-gutter">
        Integrity Confirmed
      </div>
      <h2 className="font-headline-md text-headline-md text-primary mb-base">Blockchain Verified</h2>
      <p className="text-on-surface-variant mb-section-gap max-w-xs">
        The record hash matches the on-chain signature perfectly. Document provenance is authenticated.
      </p>

      <div className="w-full space-y-base text-left">
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Patient</label>
          <div className="font-label-md text-primary mt-1">{result.patientName}</div>
        </div>
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Document Type</label>
          <div className="font-label-md text-primary mt-1">{result.documentType}</div>
        </div>
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Issued By</label>
          <div className="flex items-center justify-between font-mono-hash text-mono-hash text-primary mt-1">
            <span>{`${result.issuedBy.slice(0, 6)}…${result.issuedBy.slice(-4)}`}</span>
            <CopyButton text={result.issuedBy} />
          </div>
        </div>
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Timestamp</label>
          <div className="text-label-md text-primary mt-1">{dateStr}</div>
        </div>
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Status</label>
          <div className="font-label-md text-secondary mt-1">{STATUS_LABELS[result.status] ?? 'Unknown'}</div>
        </div>
      </div>

      <button className="mt-section-gap w-full bg-primary text-on-primary font-label-md py-3 rounded-xl hover:bg-primary/90 transition-colors">
        Download Verified Report
      </button>
    </div>
  );
}

function MismatchCard({ searchHash, onRetry }) {
  return (
    <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-margin-desktop border border-error/20 flex flex-col items-center text-center">
      <div className="w-20 h-20 bg-error/10 rounded-full flex items-center justify-center mb-base">
        <span className="material-symbols-outlined text-[48px] text-error">gpp_maybe</span>
      </div>
      <div className="bg-error/10 text-error px-3 py-1 rounded-full text-[12px] font-bold uppercase tracking-wider mb-gutter">
        Verification Failed
      </div>
      <h2 className="font-headline-md text-headline-md text-error mb-base">Hash Mismatch</h2>
      <p className="text-on-surface-variant mb-section-gap max-w-xs">
        The provided document has been altered or corrupted. The local hash does not match the
        blockchain record.
      </p>

      <div className="w-full grid grid-cols-1 gap-base">
        <div className="p-base bg-error-container/30 rounded-lg border border-error/10 text-left">
          <label className="text-[10px] uppercase text-error font-bold">Searched Hash</label>
          <div className="font-mono-hash text-mono-hash text-error mt-1 break-all">
            {searchHash ? `${searchHash.slice(0, 10)}…${searchHash.slice(-6)}` : '—'}
          </div>
        </div>
        <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20 text-left">
          <label className="text-[10px] uppercase text-on-surface-variant font-bold">Result</label>
          <div className="font-mono-hash text-mono-hash text-primary mt-1">Not found on-chain</div>
        </div>
      </div>

      <div className="mt-section-gap w-full p-base bg-surface-container-high rounded-xl flex items-start gap-base text-left">
        <span className="material-symbols-outlined text-primary">info</span>
        <p className="text-[13px] text-on-surface-variant leading-relaxed">
          Security alert triggered. Access to this record has been restricted to prevent data
          non-compliance. Contact IT for resolution.
        </p>
      </div>

      <button
        onClick={onRetry}
        className="mt-base w-full border border-primary text-primary font-label-md py-3 rounded-xl hover:bg-surface-container transition-colors"
      >
        Re-run Verification
      </button>
    </div>
  );
}

export default function VerificationPage() {
  const navigate = useNavigate();
  const { verifyRecord, previewHash, error } = useWeb3();

  const [activePage,    setActivePage]    = useState('Verification');
  const [searchHash,    setSearchHash]    = useState('');
  const [fileForHash,   setFileForHash]   = useState(null);
  const [verifyResult,  setVerifyResult]  = useState(null); // null | 'verified' | 'mismatch'
  const [verifyData,    setVerifyData]    = useState(null);
  const [isVerifying,   setIsVerifying]   = useState(false);
  const [localError,    setLocalError]    = useState('');
  const [computedHash,  setComputedHash]  = useState('');

  const fileRef = React.useRef();

  const handleFileHash = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFileForHash(f);
    try {
      const h = await previewHash(f);
      setComputedHash(h);
      setSearchHash(h);
    } catch {}
  };

  const handleVerify = async () => {
    const hash = searchHash.trim();
    if (!hash) { setLocalError('Enter a document hash or upload a file.'); return; }
    if (!ethers.isHexString(hash, 32)) { setLocalError('Invalid bytes32 hash. Must be 0x followed by 64 hex chars.'); return; }
    setLocalError(''); setIsVerifying(true); setVerifyResult(null);
    try {
      const data = await verifyRecord(hash);
      if (data.exists) {
        setVerifyData(data);
        setVerifyResult('verified');
      } else {
        setVerifyResult('mismatch');
      }
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRetry = () => { setVerifyResult(null); setVerifyData(null); setSearchHash(''); setComputedHash(''); setFileForHash(null); };

  const navItems = [
    { icon: 'folder_shared',       label: 'Records'      },
    { icon: 'verified',            label: 'Verification' },
    { icon: 'groups',              label: 'Patients'     },
    { icon: 'enhanced_encryption', label: 'Security'     },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background text-on-surface font-body-md">

      {/* Top bar */}
      <header className="bg-surface-bright border-b border-outline-variant/30 shadow-sm flex justify-between items-center h-16 px-margin-desktop w-full sticky top-0 z-40">
        <div className="flex items-center gap-base">
          <span className="font-headline-md text-headline-md font-bold text-primary">MedChain Portal</span>
        </div>
        <div className="flex items-center gap-gutter">
          <div className="relative hidden md:block">
            <input
              value={searchHash}
              onChange={e => setSearchHash(e.target.value)}
              placeholder="Search hash…"
              className="bg-surface-container-lowest border border-outline-variant/30 rounded-lg px-base py-1 text-label-md focus:outline-none focus:ring-2 focus:ring-primary/20 w-64"
            />
          </div>
          <button className="material-symbols-outlined p-2 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full">
            notifications
          </button>
          <button className="material-symbols-outlined p-2 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full">
            account_circle
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <aside className="hidden md:flex flex-col py-margin-desktop px-base h-full bg-white/70 glass-sidebar border-r border-outline-variant/30 w-72 shrink-0">
          <div className="flex items-center gap-base mb-section-gap px-2">
            <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container">
              <span className="material-symbols-outlined">health_metrics</span>
            </div>
            <div>
              <p className="font-label-md text-primary leading-none">Dr. Henderson</p>
              <p className="text-[12px] text-on-surface-variant">Chief Medical Officer</p>
            </div>
          </div>

          <nav className="space-y-2 flex-1">
            {navItems.map(({ icon, label }) => {
              const active = activePage === label;
              return (
                <button
                  key={label}
                  onClick={() => {
                    setActivePage(label);
                    if (label === 'Records') navigate('/dashboard');
                  }}
                  className={`w-full flex items-center gap-base p-2 rounded-lg text-left transition-all
                    ${active
                      ? 'text-secondary font-bold bg-secondary-container/20 translate-x-1'
                      : 'text-on-surface-variant font-body-md hover:bg-surface-container'
                    }`}
                >
                  <span className={`material-symbols-outlined ${active ? 'fill-icon' : ''}`}>{icon}</span>
                  {label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => navigate('/dashboard')}
            className="mt-auto w-full bg-primary text-on-primary font-label-md py-3 rounded-xl shadow-sm hover:scale-[0.98] transition-transform active:scale-95"
          >
            New Record
          </button>
        </aside>

        {/* Main */}
        <main className="flex-1 overflow-y-auto p-margin-mobile md:p-margin-desktop">
          <div className="max-w-container-max mx-auto space-y-section-gap">

            {/* Section header */}
            <div className="space-y-base">
              <h1 className="font-headline-lg text-headline-lg text-primary">Cryptographic Verification</h1>
              <p className="text-on-surface-variant max-w-2xl">
                Audit the integrity of medical records against the immutable ledger.
                {verifyResult && <span> Below are the results for hash {`${searchHash.slice(0,6)}…${searchHash.slice(-4)}`}.</span>}
              </p>
            </div>

            {/* Search panel */}
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-outline-variant/10">
              <h3 className="font-headline-md text-headline-md text-primary mb-4">Verify a Document</h3>
              <div className="flex flex-col md:flex-row gap-4">
                <input
                  value={searchHash}
                  onChange={e => setSearchHash(e.target.value)}
                  placeholder="Paste bytes32 hash (0x…)"
                  className="flex-1 border border-outline-variant rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono-hash"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="px-4 py-2 border border-outline-variant text-on-surface-variant rounded-lg text-sm hover:bg-surface-container transition-all flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">upload_file</span>
                  Hash a File
                </button>
                <button
                  onClick={handleVerify}
                  disabled={isVerifying}
                  className="px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all flex items-center gap-2"
                >
                  {isVerifying
                    ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span> Verifying…</>
                    : <><span className="material-symbols-outlined text-sm">search</span> Verify</>
                  }
                </button>
              </div>
              <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFileHash} />
              {computedHash && (
                <p className="mt-3 text-xs text-secondary font-label-md">
                  Computed hash: <span className="font-mono-hash">{`${computedHash.slice(0,10)}…${computedHash.slice(-6)}`}</span>
                </p>
              )}
              {(localError || error) && (
                <p className="mt-3 text-error text-sm font-label-md">{localError || error}</p>
              )}
            </div>

            {/* Results */}
            {verifyResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
                {verifyResult === 'verified'
                  ? <VerifiedCard result={verifyData} />
                  : <MismatchCard searchHash={searchHash} onRetry={handleRetry} />
                }
              </div>
            )}

            {/* Demo states when no search yet */}
            {!verifyResult && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
                {/* Demo Verified card */}
                <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-margin-desktop border border-outline-variant/10 flex flex-col items-center text-center opacity-80">
                  <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mb-base">
                    <span className="material-symbols-outlined text-[48px] text-secondary fill-icon">verified_user</span>
                  </div>
                  <div className="bg-secondary/10 text-secondary px-3 py-1 rounded-full text-[12px] font-bold uppercase tracking-wider mb-gutter">
                    Integrity Confirmed
                  </div>
                  <h2 className="font-headline-md text-headline-md text-primary mb-base">Blockchain Verified</h2>
                  <p className="text-on-surface-variant mb-section-gap max-w-xs">
                    The record hash matches the on-chain signature perfectly. Document provenance is
                    authenticated.
                  </p>
                  <div className="w-full space-y-base text-left">
                    <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
                      <label className="text-[10px] uppercase text-on-surface-variant font-bold">Transaction Hash</label>
                      <div className="flex items-center justify-between font-mono-hash text-mono-hash text-primary mt-1">
                        <span>0x1a2b…c3d4</span>
                        <span className="material-symbols-outlined text-[16px] cursor-pointer hover:text-secondary">content_copy</span>
                      </div>
                    </div>
                    <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20">
                      <label className="text-[10px] uppercase text-on-surface-variant font-bold">Timestamp</label>
                      <div className="text-label-md text-primary mt-1">Oct 24, 2024 • 14:22:10 UTC</div>
                    </div>
                  </div>
                  <button className="mt-section-gap w-full bg-primary text-on-primary font-label-md py-3 rounded-xl hover:bg-primary/90 transition-colors">
                    Download Verified Report
                  </button>
                </div>

                {/* Demo Mismatch card */}
                <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-margin-desktop border border-error/20 flex flex-col items-center text-center opacity-80">
                  <div className="w-20 h-20 bg-error/10 rounded-full flex items-center justify-center mb-base">
                    <span className="material-symbols-outlined text-[48px] text-error">gpp_maybe</span>
                  </div>
                  <div className="bg-error/10 text-error px-3 py-1 rounded-full text-[12px] font-bold uppercase tracking-wider mb-gutter">
                    Verification Failed
                  </div>
                  <h2 className="font-headline-md text-headline-md text-error mb-base">Hash Mismatch</h2>
                  <p className="text-on-surface-variant mb-section-gap max-w-xs">
                    The provided document has been altered or corrupted. The local hash does not match
                    the blockchain record.
                  </p>
                  <div className="w-full grid grid-cols-1 gap-base">
                    <div className="p-base bg-error-container/30 rounded-lg border border-error/10 text-left">
                      <label className="text-[10px] uppercase text-error font-bold">Expected Hash (On-Chain)</label>
                      <div className="font-mono-hash text-mono-hash text-error mt-1">0x9f8e…4a2b</div>
                    </div>
                    <div className="p-base bg-surface-container-low rounded-lg border border-outline-variant/20 text-left">
                      <label className="text-[10px] uppercase text-on-surface-variant font-bold">Current Hash (Local)</label>
                      <div className="font-mono-hash text-mono-hash text-primary mt-1">0x3d2a…1e5c</div>
                    </div>
                  </div>
                  <div className="mt-section-gap w-full p-base bg-surface-container-high rounded-xl flex items-start gap-base text-left">
                    <span className="material-symbols-outlined text-primary">info</span>
                    <p className="text-[13px] text-on-surface-variant leading-relaxed">
                      Security alert triggered. Access to this record has been restricted. Contact IT
                      for resolution.
                    </p>
                  </div>
                  <button className="mt-base w-full border border-primary text-primary font-label-md py-3 rounded-xl hover:bg-surface-container transition-colors">
                    Re-run Verification
                  </button>
                </div>
              </div>
            )}

            {/* Bento visual section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
              <div className="col-span-1 md:col-span-2 neumorphic-card bg-white rounded-xl overflow-hidden relative min-h-[300px]">
                <img
                  src={BLOCKCHAIN_IMG}
                  alt="Blockchain Visualization"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex flex-col justify-end p-gutter">
                  <h3 className="font-headline-md text-headline-md text-white">Immutable Audit Trail</h3>
                  <p className="text-white/80 text-body-md">
                    Every interaction is timestamped and cryptographically linked.
                  </p>
                </div>
              </div>
              <div className="bg-primary-container rounded-xl p-gutter flex flex-col justify-center text-on-primary-container">
                <span className="material-symbols-outlined text-[40px] mb-base">shield_lock</span>
                <h3 className="font-headline-md text-headline-md mb-base">Institutional Security</h3>
                <p className="text-on-primary-fixed-variant">
                  Enterprise-grade encryption meets decentralized ledger technology to ensure
                  HIPAA-compliant transparency.
                </p>
              </div>
            </div>

          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant/20 flex flex-row justify-between items-center py-base px-margin-desktop w-full shrink-0">
        <div className="flex items-center gap-base">
          <span className="text-label-md font-bold text-primary">MedChain</span>
          <span className="text-on-surface-variant font-body-md text-[12px]">
            © 2024 MedChain Institutional. Blockchain Verified Security.
          </span>
        </div>
        <div className="hidden md:flex gap-gutter">
          <a href="#terms"   className="text-on-surface-variant text-[12px] font-medium hover:text-primary transition-colors">Terms of Service</a>
          <a href="#privacy" className="text-on-surface-variant text-[12px] font-medium hover:text-primary transition-colors">Privacy Policy</a>
          <a href="#hipaa"   className="text-on-surface-variant text-[12px] font-medium hover:text-primary transition-colors">HIPAA Compliance</a>
        </div>
      </footer>
    </div>
  );
}
