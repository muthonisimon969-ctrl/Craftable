import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface AdminPageProps {
  onNavigateHome: () => void;
  onStatusChanged: () => void;
}

interface AdminSessionState {
  loading: boolean;
  authenticated: boolean;
  hasAdminPassword: boolean;
  keyCount: number;
  ready: boolean;
  persistenceMode: string;
}

export function AdminPage({ onNavigateHome, onStatusChanged }: AdminPageProps) {
  const [session, setSession] = useState<AdminSessionState>({
    loading: true,
    authenticated: false,
    hasAdminPassword: true,
    keyCount: 0,
    ready: false,
    persistenceMode: 'unconfigured',
  });

  const [passwordInput, setPasswordInput] = useState('');
  const [keysInput, setKeysInput] = useState('');
  const [instructionsInput, setInstructionsInput] = useState('');
  const [instructionsPersistenceMode, setInstructionsPersistenceMode] = useState('empty');
  const [instructionsBusy, setInstructionsBusy] = useState(false);
  const [instructionsFeedback, setInstructionsFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busyAction, setBusyAction] = useState<'login' | 'save' | 'test' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [legacyPreview, setLegacyPreview] = useState<{ count: number; totalBytes: number; confirmPhrase: string } | null>(null);
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const [cleanupConfirm, setCleanupConfirm] = useState(false);
  const [cleanupPhrase, setCleanupPhrase] = useState('');
  const [cleanupFeedback, setCleanupFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const loadLegacyPreview = async () => {
    setCleanupBusy(true);
    setCleanupFeedback(null);
    try {
      const res = await fetch('/api/cleanup-design-library', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not inspect old library.');
      setLegacyPreview(data);
      setCleanupConfirm(false);
      setCleanupPhrase('');
    } catch (err) {
      setCleanupFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not inspect old library.' });
    } finally {
      setCleanupBusy(false);
    }
  };

  const runLegacyCleanup = async () => {
    if (cleanupBusy || !legacyPreview || cleanupPhrase !== legacyPreview.confirmPhrase) return;
    setCleanupBusy(true);
    setCleanupFeedback(null);
    try {
      const res = await fetch('/api/cleanup-design-library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmPhrase: cleanupPhrase }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cleanup failed.');
      setCleanupFeedback({ kind: 'ok', text: data.message || `Deleted ${data.deleted ?? 0} old image files.` });
      setLegacyPreview({ count: data.remaining ?? 0, totalBytes: 0, confirmPhrase: 'DELETE OLD DESIGN LIBRARY' });
      setCleanupConfirm(false);
      setCleanupPhrase('');
    } catch (err) {
      setCleanupFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Cleanup failed.' });
    } finally {
      setCleanupBusy(false);
    }
  };

  const loadSession = useCallback(async () => {
    setSession((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch('/api/admin', { method: 'GET', cache: 'no-store' });
      const data = (await res.json()) as {
        authenticated?: boolean;
        hasAdminPassword?: boolean;
        keyCount?: number;
        ready?: boolean;
        persistenceMode?: string;
        instructionsText?: string;
        instructionsPersistenceMode?: string;
      };
      setInstructionsInput(data.instructionsText ?? '');
      setInstructionsPersistenceMode(data.instructionsPersistenceMode ?? 'empty');
      setSession({
        loading: false,
        authenticated: Boolean(data.authenticated),
        hasAdminPassword: data.hasAdminPassword ?? true,
        keyCount: data.keyCount ?? 0,
        ready: Boolean(data.ready),
        persistenceMode: data.persistenceMode ?? 'unconfigured',
      });
    } catch {
      setSession((s) => ({ ...s, loading: false, authenticated: false }));
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || busyAction) return;
    setBusyAction('login');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', password: passwordInput }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        authenticated?: boolean;
        keyCount?: number;
        ready?: boolean;
        persistenceMode?: string;
      } | null;

      if (!res.ok) {
        setFeedback({ kind: 'err', text: data?.error || 'Could not sign in.' });
      } else {
        setPasswordInput('');
        setSession({
          loading: false,
          authenticated: true,
          hasAdminPassword: true,
          keyCount: data?.keyCount ?? 0,
          ready: Boolean(data?.ready),
          persistenceMode: data?.persistenceMode ?? 'unconfigured',
        });
        const adminRes = await fetch('/api/admin', { method: 'GET', cache: 'no-store' });
        const adminData = await adminRes.json().catch(() => null) as { instructionsText?: string; instructionsPersistenceMode?: string } | null;
        setInstructionsInput(adminData?.instructionsText ?? '');
        setInstructionsPersistenceMode(adminData?.instructionsPersistenceMode ?? 'empty');
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Failed to reach admin server.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyAction) return;
    setBusyAction('save');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_keys', keysText: keysInput }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
        keyCount?: number;
        ready?: boolean;
        persistenceMode?: string;
      } | null;

      if (!res.ok) {
        setFeedback({ kind: 'err', text: data?.error || 'Failed to store keys on server.' });
      } else {
        setKeysInput('');
        setSession((s) => ({
          ...s,
          keyCount: data?.keyCount ?? s.keyCount,
          ready: Boolean(data?.ready),
          persistenceMode: data?.persistenceMode ?? s.persistenceMode,
        }));
        setFeedback({
          kind: 'ok',
          text: data?.message || 'Keys updated securely on the server. Input cleared so no key remains visible.',
        });
        onStatusChanged();
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Network error saving server keys.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleTestKeys = async () => {
    if (busyAction) return;
    setBusyAction('test');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_keys' }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (!res.ok) {
        setFeedback({ kind: 'err', text: data?.error || 'Key verification failed.' });
      } else {
        setFeedback({ kind: 'ok', text: data?.message || 'Server keys verified live!' });
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Failed to test Groq connection.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveInstructions = async () => {
    if (instructionsBusy) return;
    setInstructionsBusy(true);
    setInstructionsFeedback(null);
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save_instructions', instructionsText: instructionsInput }) });
      const data = await res.json().catch(() => null) as { error?: string; message?: string; persistenceMode?: string } | null;
      if (!res.ok) throw new Error(data?.error || 'Could not save AI instructions.');
      setInstructionsPersistenceMode(data?.persistenceMode ?? 'session_memory');
      setInstructionsFeedback({ kind: 'ok', text: data?.message || 'AI instructions saved.' });
    } catch (err) {
      setInstructionsFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not save AI instructions.' });
    } finally { setInstructionsBusy(false); }
  };
  const handleLogout = async () => {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => undefined);
    setKeysInput('');
    setPasswordInput('');
    setFeedback(null);
    setSession((s) => ({ ...s, authenticated: false }));
  };

  const persistenceLabel: Record<string, string> = {
    vercel_env: 'Permanent (Vercel Environment Variables)',
    kv_encrypted: 'Permanent (Encrypted Server KV Vault)',
    env_var: 'Permanent (Server GROQ_API_KEY)',
    local_file: 'Local Dev Vault (.zuno-keys.local.json)',
    session_memory: 'Active Server Instance Memory',
    unconfigured: 'Not configured yet',
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)' }}>
      <header className="studio-topbar">
        <div className="studio-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="icon-btn"
              onClick={onNavigateHome}
              aria-label="Back to Zuno AI studio"
            >
              <ArrowLeft size={20} />
            </button>
            <span className="brand-title">Zuno AI — Owner Admin</span>
          </div>

          {session.authenticated && (
            <button type="button" className="btn-outline" onClick={handleLogout}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </header>

      <main className="home-main" style={{ maxWidth: 640 }}>
        {session.loading ? (
          <div className="empty-card">
            <span className="spinner" style={{ width: 28, height: 28, color: 'var(--coral)' }} />
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Checking admin session...</p>
          </div>
        ) : !session.authenticated ? (
          <section className="hero-card" aria-label="Owner Admin Sign In">
            <div className="hero-card-inner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Lock size={20} style={{ color: 'var(--coral)' }} />
                <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Owner Admin Control</h1>
              </div>

              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Sign in with your owner admin password to manage server-side Groq API keys.
                Customers never see or access API keys.
              </p>

              {!session.hasAdminPassword && (
                <div className="error-card">
                  <div className="error-title">
                    <ShieldCheck size={18} />
                    <span>Admin Password Not Set on Server</span>
                  </div>
                  <p className="error-body">
                    Add <code className="font-mono">ZUNO_ADMIN_PASSWORD</code> in your Vercel Project
                    Environment Variables (and redeploy) to unlock Owner Admin login. You can also
                    set <code className="font-mono">GROQ_API_KEY</code> directly in Vercel
                    Environment Variables.
                  </p>
                </div>
              )}

              {feedback && (
                <div className={feedback.kind === 'err' ? 'error-card' : 'card-assistant'}>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>{feedback.text}</p>
                </div>
              )}

              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.86rem' }}>
                  <span>Owner Admin Password</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter ZUNO_ADMIN_PASSWORD"
                    style={{
                      minHeight: 46,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                    }}
                  />
                </label>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={!passwordInput.trim() || busyAction === 'login'}
                >
                  <ShieldCheck size={18} />
                  <span>{busyAction === 'login' ? 'Verifying...' : 'Unlock Admin Control'}</span>
                </button>
              </form>
            </div>
          </section>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="card-assistant">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2
                    size={20}
                    style={{ color: session.ready ? 'var(--emerald)' : 'var(--amber)' }}
                  />
                  <strong className="font-display" style={{ fontSize: '1.05rem' }}>
                    {session.ready
                      ? `${session.keyCount} Server Key(s) Active`
                      : 'No Server Key Active Yet'}
                  </strong>
                </div>
                <span className="badge font-mono">
                  {persistenceLabel[session.persistenceMode] ?? session.persistenceMode}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Write-only security: once saved, API keys are kept exclusively on the server and
                are never sent back to any browser — not even inside this Admin screen.
              </p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-outline"
                  disabled={busyAction !== null || !session.ready}
                  onClick={handleTestKeys}
                >
                  <RefreshCw size={16} />
                  <span>{busyAction === 'test' ? 'Testing...' : 'Test AI Connection'}</span>
                </button>
              </div>
            </section>

            <section className="hero-card">
              <form onSubmit={handleSaveKeys} className="hero-card-inner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <KeyRound size={20} style={{ color: 'var(--coral)' }} />
                  <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Paste Server Groq API Keys</h2>
                </div>

                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Paste one or more Groq API keys (one per line or comma-separated). Zuno AI
                  automatically rotates keys on rate limits. Leave blank and save only to clear
                  runtime keys.
                </p>

                <textarea
                  className="prompt-textarea font-mono"
                  value={keysInput}
                  onChange={(e) => setKeysInput(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="gsk_...&#10;gsk_... (optional backup key)"
                  style={{ minHeight: 108, WebkitTextSecurity: 'disc' } as React.CSSProperties}
                />

                {feedback && (
                  <div className={feedback.kind === 'err' ? 'error-card' : 'card-assistant'}>
                    <p style={{ margin: 0, fontSize: '0.86rem' }}>{feedback.text}</p>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={busyAction !== null}
                >
                  <Sparkles size={18} />
                  <span>{busyAction === 'save' ? 'Saving Securely...' : 'Save Keys to Server'}</span>
                </button>
              </form>
            </section>


            <section className="hero-card">
              <div className="hero-card-inner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Sparkles size={20} style={{ color: 'var(--coral)' }} />
                  <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Zuno AI Instructions</h2>
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Paste owner instructions for Zuno's website creation, editing and 3D generation. They are added server-side and are never exposed to normal users or browser storage.
                </p>
                <span className="badge font-mono">
                  {instructionsPersistenceMode === 'kv_encrypted' ? 'Encrypted server vault' : instructionsPersistenceMode === 'session_memory' ? 'Current server instance only' : 'No saved instructions'}
                </span>
                <textarea className="prompt-textarea" value={instructionsInput} onChange={(e) => setInstructionsInput(e.target.value)} maxLength={20000} spellCheck placeholder="Example: For e-commerce builds, keep the hero visually dominant, use accurate product imagery, maintain consistent mobile and desktop art direction, and make every CTA functional." style={{ minHeight: 220, lineHeight: 1.6 }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                  <span>Owner instructions · max 20,000 characters</span><span>{instructionsInput.length.toLocaleString()} / 20,000</span>
                </div>
                {instructionsFeedback && <div className={instructionsFeedback.kind === 'err' ? 'error-card' : 'card-assistant'}><p style={{ margin: 0, fontSize: '0.86rem' }}>{instructionsFeedback.text}</p></div>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-primary" onClick={handleSaveInstructions} disabled={instructionsBusy}><Sparkles size={17} /><span>{instructionsBusy ? 'Saving...' : 'Save AI Instructions'}</span></button>
                  <button type="button" className="btn-outline" onClick={() => { setInstructionsInput(''); setInstructionsFeedback(null); }}>Clear editor</button>
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>For persistence across Vercel serverless restarts, configure KV_REST_API_URL and KV_REST_API_TOKEN. Without KV, instructions remain active only on the current server instance.</p>
              </div>
            </section>

            <section className="hero-card">
              <div className="hero-card-inner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={20} style={{ color: 'var(--coral)' }} />
                  <h2 style={{ margin: 0, fontSize: '1.12rem' }}>Old Design Library Cleanup</h2>
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Inspect and remove only files under <code className="font-mono">zuno-design-library/</code>
                  in the connected public Blob store. Other Zuno files and the newer private library are not included.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-outline" onClick={loadLegacyPreview} disabled={cleanupBusy}>
                    <RefreshCw size={16} />
                    <span>{cleanupBusy ? 'Checking...' : 'Check old library'}</span>
                  </button>
                </div>
                {legacyPreview && (
                  <div className="card-assistant" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <strong>{legacyPreview.count.toLocaleString()} old image file(s) found</strong>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                      {(legacyPreview.totalBytes / (1024 * 1024)).toFixed(1)} MB · exact legacy prefix only
                    </span>
                    {legacyPreview.count > 0 && !cleanupConfirm && (
                      <button type="button" className="btn-primary" onClick={() => setCleanupConfirm(true)} disabled={cleanupBusy}>
                        Delete old library files
                      </button>
                    )}
                    {cleanupConfirm && (
                      <>
                        <p style={{ margin: 0, fontSize: '0.86rem' }}>
                          This permanently deletes the old image files. Type <code className="font-mono">{legacyPreview.confirmPhrase}</code> to confirm.
                        </p>
                        <input
                          value={cleanupPhrase}
                          onChange={(e) => setCleanupPhrase(e.target.value)}
                          placeholder="Type the confirmation phrase"
                          autoComplete="off"
                          style={{ minHeight: 44, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)' }}
                        />
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button type="button" className="btn-primary" onClick={runLegacyCleanup} disabled={cleanupBusy || cleanupPhrase !== legacyPreview.confirmPhrase}>
                            {cleanupBusy ? 'Deleting...' : 'Confirm permanent deletion'}
                          </button>
                          <button type="button" className="btn-outline" onClick={() => { setCleanupConfirm(false); setCleanupPhrase(''); }} disabled={cleanupBusy}>
                            Cancel
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
                {cleanupFeedback && (
                  <div className={cleanupFeedback.kind === 'err' ? 'error-card' : 'card-assistant'}>
                    <p style={{ margin: 0, fontSize: '0.86rem' }}>{cleanupFeedback.text}</p>
                  </div>
                )}
              </div>
            </section>

            <section className="card-assistant">
              <strong className="font-display" style={{ fontSize: '0.96rem' }}>
                Permanent Vercel Deployment Tip
              </strong>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                For keys pasted here to persist across Vercel serverless cold restarts, set{' '}
                <code className="font-mono">VERCEL_TOKEN</code> +{' '}
                <code className="font-mono">VERCEL_PROJECT_ID</code> (or Vercel KV env vars) in
                Vercel, or paste your key into Vercel &rarr; Settings &rarr; Environment Variables as{' '}
                <code className="font-mono">GROQ_API_KEY</code>.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
