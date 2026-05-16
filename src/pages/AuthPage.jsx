import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const DNA_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCB4_GeFsrOPxmQJmsu71KAoHEKMeQh7qfY7wS8TBYhsjEiFh5oHxfwhwG_cfSx0d6RodXB5VoSU1ygA_Cxm2cHnny6lJPAgitJUampTt7_jI7m1-oO65hUKW8RZL_ZUL8a1ZHQYqRlGE_d7fWLuD9HjCV8Vlz4kkdGIxYuQ1tQyBj4oHf1UWT5QXJS71-s3XiKzvT5EO5T_BhcCulyneMi4W5uX6yS7oD_WOWJmfyzgCf_n0z6ngFxoUgWR7LQAbyoIbH5IAxH3LA';
const METAMASK_IMG =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBahtmnJIAYQINW-OUzAzT2ikJjculs4t7JXMUw3PunJQ544Kn2ZQ7bczXPdXpjxQHdJDMeZZ016yrf7ip21cgcWy5YjDhG_RGqmeaJRJjUYkKT9N5JeaoMJSBRTNeyrzF9N7WWgG2VRtpqngOhewsfKyErj8ut1Rrtfp_UuwMzdG4eQOcWhaa1ssfPf9wM_n8CZqHf8nXd8aFYv3ZUw7xkTeV273lMrBQzZ-aiGU7JnIcrpOjqW-L9ywC2jI1_m5acS7ri8SaYQos';

