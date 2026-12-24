import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Lock, LogOut, Mail, ShieldCheck, UserCircle2, X } from 'lucide-react';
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
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch {
      setError('Google Sign-In was cancelled or blocked. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError('Enter a valid email address and a password of at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      }
      setEmail('');
      setPassword('');
      onClose();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setError('Email/Password sign-in is not enabled yet. Please use Google Sign-In below.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setError('Incorrect email or password. Please try again.');
      } else if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Switch to Sign In.');
      } else {
        setError('Could not complete sign-in. Please verify your details or use Google Sign-In.');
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
                  {user ? 'Your Account' : mode === 'signin' ? 'Sign In' : 'Create Account'}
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
                <SqueezeButton
                  type="button"
                  variant="burgundy"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full"
                >
                  <span>Continue with Google</span>
                </SqueezeButton>

                <p className="text-center text-[11px] text-[#5c5346]">
                  Once signed in, this device stays logged in automatically.
                </p>

                <div className="relative flex items-center py-1">
                  <div className="flex-1 border-t border-[#b89036]/25" />
                  <span className="px-3 text-[10px] font-semibold tracking-[0.14em] text-[#73685a] uppercase">
                    Or with Email
                  </span>
                  <div className="flex-1 border-t border-[#b89036]/25" />
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="signin-email"
                      className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase"
                    >
                      Email Address
                    </label>
                    <div className="relative mt-1">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73685a]" />
                      <input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full border border-[#b89036]/40 bg-[#f8f5ee] py-2.5 pl-9 pr-3 text-sm text-[#26231e] focus:border-[#531420] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase"
                    >
                      Password
                    </label>
                    <input
                      id="signin-password"
                      type="password"
                      autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="mt-1 w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2.5 text-sm text-[#26231e] focus:border-[#531420] focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="border border-[#7c2435]/40 bg-[#f9f0f2] px-3 py-2 text-xs text-[#531420]">
                      {error}
                    </p>
                  )}

                  <SqueezeButton
                    type="submit"
                    variant="sage"
                    disabled={busy}
                    className="w-full"
                  >
                    <span>{busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                  </SqueezeButton>
                </form>

                <p className="text-center text-xs text-[#5c5346]">
                  {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signin' ? 'signup' : 'signin');
                      setError(null);
                    }}
                    className="font-semibold text-[#531420] underline"
                  >
                    {mode === 'signin' ? 'Create Account' : 'Sign In'}
                  </button>
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
