import { useEffect, useRef, useState } from 'react';
import { useObservable } from 'dexie-react-hooks';
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import {
  db,
  exportBackup,
  getConfiguredCloudUrl,
  getEnvCloudUrl,
  importBackup,
  isCloudConfigured,
  setSavedCloudUrl,
  type BackupPayload,
} from '../lib/db';

interface CloudSyncModalProps {
  open: boolean;
  onClose: () => void;
}

export function CloudSyncModal({ open, onClose }: CloudSyncModalProps) {
  const currentUser = useObservable(db.cloud.currentUser);
  const syncState = useObservable(db.cloud.syncState);

  const [cloudUrlInput, setCloudUrlInput] = useState(getConfiguredCloudUrl());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasEnvUrl = Boolean(getEnvCloudUrl());

  useEffect(() => {
    if (!open) return;
    setMessage(null);
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLoggedIn = Boolean(currentUser?.isLoggedIn);

  const handleLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      await db.cloud.login();
      setMessage('Signed in and syncing your private data.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setError(null);
    try {
      await db.cloud.logout();
      setMessage('Signed out.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setError(null);
    try {
      await db.cloud.sync({ purpose: 'pull', wait: true });
      setMessage('Sync complete.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCloudUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cloudUrlInput.trim();
    if (trimmed && !/^https:\/\/.+\.dexie\.cloud\/?$/i.test(trimmed)) {
      setError('Enter a valid Dexie Cloud URL (e.g. https://xxxx.dexie.cloud).');
      return;
    }
    setSavedCloudUrl(trimmed);
    window.location.reload();
  };

  const handleExport = async () => {
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `todoman-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage(`Exported ${data.todos.length} todos and ${data.categories.length} categories.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      const result = await importBackup(parsed);
      setMessage(`Imported ${result.todos} todos and ${result.categories} categories.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-sync-title"
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isCloudConfigured ? (
              <Cloud className="h-5 w-5 text-indigo-500" />
            ) : (
              <CloudOff className="h-5 w-5 text-slate-400" />
            )}
            <h2 id="cloud-sync-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sync &amp; Data
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dexie Cloud Section */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Dexie Cloud Private Sync
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isCloudConfigured && isLoggedIn
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
              }`}
            >
              {isCloudConfigured
                ? isLoggedIn
                  ? syncState?.phase === 'in-sync'
                    ? 'Synced'
                    : syncState?.phase ?? 'Connected'
                  : 'Not signed in'
                : 'Local only'}
            </span>
          </div>

          {isCloudConfigured ? (
            <div className="mt-3 space-y-3">
              {isLoggedIn ? (
                <>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    Signed in as{' '}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {currentUser?.email || currentUser?.userId}
                    </span>
                    . Your todos are private to your account and sync automatically across devices.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSyncNow}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                      Sync now
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Sign in with email OTP to sync your private todos across devices. Everything works offline either way.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleLogin}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign in with Dexie Cloud
                  </button>
                </>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Running offline-first in this browser. Connect a Dexie Cloud database URL below (or set{' '}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-xs dark:bg-slate-700">
                VITE_DEXIE_CLOUD_URL
              </code>
              ) to sync private data across devices.
            </p>
          )}

          {!hasEnvUrl && (
            <form onSubmit={handleSaveCloudUrl} className="mt-3 flex gap-2">
              <input
                type="url"
                value={cloudUrlInput}
                onChange={(e) => setCloudUrlInput(e.target.value)}
                placeholder="https://xxxx.dexie.cloud"
                aria-label="Dexie Cloud database URL"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {cloudUrlInput.trim() ? 'Save' : 'Clear'}
              </button>
            </form>
          )}
        </div>

        {/* Local Backup Section */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Local Backup
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Export or restore todos as JSON
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-3.5 w-3.5" />
              Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </div>

        {message && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            {message}
          </p>
        )}
        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