export default function AuthPage() {
  const { connectWallet, registerDoctor, isLoading, txPending, error, account, isDoctor, isPending, isAdmin } = useWeb3();
  const navigate = useNavigate();


  const [step,        setStep]        = useState(1);
  const [localError,  setLocalError]  = useState('');
  const [idFile,      setIdFile]      = useState(null);
  const [nameInput,   setNameInput]   = useState('');
  const [registering, setRegistering] = useState(false);
  const fileRef = useRef();

  useEffect(() => {
    if (!account) return;
    if (isAdmin) { navigate('/admin'); return; }
    if (isDoctor) {
      setStep(3);
      const t = setTimeout(() => navigate('/dashboard'), 1800);
      return () => clearTimeout(t);
    } else if (isPending) {
      setStep('pending');
    } else {
      setStep(2);
    }
  }, [account, isAdmin, isDoctor, isPending, navigate]);

  const handleConnect = async () => {
    setLocalError('');
    try {
      const result = await connectWallet(true);
      if (!result) return;
      if (result.isAdmin) { navigate('/admin'); return; }
      if (result.isDoctor) {
        setStep(3);
        setTimeout(() => navigate('/dashboard'), 1800);
      } else if (result.isPending) {
        setStep('pending');
      } else {
        setStep(2);
      }
    } catch (e) {
      setLocalError(e.message);
    }
  };

  const handleRegister = async () => {
    if (!idFile)            { setLocalError('Please upload your Health ID file.'); return; }
    if (!nameInput.trim())  { setLocalError('Please enter your full name.'); return; }
    setLocalError('');
    setRegistering(true);
    try {
      await registerDoctor(idFile, nameInput.trim());
      setStep('pending');
    } catch (e) {
      setLocalError(e.message);
    } finally {
      setRegistering(false);
    }
  };

  
  const handleCheckStatus = async () => {
    setLocalError('');
    try {
      const result = await connectWallet();
      if (result?.isAdmin) { navigate('/admin'); return; }
      if (result?.isDoctor) {
        setStep(3);
        setTimeout(() => navigate('/dashboard'), 1800);
      }
    } catch (e) {
      setLocalError(e.message);
    }
  };

  const stepNum  = typeof step === 'number' ? step : 2;
  const stepLine = stepNum === 1 ? 'w-0' : stepNum === 2 ? 'w-1/2' : 'w-full';

  return (
    <main className="flex-grow flex flex-col md:flex-row h-screen">

      {/* ── Left: DNA / blockchain hero ─────────────────────────────────── */}
      <section className="hidden md:flex md:w-1/2 relative overflow-hidden bg-primary items-center justify-center">
        <div className="absolute inset-0 z-0">
          <img src={DNA_IMG} alt="Medical Blockchain" className="w-full h-full object-cover opacity-40 mix-blend-luminosity" />
          <div className="absolute inset-0 bg-gradient-to-tr from-primary to-transparent opacity-60" />
        </div>
        <div className="relative z-10 p-margin-desktop max-w-lg">
          <div className="mb-base">
            <span className="font-headline-md text-headline-md font-bold text-white tracking-tight">MedChain Portal</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-white mb-gutter">
            Institutional Verification Infrastructure
          </h1>
          <p className="font-body-lg text-body-lg text-on-primary-container">
            Securely access healthcare records using decentralized identity and encrypted biometric
            verification. Trusted by the world's leading medical institutions.
          </p>
          <div className="mt-section-gap flex gap-gutter">
            <div className="flex flex-col">
              <span className="font-headline-md text-white">99.9%</span>
              <span className="font-label-md text-on-primary-container">Uptime SLA</span>
            </div>
            <div className="w-px h-12 bg-outline-variant/30" />
            <div className="flex flex-col">
              <span className="font-headline-md text-white">AES-256</span>
              <span className="font-label-md text-on-primary-container">Encryption</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Right: multi-step auth flow ──────────────────────────────────── */}
      <section className="w-full md:w-1/2 bg-surface-bright flex items-center justify-center p-margin-mobile md:p-margin-desktop">
        <div className="w-full max-w-md">

          {/* Mobile branding */}
          <div className="md:hidden mb-gutter text-center">
            <span className="font-headline-md text-headline-md font-bold text-primary tracking-tight">MedChain Portal</span>
          </div>

          {/* Stepper — shown for steps 1 and 2 only */}
          {(step === 1 || step === 2) && (
            <div className="mb-section-gap">
              <div className="flex items-center justify-between relative">
                <div className="absolute top-5 left-0 w-full h-0.5 bg-outline-variant -z-10" />
                <div className={`absolute top-5 left-0 h-0.5 bg-primary -z-10 transition-all duration-500 ${stepLine}`} />
                {[
                  { num: 1, label: 'Connect'  },
                  { num: 2, label: 'Register' },
                  { num: 3, label: 'Access'   },
                ].map(({ num, label }) => {
                  const active   = stepNum === num;
                  const complete = stepNum > num;
                  return (
                    <div key={num} className="flex flex-col items-center gap-2">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-label-md ring-4 ring-surface-bright transition-all duration-300
                        ${active || complete ? 'bg-primary text-white' : 'bg-surface-container-high text-on-surface-variant'}`}>
                        {complete ? <span className="material-symbols-outlined text-sm fill-icon">check</span> : num}
                      </div>
                      <span className={`font-label-md ${active || complete ? 'text-primary' : 'text-on-surface-variant'}`}>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 1: Connect wallet ──────────────────────────────────── */}
          {step === 1 && (
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-outline-variant/10">
              <div className="mb-gutter">
                <h2 className="font-headline-md text-headline-md text-on-background mb-2">Initialize Connection</h2>
                <p className="font-body-md text-on-surface-variant">
                  Link your secure medical wallet to authenticate your clinician credentials.
                </p>
              </div>
              <div className="space-y-base">
                <button
                  onClick={handleConnect}
                  disabled={isLoading}
                  className="w-full flex items-center justify-between p-4 bg-white border border-outline-variant rounded-xl hover:bg-surface-container transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-base">
                    <img src={METAMASK_IMG} alt="MetaMask" className="w-8 h-8" />
                    <span className="font-label-md text-on-surface text-lg">
                      {isLoading ? 'Connecting…' : 'Connect MetaMask'}
                    </span>
                  </div>
                  {isLoading
                    ? <span className="material-symbols-outlined text-primary animate-spin">autorenew</span>
                    : <span className="material-symbols-outlined text-outline">chevron_right</span>
                  }
                </button>
                <button
                  onClick={handleConnect}
                  disabled={isLoading}
                  className="w-full flex items-center justify-between p-4 bg-white border border-outline-variant rounded-xl hover:bg-surface-container transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-base">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-[20px]">account_balance_wallet</span>
                    </div>
                    <span className="font-label-md text-on-surface text-lg">Institutional Wallet</span>
                  </div>
                  <span className="material-symbols-outlined text-outline">chevron_right</span>
                </button>
              </div>

              {(localError || error) && (
                <p className="mt-4 text-error text-sm font-label-md">{localError || error}</p>
              )}

              <div className="mt-gutter pt-gutter border-t border-outline-variant/20 flex items-center justify-between">
                <span className="text-label-md font-body-md text-on-surface-variant">Encryption Status</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-secondary" />
                  <span className="font-label-md text-secondary">Verified TLS 1.3</span>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Register (name + Health ID upload) ──────────────── */}
          {step === 2 && (
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-outline-variant/10">
              <div className="mb-gutter">
                <h2 className="font-headline-md text-headline-md text-on-background mb-2">Register as a Doctor</h2>
                <p className="font-body-md text-on-surface-variant">
                  Enter your name and upload your Health ID. Your details are hashed locally and
                  stored on-chain. An admin will approve your application before you can issue records.
                </p>
              </div>

              {/* Name input */}
              <div className="mb-4">
                <label className="text-xs font-bold uppercase text-on-surface-variant mb-1 block">Full Name</label>
                <input
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  placeholder="Dr. Jane Smith"
                  className="w-full border border-outline-variant rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* File drop zone */}
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full border-2 border-dashed border-primary/30 hover:border-primary/60 rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors group"
              >
                <span className="material-symbols-outlined text-4xl text-primary mb-base group-hover:scale-110 transition-transform">
                  document_scanner
                </span>
                <span className="font-label-md text-primary">
                  {idFile ? idFile.name : 'Click to upload Health ID'}
                </span>
                <span className="text-xs text-on-surface-variant mt-1">PDF, JPG, PNG — hashed locally, never uploaded</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={e => setIdFile(e.target.files[0] || null)}
              />

              {(localError || error) && (
                <p className="mt-4 text-error text-sm font-label-md">{localError || error}</p>
              )}

              <button
                onClick={handleRegister}
                disabled={registering || txPending}
                className="mt-gutter w-full bg-primary text-on-primary font-label-md py-3 rounded-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {registering || txPending
                  ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span> Submitting…</>
                  : <><span className="material-symbols-outlined text-sm">how_to_reg</span> Submit Registration</>
                }
              </button>

              <div className="mt-gutter pt-gutter border-t border-outline-variant/20 flex items-center justify-between">
                <span className="text-label-md font-body-md text-on-surface-variant">Encryption Status</span>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-secondary" />
                  <span className="font-label-md text-secondary">Verified TLS 1.3</span>
                </div>
              </div>
            </div>
          )}

          {/* ── Pending approval screen ─────────────────────────────────── */}
          {step === 'pending' && (
            <div className="neumorphic-card bg-surface-container-lowest rounded-xl p-gutter border border-outline-variant/10 text-center">
              <div className="w-20 h-20 bg-primary-container rounded-full flex items-center justify-center mx-auto mb-gutter">
                <span className="material-symbols-outlined text-4xl text-on-primary-container">schedule</span>
              </div>
              <h2 className="font-headline-md text-headline-md text-primary mb-2">Awaiting Admin Approval</h2>
              <p className="font-body-md text-on-surface-variant mb-section-gap">
                Your registration has been submitted to the blockchain. An administrator must review
                and approve your credentials before you can access the dashboard.
              </p>

              <div className="bg-surface-container rounded-xl p-4 mb-gutter text-left space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Status</span>
                  <span className="font-bold text-primary flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse inline-block" />
                    Pending Review
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">Wallet</span>
                  <span className="font-mono-hash text-xs text-primary">
                    {account ? `${account.slice(0, 6)}…${account.slice(-4)}` : '—'}
                  </span>
                </div>
              </div>

              {(localError || error) && (
                <p className="mb-4 text-error text-sm font-label-md">{localError || error}</p>
              )}

              <button
                onClick={handleCheckStatus}
                disabled={isLoading}
                className="w-full bg-primary text-on-primary font-label-md py-3 rounded-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {isLoading
                  ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span> Checking…</>
                  : <><span className="material-symbols-outlined text-sm">refresh</span> Check Approval Status</>
                }
              </button>

              <p className="mt-4 text-xs text-on-surface-variant">
                Contact your institution's MedChain administrator to expedite approval.
              </p>
            </div>
          )}

          {/* ── Step 3: Access granted overlay ──────────────────────────── */}
          {step === 3 && (
            <div className="fixed inset-0 bg-primary/95 backdrop-blur-xl flex items-center justify-center z-50">
              <div className="text-center max-w-sm px-gutter">
                <div className="w-20 h-20 bg-secondary-container text-on-secondary-container rounded-full flex items-center justify-center mx-auto mb-gutter ring-8 ring-secondary-container/20">
                  <span className="material-symbols-outlined text-4xl fill-icon">check_circle</span>
                </div>
                <h2 className="font-headline-lg text-white mb-2">Access Granted</h2>
                <p className="font-body-lg text-primary-fixed mb-section-gap">
                  Your clinician profile has been verified on the blockchain. Redirecting to your
                  secure dashboard…
                </p>
                <div className="w-full bg-white/10 h-1 rounded-full overflow-hidden">
                  <div className="bg-secondary-fixed h-full w-2/3 animate-pulse" />
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-gutter flex justify-center gap-gutter">
            <a href="#privacy" className="font-label-md text-on-surface-variant hover:text-primary transition-colors">Privacy Policy</a>
            <a href="#audit"   className="font-label-md text-on-surface-variant hover:text-primary transition-colors">Security Audit</a>
          </div>
        </div>
      </section>
    </main>
  );
}
