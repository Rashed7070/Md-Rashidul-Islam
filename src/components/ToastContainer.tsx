import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm shadow-2xl backdrop-blur-xl ${
            t.kind === 'success'
              ? 'bg-[#12261e]/95 border-emerald-500/40 text-emerald-100'
              : t.kind === 'error'
              ? 'bg-[#2a1219]/95 border-rose-500/40 text-rose-100'
              : 'bg-[#16162a]/95 border-[#7C3AED]/40 text-white'
          }`}
        >
          {t.kind === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {t.kind === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          {t.kind === 'info' && <Info className="w-4 h-4 text-[#A855F7] shrink-0" />}
          <span className="flex-1 leading-snug">{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
