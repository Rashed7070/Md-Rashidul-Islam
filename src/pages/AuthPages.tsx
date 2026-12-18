import { Headphones, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, signInWithGoogle, navigate, isAdmin } = useStore();

  if (user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-2xl bg-[#131322] border border-white/10 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-white">You are signed in</h1>
            <p className="text-sm text-slate-400 mt-1">{user.email}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold cursor-pointer"
            >
              Open Dashboard
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="px-5 py-2.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-200 text-sm font-semibold cursor-pointer"
              >
                Open Admin Panel
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-[#131322] border border-white/10 p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-3">
          <span className="w-14 h-14 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] flex items-center justify-center mx-auto shadow-[0_0_24px_rgba(139,61,255,0.45)]">
            <Headphones className="w-7 h-7 text-white" />
          </span>
          <h1 className="font-display font-bold text-2xl text-white">
            {mode === 'login' ? 'Sign In to Music World' : 'Create Your Music World Account'}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Access your purchased library, saved wishlist, download history, and verified order receipts across devices.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="rounded-xl bg-[#19192c] border border-white/[0.06] p-3.5 text-xs text-slate-400 leading-relaxed">
          Verified Google sign-in handles authentication, password protection, and email verification automatically with no passwords stored in Music World.
        </div>

        <p className="text-center text-xs text-slate-400">
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button type="button" onClick={() => navigate('/register')} className="text-[#A855F7] hover:underline font-medium">
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button type="button" onClick={() => navigate('/login')} className="text-[#A855F7] hover:underline font-medium">
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
