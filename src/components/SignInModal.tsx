import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Lock, LogOut, ShieldCheck, UserCircle2, X } from 'lucide-react';
import { ADMIN_EMAIL, auth, googleProvider } from '../lib/firebase';
import { SqueezeButton } from './PremiumInteractions';

interface SignInModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onOpenAdmin: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  user,
  onClose,
  onOpenAdmin,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdminEmail =
    Boolean(user?.email) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      // Call signInWithPopup immediately inside the click gesture so Edge/Safari do not block it.
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      if (code === 'auth/unauthorized-domain') {
        setError(
          `This website domain (${host}) is not authorized in Firebase yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the Google sign-in popup. Allow popups for this site and click Continue with Google again.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed before finishing. Please try again.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Google Sign-In is disabled in Firebase Console → Authentication → Sign-in method.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error while contacting Google. Check your internet connection and retry.');
      } else {
        setError(
          code
            ? `Google Sign-In failed (${code}). Please try again.`
            : 'Google Sign-In was cancelled or blocked. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await signOut(auth);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="signin-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[95] bg-[#06120e]/65 backdrop-blur-xs"
          />

          <motion.div
            key="signin-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Sign in to AT TRADERS"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 top-1/2 z-[96] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-[#b89036]/55 bg-[#fcfaf6] p-6 sm:p-7 shadow-[0_28px_80px_rgba(0,0,0,0.42)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#b89036]/25 pb-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#3c554e] uppercase">
                  AT TRADERS Account
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#531420]">
                  {user ? 'Your Account' : 'Sign In'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#b89036]/40 text-[#531420] hover:bg-[#f2ece0]"
                aria-label="Close sign in dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {user ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-3.5 border border-[#b89036]/30 bg-[#f4efe5] p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0c2b22] text-[#ead395]">
                    <UserCircle2 className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#531420]">
                      {user.displayName || 'AT TRADERS Member'}
                    </p>
                    <p className="truncate text-xs text-[#4f483d]">{user.email}</p>
                    {isAdminEmail && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.08em] text-[#3a4f35] uppercase">
                        <ShieldCheck className="h-3 w-3" />
                        <span>Store Manager</span>
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#496342]">
                  You stay signed in on this device automatically—no need to log in again unless you sign out.
                </p>

                {isAdminEmail && (
                  <SqueezeButton
                    type="button"
                    variant="gold"
                    className="w-full"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Open Admin Dashboard</span>
                  </SqueezeButton>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLogout}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#531420]/35 px-5 py-2.5 text-xs font-semibold tracking-[0.1em] text-[#531420] uppercase transition-colors hover:bg-[#531420] hover:text-[#f9f7f2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <p className="text-center text-xs leading-relaxed text-[#4f483d]">
                  Sign in quickly and securely with your Google account.
                </p>

                {error && (
                  <p className="border border-[#7c2435]/40 bg-[#f9f0f2] px-3 py-2 text-xs text-[#531420]">
                    {error}
                  </p>
                )}

                <SqueezeButton
                  type="button"
                  variant="burgundy"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full"
                >
                  <span>{busy ? 'Please wait...' : 'Continue with Google'}</span>
                </SqueezeButton>

                <p className="text-center text-[11px] text-[#5c5346]">
                  Once signed in, this device stays logged in automatically.
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
