import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
      <span>New version ready</span>
      <button
        type="button"
        onClick={() => void updateServiceWorker(true)}
        className="inline-flex items-center gap-1 rounded-xl bg-indigo-500 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-400"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Update
      </button>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="Dismiss update notification"
        className="rounded-lg p-1 text-slate-400 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
