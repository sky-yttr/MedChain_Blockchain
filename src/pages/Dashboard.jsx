import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const DOCTOR_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDF56XQ9EVf7ShN73yk3G_jKh5YI8dDmBkZaSBK7mNHlWnQ-mxs5SYmm_X15pFDcQKecdKTROduF8xGz9yIW5i_Rp2EkmWNSm5rsBg2XWy5I0engfyZpFvlNuwer7NOhtlj0xVQr-zxL0-RZcjvZqGPRvlMmpUBuucUP_kTvUBFt-uICavNuahsVuV6eqpvROO9Wf1laTwLUgoU9lmTKbgiVtxMSZrTkwutxFjFi-M30EB8UX0qGdKCvEHg-_mX_HQA2jJPZdinzB8';

const STATUS_CONFIG = {
  0: { label: 'Live',    classes: 'bg-secondary-container/10 text-secondary border-secondary/20', dot: true  },
  1: { label: 'Expired', classes: 'bg-tertiary-fixed/10 text-on-tertiary-fixed-variant border-tertiary-fixed-dim/20', dot: false },
  2: { label: 'Revoked', classes: 'bg-error-container/10 text-error border-error-container/20',   dot: false },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG[0];
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 ${cfg.classes}`}>
      {cfg.dot && <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />}
      {cfg.label}
    </span>
  );
}

function HashChip({ hash, onCopy }) {
  const short = hash ? `${hash.slice(0, 6)}…${hash.slice(-4)}` : '—';
  return (
    <div className="flex items-center gap-2 bg-surface-container px-2 py-1 rounded w-fit">
      <span className="font-mono-hash text-xs text-on-surface-variant">{short}</span>
      <button
        onClick={() => { navigator.clipboard.writeText(hash); onCopy && onCopy(); }}
        className="material-symbols-outlined text-sm text-primary hover:scale-110 transition-transform"
      >
        content_copy
      </button>
    </div>
  );
}

function RecordRow({ initials, name, docType, date, status, hash }) {
  const [copied, setCopied] = useState(false);
  return (
    <tr className="hover:bg-surface-container-low transition-colors">
      <td className="px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center font-bold text-xs text-primary">
            {initials}
          </div>
          <span className="font-medium">{name}</span>
        </div>
      </td>
      <td className="px-6 py-5 text-on-surface-variant">{docType}</td>
      <td className="px-6 py-5 text-on-surface-variant">{date}</td>
      <td className="px-6 py-5"><StatusBadge status={status} /></td>
      <td className="px-6 py-5">
        <HashChip hash={hash} onCopy={() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }} />
        {copied && <span className="ml-2 text-xs text-secondary">Copied!</span>}
      </td>
      <td className="px-6 py-5 text-right">
        <button className="material-symbols-outlined text-on-surface-variant">more_vert</button>
      </td>
    </tr>
  );
}


export default function Dashboard() {
  const navigate = useNavigate();
  const { account, contract, isDoctor, isAdmin, doctorName, issueRecord, registerDoctor, txPending, error } = useWeb3();

  const [activePage,    setActivePage]    = useState('Records');
  const [isDragging,    setIsDragging]    = useState(false);
  const [docFile,       setDocFile]       = useState(null);
  const [patientName,   setPatientName]   = useState('');
  const [docType,       setDocType]       = useState('');
  const [chainRecords,  setChainRecords]  = useState([]);
  const [loadingRecords,setLoadingRecords]= useState(false);
  const [txMsg,         setTxMsg]         = useState('');
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [idFile,        setIdFile]        = useState(null);
  const [registering,   setRegistering]   = useState(false);
  const [localError,    setLocalError]    = useState('');

  const fileRef   = useRef();
  const idFileRef = useRef();

  const initials = account ? account.slice(2, 4).toUpperCase() : 'DR';

  // Fetch this doctor's records from chain
  const fetchChainRecords = useCallback(async () => {
    if (!contract || !account) return;
    setLoadingRecords(true);
    try {
      const hashes = await contract.getDoctorRecords(account);
      const rows = await Promise.all(hashes.map(async (hash) => {
        const r = await contract.verifyRecord(hash);
        const date = new Date(Number(r.timestamp) * 1000).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric',
        });
        const ini = (r.patientName || '??').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        return { initials: ini, name: r.patientName, docType: r.documentType, date, status: Number(r.status), hash };
      }));
      setChainRecords(rows.reverse()); // newest first
    } catch (e) {
      if (e?.code === 'BAD_DATA' || String(e?.message).includes('BAD_DATA')) {
        setLocalError('Contract not found at the configured address. Deploy MedicalIntegrity.sol to Sepolia in Remix, then paste the new address into src/utils/contractABI.js → CONTRACT_ADDRESS.');
      }
    } finally {
      setLoadingRecords(false);
    }
  }, [contract, account]);

  useEffect(() => { fetchChainRecords(); }, [fetchChainRecords]);

  // Drag-and-drop handlers
  const onDragOver  = useCallback(e => { e.preventDefault(); setIsDragging(true);  }, []);
  const onDragLeave = useCallback(()  => setIsDragging(false), []);
  const onDrop      = useCallback(e   => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) { setDocFile(f); setShowIssueForm(true); }
  }, []);

  const handleFileSelect = e => {
    const f = e.target.files[0];
    if (f) { setDocFile(f); setShowIssueForm(true); }
  };

  const handleIssue = async () => {
    if (!docFile || !patientName || !docType) {
      setLocalError('Please fill all fields and select a document.');
      return;
    }
    setLocalError('');
    setTxMsg('');
    try {
      const { txHash, docHash } = await issueRecord(docFile, patientName, docType);
      const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const ini = patientName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      setChainRecords(prev => [{ initials: ini, name: patientName, docType, date: dateStr, status: 0, hash: docHash }, ...prev]);
      setTxMsg(`Record issued! Tx: ${txHash.slice(0, 10)}…`);
      setShowIssueForm(false);
      setDocFile(null); setPatientName(''); setDocType('');
      fetchChainRecords(); 
    } catch (e) {
      setLocalError(e.message);
    }
  };

  const handleRegister = async () => {
    if (!idFile) { setLocalError('Upload your Health ID file first.'); return; }
    setLocalError(''); setRegistering(true);
    try {
      await registerDoctor(idFile);
      setTxMsg('Doctor NFT minted! You are now registered.');
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setRegistering(false);
    }
  };

  const allRecords = chainRecords;

  const navItems = [
    { icon: 'folder_shared',       label: 'Records'      },
    { icon: 'verified',            label: 'Verification' },
    { icon: 'groups',              label: 'Patients'     },
    { icon: 'enhanced_encryption', label: 'Security'     },
  ];

  return (
    <div className="flex h-screen w-full">

      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className="hidden md:flex glass-sidebar border-r border-outline-variant/30 flex-col py-margin-desktop px-base h-screen w-72 shrink-0 z-50">
        <div className="px-4 mb-10">
          <span className="font-headline-md text-headline-md font-bold text-primary">MedChain Portal</span>
        </div>

        <div className="flex items-center gap-3 px-4 mb-8">
          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-primary-container bg-surface-container">
            <img src={DOCTOR_IMG} alt="Profile" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="font-label-md text-on-surface text-sm">{doctorName || 'Doctor'}</p>
            <p className="text-xs text-on-surface-variant">{isAdmin ? 'Administrator' : 'Registered Clinician'}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-2">
          {navItems.map(({ icon, label }) => {
            const active = activePage === label;
            return (
              <button
                key={label}
                onClick={() => {
                  setActivePage(label);
                  if (label === 'Verification') navigate('/verification');
                }}
                className={`w-full flex items-center gap-3 p-2 rounded-lg transition-all text-left
                  ${active
                    ? 'text-secondary font-bold bg-secondary-container/20 translate-x-1'
                    : 'text-on-surface-variant font-body-md hover:bg-surface-container'
                  }`}
              >
                <span className={`material-symbols-outlined ${active ? 'fill-icon' : ''}`}>{icon}</span>
                <span className="font-body-md">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-2 mt-auto space-y-2">
          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="w-full flex items-center gap-3 p-2 rounded-lg text-left text-error font-label-md hover:bg-error/10 transition-all border border-error/20"
            >
              <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
              Admin Panel
            </button>
          )}
          <button
            onClick={() => { setShowIssueForm(true); fileRef.current?.click(); }}
            className="w-full bg-primary text-on-primary py-3 rounded-xl font-label-md flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Record
          </button>
        </div>
      </aside>

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto bg-surface-bright">

        {/* Top bar */}
        <header className="flex justify-between items-center h-16 px-margin-desktop w-full border-b border-outline-variant/30 bg-surface-bright sticky top-0 z-40 shadow-sm">
          <h1 className="font-headline-md text-headline-md text-primary">Dashboard</h1>
          <div className="flex items-center gap-6">
            <div className="relative hidden lg:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
              <input
                className="neumorphic-inset bg-surface-container-lowest border-none rounded-full pl-10 pr-4 py-2 w-64 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Search medical records…"
                type="text"
              />
            </div>
            <button className="p-2 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full" />
            </button>
            <button className="p-2 text-on-surface-variant hover:bg-surface-container-high transition-colors rounded-full">
              <span className="material-symbols-outlined">account_circle</span>
            </button>
          </div>
        </header>

        <div className="p-margin-desktop space-y-gutter max-w-container-max mx-auto w-full">

          {/* Welcome */}
          <section>
            <h2 className="font-headline-lg text-headline-lg text-primary mb-2">Institutional Ledger</h2>
            <p className="text-on-surface-variant font-body-lg">
              Manage and verify patient documentation with blockchain integrity.
            </p>
          </section>

          {/* Alerts */}
          {txMsg && (
            <div className="bg-secondary-container/20 border border-secondary/20 rounded-xl p-4 flex items-center gap-3 text-secondary font-label-md">
              <span className="material-symbols-outlined fill-icon">check_circle</span>
              {txMsg}
            </div>
          )}
          {(localError || error) && (
            <div className="bg-error-container/20 border border-error/20 rounded-xl p-4 flex items-center gap-3 text-error font-label-md">
              <span className="material-symbols-outlined">error</span>
              {localError || error}
            </div>
          )}

          {/* Registration prompt for non-doctors */}
          {!isDoctor && (
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-outline-variant/10">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary-container rounded-full flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-on-primary-container">badge</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-headline-md text-headline-md text-primary mb-1">Register as a Doctor</h3>
                  <p className="text-on-surface-variant mb-4">
                    Your wallet doesn't hold a Doctor NFT yet. Upload your Health ID to mint your
                    on-chain license and unlock all features.
                  </p>
                  <button
                    onClick={() => idFileRef.current?.click()}
                    className="mr-3 px-5 py-2 border border-primary text-primary rounded-xl font-label-md hover:bg-primary hover:text-on-primary transition-all"
                  >
                    Upload Health ID
                  </button>
                  {idFile && (
                    <button
                      onClick={handleRegister}
                      disabled={registering || txPending}
                      className="px-5 py-2 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all"
                    >
                      {registering || txPending ? 'Minting…' : `Mint NFT (${idFile.name})`}
                    </button>
                  )}
                  <input ref={idFileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
                    onChange={e => setIdFile(e.target.files[0] || null)} />
                </div>
              </div>
            </div>
          )}

          {/* Bento top grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">

            {/* Upload zone */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              className={`lg:col-span-2 neumorphic-card bg-surface-container-lowest p-8 rounded-xl border-2 border-dashed transition-colors cursor-pointer group
                ${isDragging ? 'border-primary bg-primary/5' : 'border-primary/20 hover:border-primary/40'}`}
            >
              <div className="flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-primary-container/10 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-primary text-3xl">cloud_upload</span>
                </div>
                <h3 className="font-headline-md text-headline-md text-primary mb-2">Upload Records</h3>
                <p className="text-on-surface-variant mb-6 text-center max-w-md">
                  Drag and drop medical PDFs, diagnostic reports, or imaging files to initiate
                  blockchain verification.
                </p>
                <button className="px-6 py-2 border border-primary text-primary rounded-xl font-label-md hover:bg-primary hover:text-on-primary transition-all active:scale-95">
                  Browse Files
                </button>
                {docFile && (
                  <p className="mt-3 text-sm text-secondary font-label-md">
                    Selected: {docFile.name}
                  </p>
                )}
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={handleFileSelect}
            />

            {/* Network status */}
            <div className="neumorphic-card bg-primary-container p-8 rounded-xl flex flex-col justify-between text-on-primary">
              <div>
                <span className="material-symbols-outlined text-4xl mb-4">verified_user</span>
                <p className="font-label-md opacity-80">Network Status</p>
                <h4 className="font-headline-md text-headline-md">Mainnet Active</h4>
              </div>
              <div className="space-y-4 mt-8">
                <div className="flex justify-between items-center text-sm">
                  <span>Recent Blocks</span>
                  <span className="font-mono-hash text-xs opacity-70">#8291…402</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span>Gas Price</span>
                  <span>12 Gwei</span>
                </div>
                <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-secondary-fixed w-3/4" />
                </div>
              </div>
            </div>
          </div>

          {/* Issue form (shown after file selected) */}
          {showIssueForm && docFile && (
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-primary/20">
              <h3 className="font-headline-md text-headline-md text-primary mb-4">Issue New Record</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs font-bold uppercase text-on-surface-variant mb-1 block">Patient Name</label>
                  <input
                    value={patientName}
                    onChange={e => setPatientName(e.target.value)}
                    placeholder="Full patient name"
                    className="w-full border border-outline-variant rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-on-surface-variant mb-1 block">Document Type</label>
                  <select
                    value={docType}
                    onChange={e => setDocType(e.target.value)}
                    className="w-full border border-outline-variant rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select type…</option>
                    <option>Vaccination Record</option>
                    <option>Lab Results (MRI)</option>
                    <option>Prescription Order</option>
                    <option>Clinical Summary</option>
                    <option>Imaging Report</option>
                    <option>Discharge Summary</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleIssue}
                  disabled={txPending || !isDoctor}
                  className="px-6 py-2 bg-primary text-on-primary rounded-xl font-label-md hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all"
                >
                  {txPending ? 'Issuing…' : 'Stamp & Issue'}
                </button>
                <button
                  onClick={() => { setShowIssueForm(false); setDocFile(null); }}
                  className="px-6 py-2 border border-outline-variant text-on-surface-variant rounded-xl font-label-md hover:bg-surface-container transition-all"
                >
                  Cancel
                </button>
                {!isDoctor && (
                  <p className="ml-2 text-xs text-error self-center">Register as a doctor first.</p>
                )}
              </div>
            </div>
          )}

          {/* Records table */}
          <section className="neumorphic-card bg-surface-container-lowest rounded-xl overflow-hidden border border-outline-variant/10">
            <div className="p-6 border-b border-outline-variant/20 flex justify-between items-center">
              <h3 className="font-headline-md text-headline-md text-primary flex items-center gap-2">
                Recently Issued Documents
                {loadingRecords && <span className="material-symbols-outlined text-sm text-primary animate-spin">autorenew</span>}
              </h3>
              <button className="text-primary font-label-md flex items-center gap-1 hover:underline">
                View All <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container/50 text-on-surface-variant font-label-md text-xs uppercase tracking-wider">
                    <th className="px-6 py-4">Patient Name</th>
                    <th className="px-6 py-4">Document Type</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Hash</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {allRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-on-surface-variant font-body-md">
                        {loadingRecords ? 'Loading records from chain…' : 'No records issued yet. Upload a document above to get started.'}
                      </td>
                    </tr>
                  ) : (
                    allRecords.map((r, i) => <RecordRow key={i} {...r} />)
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="mt-auto flex flex-row justify-between items-center py-base px-margin-desktop w-full border-t border-outline-variant/20 bg-surface-container-lowest text-on-surface-variant">
          <div className="flex items-center gap-4">
            <span className="text-label-md font-bold text-primary">MedChain</span>
            <p className="font-body-md text-xs">© 2024 MedChain Institutional. Blockchain Verified Security.</p>
          </div>
          <div className="hidden md:flex gap-6">
            <a href="#terms"   className="text-label-md text-on-surface-variant hover:text-primary transition-colors">Terms of Service</a>
            <a href="#privacy" className="text-label-md text-on-surface-variant hover:text-primary transition-colors">Privacy Policy</a>
            <a href="#hipaa"   className="text-label-md text-on-surface-variant hover:text-primary transition-colors">HIPAA Compliance</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
