import React, { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Copy,
  Database,
  ExternalLink,
  Fingerprint,
  Home,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Star,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  buildOtpAuthUri,
  formatTotpSecret,
  generateSaltHex,
  generateTotpSecret,
  hashPasscode,
  isPlatformBiometricAvailable,
  PBKDF2_ITERATIONS,
  registerDeviceBiometric,
  verifyDeviceBiometric,
  verifyPasscode,
  verifyTotpCode,
} from '../lib/adminSecurity';
import { ALLOWED_BAG_OPTIONS } from '../lib/whatsapp';
import type {
  Category,
  DoorStyle,
  EnquiryRecord,
  Product,
  RouteView,
  SiteSettings,
} from '../types';
import {
  DEFAULT_SITE_SETTINGS,
  GENERATED_IMAGES,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from '../data/seedCatalog';
import { SlidingTabs, SqueezeButton } from './PremiumInteractions';
import { ProductVisual } from './EditorialProductArt';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  products: Product[];
  categories: Category[];
  settings: SiteSettings;
  onNavigate: (view: RouteView) => void;
  onRefreshStorefront: () => Promise<void>;
}

const DOOR_STYLE_OPTIONS: DoorStyle[] = [
  'sage-gold',
  'burgundy-gold',
  'ivory-sage',
  'gold-burgundy',
  'forest-ivory',
  'sage-burgundy',
  'ivory-gold',
  'burgundy-ivory',
  'olive-gold',
  'plum-gold',
];

const ART_VARIANT_OPTIONS = [
  'pulse-red',
  'pulse-green',
  'pulse-dark',
  'pulse-cream',
  'dal-yellow',
  'millet-ragi',
  'millet-gold',
  'millet-amber',
  'millet-cream',
  'wheat-golden',
  'flour-cream',
  'rice-white',
  'rice-long',
  'rice-brown',
  'rice-red',
  'spice-turmeric',
  'spice-chilli',
  'spice-seed',
  'spice-green',
  'spice-bark',
  'pepper-nilgiris',
  'pepper-dark',
  'pepper-white',
  'jaggery-gold',
  'jaggery-dark',
  'nut-peanut',
  'nut-coconut',
  'nut-cashew',
  'nut-almond',
  'essential-white',
];

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || `item-${Date.now()}`;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  authReady,
  products,
  categories,
  settings,
  onNavigate,
  onRefreshStorefront,
}) => {
  const [activeTab, setActiveTab] = useState('products');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Enquiries state (admin-only reads)
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [enquiriesLoaded, setEnquiriesLoaded] = useState(false);
  const [enquiryFilter, setEnquiryFilter] = useState<'all' | 'new' | 'cart' | 'product' | 'contact'>('all');
  const [confirmDeleteEnquiryId, setConfirmDeleteEnquiryId] = useState<string | null>(null);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [varietiesText, setVarietiesText] = useState('');
  const [packagingText, setPackagingText] = useState('');
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [adminPhotoFilter, setAdminPhotoFilter] = useState<'all' | 'photo' | 'missing'>('all');

  // Category editor state
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(false);

  // Site settings editor state
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const isAuthorizedAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const safeStandaloneUrl =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.href)
      ? window.location.href
      : '';
  const isInPreviewFrame = (() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  })();

  // Second-factor lock state (held strictly in memory; ALWAYS re-locks when leaving or reopening)
  interface AdminSecurityDoc {
    passcodeHash: string;
    passcodeSalt: string;
    passcodeIterations: number;
    biometricEnabled: boolean;
    biometricCredentialId?: string;
    biometricFingerprintCredentialId?: string;
    biometricFaceCredentialId?: string;
    totpEnabled?: boolean;
    totpSecret?: string;
  }
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityDoc, setSecurityDoc] = useState<AdminSecurityDoc | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricVerifiedThisOpen, setBiometricVerifiedThisOpen] = useState(false);
  const [biometricVerifiedMethod, setBiometricVerifiedMethod] = useState<'Fingerprint' | 'Face ID' | null>(null);
  const [biometricBlockedFallback, setBiometricBlockedFallback] = useState(false);
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const [lockNoticeKind, setLockNoticeKind] = useState<'err' | 'ok'>('err');
  const [loginEmail, setLoginEmail] = useState(ADMIN_EMAIL);
  const [loginPassword, setLoginPassword] = useState('');
  const [gatePasscode, setGatePasscode] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupFingerprintId, setSetupFingerprintId] = useState<string | null>(null);
  const [setupFaceId, setSetupFaceId] = useState<string | null>(null);
  const [setupBiometricBlocked, setSetupBiometricBlocked] = useState(false);
  const [securityBusy, setSecurityBusy] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [newPasscodeConfirm, setNewPasscodeConfirm] = useState('');

  // Forgot-password & OTP recovery state
  const [forgotMode, setForgotMode] = useState(false);
  const [recoveryVerified, setRecoveryVerified] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpFailedCount, setOtpFailedCount] = useState(0);
  const [otpCooldownUntil, setOtpCooldownUntil] = useState(0);
  const [resetPasscode, setResetPasscode] = useState('');
  const [resetPasscodeConfirm, setResetPasscodeConfirm] = useState('');

  // Authenticator OTP enrollment state (Security tab)
  const [pendingTotpSecret, setPendingTotpSecret] = useState<string | null>(null);
  const [totpEnrollCode, setTotpEnrollCode] = useState('');
  const [totpCopied, setTotpCopied] = useState(false);

  // Reset unlock state immediately on unmount so reopening always asks again
  useEffect(() => {
    return () => {
      setUnlocked(false);
      setBiometricVerifiedThisOpen(false);
      setBiometricVerifiedMethod(null);
      setGatePasscode('');
      setSetupFingerprintId(null);
      setSetupFaceId(null);
      setForgotMode(false);
      setRecoveryVerified(false);
      setOtpInput('');
      setResetPasscode('');
      setResetPasscodeConfirm('');
      setPendingTotpSecret(null);
    };
  }, []);

  useEffect(() => {
    void isPlatformBiometricAvailable().then(setBiometricAvailable);
  }, []);

  useEffect(() => {
    if (!isAuthorizedAdmin) {
      setUnlocked(false);
      setSecurityDoc(null);
      setBiometricVerifiedThisOpen(false);
      return;
    }
    let active = true;
    setSecurityLoading(true);
    setUnlocked(false);
    setBiometricVerifiedThisOpen(false);
    setBiometricBlockedFallback(false);
    setLockMessage(null);
    getDoc(doc(db, 'adminSecurity', 'main'))
      .then((snap) => {
        if (!active) return;
        if (snap.exists()) {
          setSecurityDoc(snap.data() as AdminSecurityDoc);
        } else {
          setSecurityDoc(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setLockMessage('Unable to verify admin security settings right now.');
      })
      .finally(() => {
        if (active) setSecurityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthorizedAdmin, user?.uid]);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 4200);
  };

  const loadEnquiries = async () => {
    if (!isAuthorizedAdmin || !unlocked) return;
    try {
      const q = query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(60));
      const snap = await getDocs(q);
      const rows: EnquiryRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<EnquiryRecord, 'id'>),
      }));
      setEnquiries(rows);
      setEnquiriesLoaded(true);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'enquiries');
      } catch {
        flash('err', 'Unable to load enquiries right now.');
      }
    }
  };

  useEffect(() => {
    if (isAuthorizedAdmin && unlocked && !enquiriesLoaded) {
      void loadEnquiries();
    }
  }, [isAuthorizedAdmin, unlocked, enquiriesLoaded]);

  const handleSignIn = async () => {
    setLockMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setLockMessage(error instanceof Error ? error.message : 'Sign-in cancelled.');
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLockMessage(null);
    setSecurityBusy(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setLockMessage('Email/Password sign-in is disabled in Firebase Console. Use Google Sign-In above.');
      } else {
        setLockMessage('Invalid email or password, or sign in with Google above.');
      }
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleSignOut = async () => {
    setUnlocked(false);
    setBiometricVerifiedThisOpen(false);
    setGatePasscode('');
    await signOut(auth);
  };

  const handleLockPanel = () => {
    setUnlocked(false);
    setBiometricVerifiedThisOpen(false);
    setBiometricVerifiedMethod(null);
    setBiometricBlockedFallback(false);
    setGatePasscode('');
    setForgotMode(false);
    setRecoveryVerified(false);
    setOtpInput('');
    setResetPasscode('');
    setResetPasscodeConfirm('');
    setLockMessage(null);
    setLockNoticeKind('err');
  };

  const buildSecurityPayload = (
    base: AdminSecurityDoc,
    overrides: Partial<AdminSecurityDoc> = {}
  ): Record<string, unknown> => {
    const merged: AdminSecurityDoc = { ...base, ...overrides };
    const payload: Record<string, unknown> = {
      passcodeHash: merged.passcodeHash,
      passcodeSalt: merged.passcodeSalt,
      passcodeIterations: merged.passcodeIterations,
      biometricEnabled: Boolean(
        merged.biometricEnabled ||
          merged.biometricFingerprintCredentialId ||
          merged.biometricFaceCredentialId ||
          merged.biometricCredentialId
      ),
      totpEnabled: Boolean(merged.totpEnabled),
      updatedAt: serverTimestamp(),
    };
    if (merged.biometricCredentialId) payload.biometricCredentialId = merged.biometricCredentialId;
    if (merged.biometricFingerprintCredentialId) {
      payload.biometricFingerprintCredentialId = merged.biometricFingerprintCredentialId;
    }
    if (merged.biometricFaceCredentialId) {
      payload.biometricFaceCredentialId = merged.biometricFaceCredentialId;
    }
    if (merged.totpSecret) payload.totpSecret = merged.totpSecret;
    return payload;
  };

  const handleSendPasswordResetEmail = async () => {
    setLockMessage(null);
    setLockNoticeKind('err');
    setSecurityBusy(true);
    try {
      await sendPasswordResetEmail(auth, ADMIN_EMAIL);
      setLockNoticeKind('ok');
      setLockMessage(
        `A password reset link has been sent to ${ADMIN_EMAIL}. Check your inbox (and Spam/Promotions folder) to reset your login password.`
      );
    } catch {
      setLockNoticeKind('err');
      setLockMessage(
        `Could not send reset email right now. You can sign in directly with Google (${ADMIN_EMAIL}) instead.`
      );
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleVerifyRecoveryOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityDoc?.totpSecret) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    const now = Date.now();
    if (otpCooldownUntil > now) {
      const secs = Math.ceil((otpCooldownUntil - now) / 1000);
      setLockMessage(`Too many incorrect codes. Please wait ${secs}s before trying again.`);
      return;
    }
    const clean = otpInput.replace(/\D/g, '');
    if (clean.length !== 6) {
      setLockMessage('Please enter the 6-digit OTP code from your Authenticator app.');
      return;
    }
    setSecurityBusy(true);
    try {
      const valid = await verifyTotpCode(securityDoc.totpSecret, clean, 1);
      if (!valid) {
        const nextFails = otpFailedCount + 1;
        setOtpFailedCount(nextFails);
        if (nextFails >= 5) {
          setOtpCooldownUntil(Date.now() + 30_000);
          setOtpFailedCount(0);
          setLockMessage('Too many incorrect OTP attempts. Please wait 30 seconds before trying again.');
        } else {
          setLockMessage('Invalid 6-digit OTP code. Wait for the next code in your Authenticator app and retry.');
        }
        return;
      }
      setOtpFailedCount(0);
      setOtpInput('');
      setRecoveryVerified(true);
      setLockNoticeKind('ok');
      setLockMessage('6-digit OTP verified. Enter your new Admin Password below.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleFreshGoogleRecovery = async () => {
    if (!auth.currentUser) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    setSecurityBusy(true);
    try {
      const freshProvider = new GoogleAuthProvider();
      freshProvider.setCustomParameters({
        prompt: 'select_account',
        login_hint: ADMIN_EMAIL,
      });
      const result = await reauthenticateWithPopup(auth.currentUser, freshProvider);
      if (
        result.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase() ||
        !result.user.emailVerified
      ) {
        setLockMessage(`Verification must be completed with verified ${ADMIN_EMAIL}.`);
        return;
      }
      setRecoveryVerified(true);
      setLockNoticeKind('ok');
      setLockMessage(`Owner identity re-verified via Google (${ADMIN_EMAIL}). Set your new Admin Password below.`);
    } catch {
      setLockMessage('Google re-verification was cancelled or blocked. Please retry.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityDoc || !recoveryVerified) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    if (resetPasscode.length < 6) {
      setLockMessage('New Admin Password must be at least 6 characters.');
      return;
    }
    if (resetPasscode !== resetPasscodeConfirm) {
      setLockMessage('Password confirmation does not match.');
      return;
    }
    setSecurityBusy(true);
    try {
      const saltHex = generateSaltHex();
      const hashHex = await hashPasscode(resetPasscode, saltHex, PBKDF2_ITERATIONS);
      const nextDoc = buildSecurityPayload(securityDoc, {
        passcodeHash: hashHex,
        passcodeSalt: saltHex,
        passcodeIterations: PBKDF2_ITERATIONS,
      });
      await setDoc(doc(db, 'adminSecurity', 'main'), nextDoc);
      setSecurityDoc((prev) =>
        prev
          ? {
              ...prev,
              passcodeHash: hashHex,
              passcodeSalt: saltHex,
              passcodeIterations: PBKDF2_ITERATIONS,
            }
          : prev
      );
      setResetPasscode('');
      setResetPasscodeConfirm('');
      setForgotMode(false);
      setRecoveryVerified(false);
      setGatePasscode('');
      setUnlocked(true);
    } catch {
      setLockMessage('Could not save the new Admin Password. Please try again.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleStartTotpEnrollment = () => {
    setPendingTotpSecret(generateTotpSecret(20));
    setTotpEnrollCode('');
    setTotpCopied(false);
  };

  const handleCopyTotpSecret = async () => {
    if (!pendingTotpSecret) return;
    try {
      await navigator.clipboard.writeText(pendingTotpSecret);
      setTotpCopied(true);
      window.setTimeout(() => setTotpCopied(false), 2400);
    } catch {
      flash('err', 'Could not copy automatically. Please select and copy the key manually.');
    }
  };

  const handleConfirmTotpEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityDoc || !pendingTotpSecret) return;
    const clean = totpEnrollCode.replace(/\D/g, '');
    if (clean.length !== 6) {
      flash('err', 'Enter the 6-digit code shown in your Authenticator app to confirm.');
      return;
    }
    setSecurityBusy(true);
    try {
      const valid = await verifyTotpCode(pendingTotpSecret, clean, 1);
      if (!valid) {
        flash('err', 'That 6-digit code did not match. Double-check the secret key and current time.');
        return;
      }
      const nextDoc = buildSecurityPayload(securityDoc, {
        totpEnabled: true,
        totpSecret: pendingTotpSecret,
      });
      await setDoc(doc(db, 'adminSecurity', 'main'), nextDoc);
      setSecurityDoc((prev) =>
        prev ? { ...prev, totpEnabled: true, totpSecret: pendingTotpSecret } : prev
      );
      setPendingTotpSecret(null);
      setTotpEnrollCode('');
      flash('ok', 'Authenticator 6-digit OTP recovery is now active for Forgot Password resets.');
    } catch {
      flash('err', 'Could not save Authenticator OTP settings.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleRegisterSetupBiometric = async () => {
    if (!isAuthorizedAdmin || !user?.email) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    setSecurityBusy(true);
    try {
      const res = await registerDeviceBiometric(user.email, 'fingerprint');
      if (!res.ok || !res.credentialId) {
        if (res.blockedByContext) setSetupBiometricBlocked(true);
        setLockMessage(res.error || 'Could not register Fingerprint.');
        return;
      }
      setSetupBiometricBlocked(false);
      setSetupFingerprintId(res.credentialId);
      setLockNoticeKind('ok');
      setLockMessage('Fingerprint registered! Click Complete Setup & Unlock below.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleSetupSecurity = async (e: React.FormEvent, allowWithoutBiometrics = false) => {
    e.preventDefault();
    if (!isAuthorizedAdmin || !user?.email) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    if (setupPasscode.length < 6) {
      setLockMessage('Admin password must be at least 6 characters.');
      return;
    }
    if (setupPasscode !== setupConfirm) {
      setLockMessage('Password confirmation does not match.');
      return;
    }
    if (!allowWithoutBiometrics && !setupFingerprintId) {
      setLockMessage('Please register your Fingerprint to complete first-time setup.');
      return;
    }

    setSecurityBusy(true);
    try {
      const saltHex = generateSaltHex();
      const hashHex = await hashPasscode(setupPasscode, saltHex, PBKDF2_ITERATIONS);
      const bioEnabled = Boolean(setupFingerprintId);
      const payload: Record<string, unknown> = {
        passcodeHash: hashHex,
        passcodeSalt: saltHex,
        passcodeIterations: PBKDF2_ITERATIONS,
        biometricEnabled: bioEnabled,
        updatedAt: serverTimestamp(),
      };
      if (setupFingerprintId) {
        payload.biometricFingerprintCredentialId = setupFingerprintId;
        payload.biometricCredentialId = setupFingerprintId;
      }

      await setDoc(doc(db, 'adminSecurity', 'main'), payload);
      setSecurityDoc({
        passcodeHash: hashHex,
        passcodeSalt: saltHex,
        passcodeIterations: PBKDF2_ITERATIONS,
        biometricEnabled: bioEnabled,
        biometricCredentialId: setupFingerprintId || undefined,
        biometricFingerprintCredentialId: setupFingerprintId || undefined,
      });
      setSetupPasscode('');
      setSetupConfirm('');
      setSetupFingerprintId(null);
      setSetupFaceId(null);
      setSetupBiometricBlocked(false);
      setUnlocked(true);
    } catch {
      setLockMessage('Could not save admin security settings. Please try again.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const hasAnyEnrolledBiometric = (docData: AdminSecurityDoc | null): boolean =>
    Boolean(
      docData?.biometricEnabled &&
        (docData.biometricFingerprintCredentialId ||
          docData.biometricCredentialId ||
          docData.biometricFaceCredentialId)
    );

  const handleVerifyBiometricGate = async () => {
    if (!securityDoc) return;
    const candidateIds = Array.from(
      new Set(
        [
          securityDoc.biometricFingerprintCredentialId,
          securityDoc.biometricCredentialId,
          securityDoc.biometricFaceCredentialId,
        ].filter((id): id is string => Boolean(id))
      )
    );
    if (candidateIds.length === 0) return;

    setLockMessage(null);
    setLockNoticeKind('err');
    setSecurityBusy(true);
    try {
      const res = await verifyDeviceBiometric(candidateIds, 'fingerprint');
      if (res.ok) {
        setBiometricVerifiedThisOpen(true);
        setBiometricVerifiedMethod('Fingerprint');
        setBiometricBlockedFallback(false);
        setGatePasscode('');
        setUnlocked(true);
      } else {
        setBiometricVerifiedThisOpen(false);
        setBiometricVerifiedMethod(null);
        if (res.blockedByContext) setBiometricBlockedFallback(true);
        setLockMessage(res.error || 'Fingerprint verification did not complete.');
      }
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleRegisterFingerprintFromGate = async () => {
    if (!securityDoc || !user?.email) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    if (!gatePasscode) {
      setLockMessage('Enter your Admin Password above first, then click Register Fingerprint to save it.');
      return;
    }
    setSecurityBusy(true);
    try {
      const valid = await verifyPasscode(
        gatePasscode,
        securityDoc.passcodeSalt,
        securityDoc.passcodeIterations,
        securityDoc.passcodeHash
      );
      if (!valid) {
        setLockMessage('Incorrect Admin Password. Enter your correct password to register Fingerprint.');
        return;
      }
      const res = await registerDeviceBiometric(user.email, 'fingerprint');
      if (!res.ok || !res.credentialId) {
        if (res.blockedByContext) setBiometricBlockedFallback(true);
        setLockMessage(res.error || 'Could not register Fingerprint.');
        return;
      }
      const patch: Partial<AdminSecurityDoc> = {
        biometricEnabled: true,
        biometricFingerprintCredentialId: res.credentialId,
        biometricCredentialId: res.credentialId,
      };
      await setDoc(doc(db, 'adminSecurity', 'main'), buildSecurityPayload(securityDoc, patch));
      setSecurityDoc((prev) => (prev ? { ...prev, ...patch } : prev));
      setBiometricVerifiedThisOpen(true);
      setBiometricVerifiedMethod('Fingerprint');
      setBiometricBlockedFallback(false);
      setGatePasscode('');
      setUnlocked(true);
    } catch {
      setLockMessage('Could not save Fingerprint passkey. Please try again.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityDoc) return;
    setLockMessage(null);
    setLockNoticeKind('err');
    if (!gatePasscode) {
      setLockMessage('Please enter your Admin Password, or use Fingerprint below.');
      return;
    }
    setSecurityBusy(true);
    try {
      const valid = await verifyPasscode(
        gatePasscode,
        securityDoc.passcodeSalt,
        securityDoc.passcodeIterations,
        securityDoc.passcodeHash
      );
      if (!valid) {
        setLockMessage('Incorrect Admin Password.');
        return;
      }
      setGatePasscode('');
      setUnlocked(true);
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityDoc) return;
    if (newPasscode.length < 6 || newPasscode !== newPasscodeConfirm) {
      flash('err', 'New password must be at least 6 characters and match confirmation.');
      return;
    }
    setSecurityBusy(true);
    try {
      const saltHex = generateSaltHex();
      const hashHex = await hashPasscode(newPasscode, saltHex, PBKDF2_ITERATIONS);
      await setDoc(
        doc(db, 'adminSecurity', 'main'),
        buildSecurityPayload(securityDoc, {
          passcodeHash: hashHex,
          passcodeSalt: saltHex,
          passcodeIterations: PBKDF2_ITERATIONS,
        })
      );
      setSecurityDoc((prev) =>
        prev
          ? {
              ...prev,
              passcodeHash: hashHex,
              passcodeSalt: saltHex,
              passcodeIterations: PBKDF2_ITERATIONS,
            }
          : prev
      );
      setNewPasscode('');
      setNewPasscodeConfirm('');
      flash('ok', 'Admin password updated.');
    } catch {
      flash('err', 'Could not update admin password.');
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleEnrollOrUpdateBiometric = async (kind: 'fingerprint' | 'face') => {
    if (!securityDoc || !user?.email) return;
    const label = kind === 'fingerprint' ? 'Fingerprint' : 'Face ID';
    setSecurityBusy(true);
    try {
      const res = await registerDeviceBiometric(user.email, kind);
      if (!res.ok || !res.credentialId) {
        flash('err', res.error || `Could not register ${label}.`);
        return;
      }
      const patch: Partial<AdminSecurityDoc> =
        kind === 'fingerprint'
          ? {
              biometricEnabled: true,
              biometricFingerprintCredentialId: res.credentialId,
              biometricCredentialId: securityDoc.biometricCredentialId || res.credentialId,
            }
          : {
              biometricEnabled: true,
              biometricFaceCredentialId: res.credentialId,
              biometricCredentialId: securityDoc.biometricCredentialId || res.credentialId,
            };
      await setDoc(doc(db, 'adminSecurity', 'main'), buildSecurityPayload(securityDoc, patch));
      setSecurityDoc((prev) => (prev ? { ...prev, ...patch } : prev));
      flash('ok', `${label} passkey registered for future admin unlocks.`);
    } catch {
      flash('err', `Could not save ${label} passkey.`);
    } finally {
      setSecurityBusy(false);
    }
  };

  const autoSyncedRef = useRef(false);

  const handleSyncDefaultCatalog = async (silent = false) => {
    if (!isAuthorizedAdmin) return;
    if (!silent) setBusy(true);
    try {
      // Categories batch
      const catBatch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        catBatch.set(
          doc(db, 'categories', cat.id),
          {
            name: cat.name,
            shortName: cat.shortName,
            description: cat.description,
            doorStyle: cat.doorStyle,
            sortOrder: cat.sortOrder,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      await catBatch.commit();

      // Default site settings with latest hero banner
      const nextHero =
        !settings.heroImageUrl ||
        settings.heroImageUrl === GENERATED_IMAGES.wholesaleShowcase ||
        settings.heroImageUrl === '/src/assets/images/wholesale_trade_showcase_1797954418666.jpg' ||
        settings.heroImageUrl === '/src/assets/images/hero_at_traders_banner_1798006428660.jpg' ||
        settings.heroImageUrl === '/src/assets/images/hero_at_traders_white_green_1798014189219.jpg' ||
        settings.heroImageUrl === '/src/assets/images/hero_at_traders_modern_flagship_1798038867794.jpg' ||
        settings.heroImageUrl === '/src/assets/images/hero_at_traders_modern_company_1798039323288.jpg' ||
        settings.heroImageUrl === '/assets/aistudio/file_000000008dec9211a6994ee63c778f15_35744c38.png'
          ? GENERATED_IMAGES.heroBanner
          : settings.heroImageUrl;

      await setDoc(
        doc(db, 'siteSettings', 'main'),
        {
          businessName: settings.businessName,
          tagline: settings.tagline,
          whatsappNumber: settings.whatsappNumber,
          whatsappNumber2: settings.whatsappNumber2 || '9894874140',
          whatsappNote: settings.whatsappNote,
          phone: settings.phone,
          phone2: settings.phone2 || '9894874140',
          email: settings.email,
          address:
            !settings.address ||
            settings.address.trim().toLowerCase() === 'to be provided' ||
            !settings.address.trim().startsWith('The Nilgiris, Gudalur - 643212')
              ? DEFAULT_SITE_SETTINGS.address
              : settings.address,
          mapUrl: '',
          heroHeadline: settings.heroHeadline,
          heroQuote: settings.heroQuote,
          heroImageUrl: nextHero,
          aboutStory: settings.aboutStory,
          aboutCommitment: settings.aboutCommitment,
          aboutProducts: settings.aboutProducts,
          aboutQuality: settings.aboutQuality,
          aboutVision: settings.aboutVision,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Products in chunks of 30 — preserve existing createdAt so Firestore update rules always pass
      const existingSnap = await getDocs(query(collection(db, 'products'), limit(150)));
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));

      for (let i = 0; i < SEED_PRODUCTS.length; i += 30) {
        const chunk = SEED_PRODUCTS.slice(i, i + 30);
        const batch = writeBatch(db);
        for (const p of chunk) {
          const payload: Record<string, unknown> = {
            name: p.name.slice(0, 120),
            slug: slugifyId(p.slug),
            categoryId: p.categoryId,
            shortDescription: p.shortDescription.slice(0, 280),
            description: (p.description || '').slice(0, 2000),
            imageUrl: p.imageUrl || '',
            artVariant: p.artVariant || 'wheat-golden',
            featured: Boolean(p.featured),
            featuredOrder: p.featuredOrder ?? 99,
            featuredBgTone: p.featuredBgTone || 'ivory',
            varieties: (p.varieties || []).slice(0, 20),
            packagingOptions: [...ALLOWED_BAG_OPTIONS],
            origin: (p.origin || '').slice(0, 200),
            originVerified: Boolean(p.originVerified),
            isNilgirisSpecial: Boolean(p.isNilgirisSpecial),
            inStock: Boolean(p.inStock),
            sortOrder: p.sortOrder ?? 100,
            updatedAt: serverTimestamp(),
          };
          if (existingIds.has(p.id)) {
            batch.update(doc(db, 'products', p.id), payload);
          } else {
            payload.createdAt = serverTimestamp();
            batch.set(doc(db, 'products', p.id), payload);
          }
        }
        await batch.commit();
      }

      await onRefreshStorefront();
      if (!silent) {
        flash('ok', `Synced ${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products, and site settings.`);
      } else {
        flash('ok', `Automatically synced all ${SEED_PRODUCTS.length} real product photos, grain details, and hero banner.`);
      }
    } catch (error) {
      if (!silent) {
        try {
          handleFirestoreError(error, OperationType.WRITE, 'products');
        } catch {
          flash('err', 'Failed to sync default catalog. Check admin permissions.');
        }
      }
    } finally {
      if (!silent) setBusy(false);
    }
  };

  // Automatically push the latest real photos, Grain Profile details & hero banner to Firestore once when verified admin unlocks
  useEffect(() => {
    if (!unlocked || !isAuthorizedAdmin || autoSyncedRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const [prodSnap, setSnap] = await Promise.all([
          getDocs(query(collection(db, 'products'), limit(150))),
          getDoc(doc(db, 'siteSettings', 'main')),
        ]);
        if (cancelled) return;
        const dbById = new Map(prodSnap.docs.map((d) => [d.id, d.data() as Partial<Product>]));
        const needsProductSync = SEED_PRODUCTS.some((seed) => {
          const cur = dbById.get(seed.id);
          if (!cur) return true;
          if ((cur.imageUrl || '') !== (seed.imageUrl || '')) return true;
          if ((cur.origin || '') !== (seed.origin || '')) return true;
          if (Boolean(cur.originVerified) !== Boolean(seed.originVerified)) return true;
          if (seed.description?.startsWith('Grain Profile:') && !cur.description?.startsWith('Grain Profile:')) {
            return true;
          }
          return false;
        });
        const curHero = setSnap.exists() ? String((setSnap.data() as Partial<SiteSettings>).heroImageUrl || '') : '';
        const curAddress = setSnap.exists() ? String((setSnap.data() as Partial<SiteSettings>).address || '') : '';
        const needsHeroSync = curHero !== GENERATED_IMAGES.heroBanner;
        const needsAddressSync =
          !curAddress ||
          curAddress.trim().toLowerCase() === 'to be provided' ||
          !curAddress.trim().startsWith('The Nilgiris, Gudalur - 643212');
        if (needsProductSync || needsHeroSync || needsAddressSync) {
          autoSyncedRef.current = true;
          await handleSyncDefaultCatalog(true);
        } else {
          autoSyncedRef.current = true;
        }
      } catch {
        // Leave manual Sync Default Catalog button available as fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [unlocked, isAuthorizedAdmin]);

  const openNewProduct = () => {
    setIsNewProduct(true);
    setEditingProduct({
      id: '',
      name: '',
      slug: '',
      categoryId: categories[0]?.id || 'millets-grains',
      shortDescription: '',
      description: '',
      imageUrl: '',
      artVariant: 'wheat-golden',
      featured: false,
      featuredOrder: 99,
      featuredBgTone: 'ivory',
      origin: '',
      originVerified: false,
      isNilgirisSpecial: false,
      inStock: true,
      sortOrder: products.length + 1,
    });
    setVarietiesText('Standard Grade');
    setPackagingText('30 kg Bag, 50 kg Bag');
  };

  const openEditProduct = (p: Product) => {
    setIsNewProduct(false);
    setEditingProduct({ ...p });
    setVarietiesText((p.varieties || []).join(', '));
    setPackagingText(ALLOWED_BAG_OPTIONS.join(', '));
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct?.name?.trim() || !editingProduct.shortDescription?.trim()) {
      flash('err', 'Product name and short description are required.');
      return;
    }
    setBusy(true);
    const id = isNewProduct
      ? slugifyId(editingProduct.id || editingProduct.name)
      : slugifyId(editingProduct.id || editingProduct.name);

    const varieties = varietiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    const packagingOptions = [...ALLOWED_BAG_OPTIONS];

    const payload = {
      name: editingProduct.name.trim().slice(0, 120),
      slug: slugifyId(editingProduct.slug || editingProduct.name),
      categoryId: editingProduct.categoryId || 'millets-grains',
      shortDescription: editingProduct.shortDescription.trim().slice(0, 280),
      description: (editingProduct.description || '').trim().slice(0, 2000),
      imageUrl: (editingProduct.imageUrl || '').trim().slice(0, 2000),
      artVariant: editingProduct.artVariant || 'wheat-golden',
      featured: Boolean(editingProduct.featured),
      featuredOrder: Number(editingProduct.featuredOrder ?? 99),
      featuredBgTone: editingProduct.featuredBgTone || 'ivory',
      varieties,
      packagingOptions,
      origin: (editingProduct.origin || '').trim().slice(0, 200),
      originVerified: Boolean(editingProduct.originVerified),
      isNilgirisSpecial: Boolean(editingProduct.isNilgirisSpecial),
      inStock: editingProduct.inStock !== false,
      sortOrder: Number(editingProduct.sortOrder ?? 100),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(
        doc(db, 'products', id),
        isNewProduct ? { ...payload, createdAt: serverTimestamp() } : payload,
        { merge: !isNewProduct }
      );
      setEditingProduct(null);
      await onRefreshStorefront();
      flash('ok', `Saved "${payload.name}" to catalog.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
      } catch {
        flash('err', 'Could not save product. Ensure valid image URL and fields.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFeatured = async (p: Product) => {
    setBusy(true);
    try {
      await setDoc(
        doc(db, 'products', p.id),
        {
          name: p.name.slice(0, 120),
          slug: slugifyId(p.slug || p.id),
          categoryId: p.categoryId,
          shortDescription: p.shortDescription.slice(0, 280),
          description: (p.description || '').slice(0, 2000),
          imageUrl: p.imageUrl || '',
          artVariant: p.artVariant || 'wheat-golden',
          featured: !p.featured,
          featuredOrder: !p.featured ? 7 : 99,
          featuredBgTone: p.featuredBgTone || 'ivory',
          varieties: (p.varieties || []).slice(0, 20),
          packagingOptions: [...ALLOWED_BAG_OPTIONS],
          origin: (p.origin || '').slice(0, 200),
          originVerified: Boolean(p.originVerified),
          isNilgirisSpecial: Boolean(p.isNilgirisSpecial),
          inStock: Boolean(p.inStock),
          sortOrder: p.sortOrder ?? 100,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await onRefreshStorefront();
      flash('ok', `${p.name} ${!p.featured ? 'marked as featured' : 'removed from featured'}.`);
    } catch {
      flash('err', 'Failed to update featured flag.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" from the database?`)) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'products', p.id));
      await onRefreshStorefront();
      flash('ok', `Deleted "${p.name}".`);
    } catch {
      flash('err', 'Could not delete product.');
    } finally {
      setBusy(false);
    }
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory?.name?.trim() || !editingCategory.shortName?.trim()) {
      flash('err', 'Category name and short name are required.');
      return;
    }
    setBusy(true);
    const id = isNewCategory
      ? slugifyId(editingCategory.id || editingCategory.name)
      : slugifyId(editingCategory.id || editingCategory.name);
    try {
      await setDoc(doc(db, 'categories', id), {
        name: editingCategory.name.trim().slice(0, 120),
        shortName: editingCategory.shortName.trim().slice(0, 60),
        description: (editingCategory.description || '').trim().slice(0, 400),
        doorStyle: editingCategory.doorStyle || 'sage-gold',
        sortOrder: Number(editingCategory.sortOrder ?? categories.length + 1),
        updatedAt: serverTimestamp(),
      });
      setEditingCategory(null);
      await onRefreshStorefront();
      flash('ok', `Saved category "${editingCategory.name}".`);
    } catch {
      flash('err', 'Could not save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (c: Category) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'categories', c.id));
      await onRefreshStorefront();
      flash('ok', `Deleted category "${c.name}".`);
    } catch {
      flash('err', 'Could not delete category.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'main'), {
        businessName: draftSettings.businessName.trim().slice(0, 120) || 'AT TRADERS',
        tagline: draftSettings.tagline.trim().slice(0, 200),
        whatsappNumber: draftSettings.whatsappNumber.trim().slice(0, 24) || '8903554140',
        whatsappNumber2: (draftSettings.whatsappNumber2 || '').trim().slice(0, 24),
        whatsappNote: draftSettings.whatsappNote.trim().slice(0, 240),
        phone: draftSettings.phone.trim().slice(0, 40),
        phone2: (draftSettings.phone2 || '').trim().slice(0, 40),
        email: draftSettings.email.trim().slice(0, 160),
        address: draftSettings.address.trim().slice(0, 400),
        mapUrl: '',
        heroHeadline: draftSettings.heroHeadline.trim().slice(0, 160),
        heroQuote: draftSettings.heroQuote.trim().slice(0, 280),
        heroImageUrl: draftSettings.heroImageUrl.trim().slice(0, 2000),
        aboutStory: draftSettings.aboutStory.trim().slice(0, 2000),
        aboutCommitment: draftSettings.aboutCommitment.trim().slice(0, 2000),
        aboutProducts: draftSettings.aboutProducts.trim().slice(0, 2000),
        aboutQuality: draftSettings.aboutQuality.trim().slice(0, 2000),
        aboutVision: draftSettings.aboutVision.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      });
      await onRefreshStorefront();
      flash('ok', 'Storefront settings updated and live.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
      } catch {
        flash('err', 'Could not save settings.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEnquiryStatus = async (enq: EnquiryRecord, status: 'new' | 'contacted' | 'closed') => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'enquiries', enq.id), { status });
      setEnquiries((prev) => prev.map((row) => (row.id === enq.id ? { ...row, status } : row)));
      flash('ok', `Marked enquiry as ${status}.`);
    } catch {
      flash('err', 'Could not update enquiry status (closed enquiries remain locked).');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEnquiry = async (enq: EnquiryRecord) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'enquiries', enq.id));
      setEnquiries((prev) => prev.filter((row) => row.id !== enq.id));
      setConfirmDeleteEnquiryId(null);
      flash('ok', 'Enquiry deleted permanently.');
    } catch {
      flash('err', 'Could not delete enquiry. Please verify admin permissions and try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pleat-ivory">
        <p className="font-serif text-2xl text-[#531420]">Verifying session...</p>
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-[75vh] pleat-ivory py-16 px-4">
        <div className="mx-auto max-w-lg border border-[#b89036]/45 bg-[#fcfaf6] p-8 sm:p-10 text-center shadow-[0_20px_60px_rgba(44,9,16,0.1)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#b89036]/50 bg-[#531420] text-[#ead395]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-[#531420]">
            AT TRADERS Admin Portal
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4f483d]">
            Restricted exclusively to <strong className="text-[#531420]">{ADMIN_EMAIL}</strong>. Sign in with the verified admin account, then unlock with your Admin Password or Fingerprint.
          </p>

          {user && !isAuthorizedAdmin && (
            <p className="mt-4 border border-[#7c2435]/40 bg-[#f9f0f2] px-4 py-2.5 text-xs text-[#531420]">
              Signed in as {user.email}. Only {ADMIN_EMAIL} (verified) can access the admin panel.
            </p>
          )}

          {lockMessage && (
            <p
              className={`mt-4 border px-4 py-2.5 text-xs ${
                lockNoticeKind === 'ok'
                  ? 'border-[#3a4f35]/40 bg-[#e9efe6] text-[#293825]'
                  : 'border-[#7c2435]/40 bg-[#f9f0f2] text-[#531420]'
              }`}
            >
              {lockMessage}
            </p>
          )}

          <div className="mt-7 flex flex-col gap-3">
            <SqueezeButton type="button" variant="burgundy" onClick={handleSignIn} disabled={securityBusy}>
              Sign in with Google ({ADMIN_EMAIL})
            </SqueezeButton>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-[#b89036]/25" />
              <span className="px-3 text-[10px] font-semibold tracking-[0.14em] text-[#73685a] uppercase">
                Or Email &amp; Password
              </span>
              <div className="flex-1 border-t border-[#b89036]/25" />
            </div>

            <form onSubmit={handleEmailSignIn} className="space-y-3 text-left">
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={ADMIN_EMAIL}
                className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2.5 text-sm text-[#26231e] focus:border-[#531420] focus:outline-none"
              />
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Account password"
                className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2.5 text-sm text-[#26231e] focus:border-[#531420] focus:outline-none"
              />
              <SqueezeButton type="submit" variant="sage" disabled={securityBusy} className="w-full">
                <span>Sign In</span>
              </SqueezeButton>
              <div className="text-right">
                <button
                  type="button"
                  disabled={securityBusy}
                  onClick={() => void handleSendPasswordResetEmail()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#531420] underline hover:text-[#3a4f35]"
                >
                  <Mail className="h-3 w-3" />
                  <span>Forgot password? Send reset link to {ADMIN_EMAIL}</span>
                </button>
              </div>
            </form>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="text-xs underline text-[#5c5346] hover:text-[#531420]"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="mt-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#496342] uppercase"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (securityLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pleat-ivory">
        <p className="font-serif text-2xl text-[#531420]">Checking admin security lock...</p>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-[75vh] pleat-ivory py-16 px-4">
        <div className="mx-auto max-w-lg border border-[#b89036]/50 bg-[#fcfaf6] p-8 sm:p-10 shadow-[0_24px_70px_rgba(44,9,16,0.12)]">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#b89036]/60 bg-[#0c2b22] text-[#ead395]">
              {securityDoc ? <Fingerprint className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}
            </div>
            <p className="mt-4 text-[11px] font-semibold tracking-[0.18em] text-[#3c554e] uppercase">
              Verified Admin: {user.email}
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#531420]">
              {securityDoc ? 'Unlock Admin Panel' : 'Set Up Admin Lock'}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#4f483d]">
              {securityDoc
                ? 'Unlock with either your Admin Password or your registered Fingerprint.'
                : 'First-time setup: create your Admin Password and register your Fingerprint. Every login after that only needs Password or Fingerprint.'}
            </p>
          </div>

          {lockMessage && (
            <p
              className={`mt-4 border px-4 py-2.5 text-xs ${
                lockNoticeKind === 'ok'
                  ? 'border-[#3a4f35]/40 bg-[#e9efe6] text-[#293825]'
                  : 'border-[#7c2435]/40 bg-[#f9f0f2] text-[#531420]'
              }`}
            >
              {lockMessage}
            </p>
          )}

          {!securityDoc ? (
            <form onSubmit={(e) => handleSetupSecurity(e, false)} className="mt-6 space-y-4">
              <div>
                <label className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                  Step 1 · Create Admin Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={setupPasscode}
                  onChange={(e) => setSetupPasscode(e.target.value)}
                  className="mt-1 w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3 py-2.5 text-sm focus:border-[#531420] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                  Confirm Admin Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  className="mt-1 w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3 py-2.5 text-sm focus:border-[#531420] focus:outline-none"
                />
              </div>

              {/* Step 2: Register Fingerprint */}
              <div className="space-y-3 border border-[#3c554e]/30 bg-[#edf3ed] p-4">
                <p className="text-[11px] font-semibold tracking-[0.1em] text-[#0c2b22] uppercase">
                  Step 2 · Register Fingerprint
                </p>

                <button
                  type="button"
                  disabled={securityBusy}
                  onClick={() => void handleRegisterSetupBiometric()}
                  className={`flex w-full items-center justify-center gap-2 rounded-full border px-4 py-3 text-xs font-semibold transition-colors ${
                    setupFingerprintId
                      ? 'border-[#2e5232] bg-[#dfece0] text-[#1e4222]'
                      : 'border-[#3c554e]/40 bg-[#fcfaf6] text-[#0c2b22] hover:bg-[#e3ece4]'
                  }`}
                >
                  {setupFingerprintId ? (
                    <ShieldCheck className="h-5 w-5 text-[#2e5232]" />
                  ) : (
                    <Fingerprint className="h-5 w-5 text-[#3c554e]" />
                  )}
                  <span>{setupFingerprintId ? 'Fingerprint Registered' : 'Register Fingerprint'}</span>
                </button>

                <p className="text-[11px] leading-relaxed text-[#4f483d]">
                  Works on <strong>laptops &amp; phones</strong> via <strong>Windows Hello / Touch ID / Fingerprint</strong>, or choose <strong>&ldquo;Use a phone or tablet&rdquo;</strong> in the prompt to verify via QR code.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <SqueezeButton
                  type="submit"
                  variant="burgundy"
                  disabled={securityBusy}
                  className="w-full"
                >
                  <ShieldCheck className="h-4 w-4 text-[#ead395]" />
                  <span>Complete Setup &amp; Unlock</span>
                </SqueezeButton>

                {setupBiometricBlocked && safeStandaloneUrl && (
                  <a
                    href={safeStandaloneUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#3c554e]/45 bg-[#edf3ed] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#0c2b22] uppercase hover:bg-[#dfece0]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open in New Tab to Register Both</span>
                  </a>
                )}

                {setupBiometricBlocked && (
                  <button
                    type="button"
                    disabled={securityBusy}
                    onClick={(e) => handleSetupSecurity(e, true)}
                    className="w-full rounded-full border border-[#531420]/35 px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#531420] uppercase hover:bg-[#f2ece0]"
                  >
                    Save Password Only (Register Biometrics on Supported Tab)
                  </button>
                )}
              </div>

              {isInPreviewFrame && !setupBiometricBlocked && (
                <div className="flex flex-col items-center gap-1.5 text-center text-[11px] text-[#73685a]">
                  <p>
                    On a laptop inside this preview window? If your browser blocks the prompt, open the app in a full tab.
                  </p>
                  {safeStandaloneUrl && (
                    <a
                      href={safeStandaloneUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#3c554e] underline hover:text-[#531420]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Open in New Tab</span>
                    </a>
                  )}
                </div>
              )}
            </form>
          ) : forgotMode ? (
            <div className="mt-6 space-y-5">
              {!recoveryVerified ? (
                <>
                  <div className="border border-[#b89036]/35 bg-[#f8f5ee] p-4 text-xs leading-relaxed text-[#4f483d]">
                    <p className="font-semibold text-[#531420]">
                      Owner Password Recovery ({ADMIN_EMAIL})
                    </p>
                    <p className="mt-1">
                      Verify ownership using your live <strong>6-digit Authenticator OTP</strong> (if enabled) or <strong>fresh Google sign-in verification</strong> (uses Google&apos;s real 2-Step Verification / OTP) to reset your forgotten Admin Password.
                    </p>
                  </div>

                  {securityDoc.totpEnabled && securityDoc.totpSecret && (
                    <form onSubmit={handleVerifyRecoveryOtp} className="space-y-3 border border-[#3c554e]/30 bg-[#edf3ed] p-4">
                      <label className="block text-[11px] font-semibold tracking-[0.1em] text-[#0c2b22] uppercase">
                        Option 1 · 6-Digit Authenticator OTP
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="one-time-code"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full border border-[#3c554e]/40 bg-[#fcfaf6] px-3 py-2.5 text-center font-mono text-lg font-semibold tracking-[0.35em] text-[#0c2b22] focus:border-[#531420] focus:outline-none"
                      />
                      <SqueezeButton type="submit" variant="sage" disabled={securityBusy} className="w-full">
                        <Smartphone className="h-4 w-4 text-[#ead395]" />
                        <span>Verify 6-Digit OTP</span>
                      </SqueezeButton>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                      {securityDoc.totpEnabled && securityDoc.totpSecret
                        ? 'Option 2 · Fresh Google Owner Verification'
                        : 'Fresh Google Owner Verification'}
                    </p>
                    <SqueezeButton
                      type="button"
                      variant="gold"
                      disabled={securityBusy}
                      onClick={() => void handleFreshGoogleRecovery()}
                      className="w-full"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Verify via Google ({ADMIN_EMAIL})</span>
                    </SqueezeButton>
                  </div>

                  <div className="border-t border-[#b89036]/20 pt-3 text-center">
                    <button
                      type="button"
                      disabled={securityBusy}
                      onClick={() => void handleSendPasswordResetEmail()}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#531420] underline hover:text-[#3a4f35]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Also send account reset link to {ADMIN_EMAIL}</span>
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleCompletePasswordReset} className="space-y-4">
                  <div>
                    <label className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                      New Admin Password (min 6 characters)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={resetPasscode}
                      onChange={(e) => setResetPasscode(e.target.value)}
                      className="mt-1 w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3 py-2.5 text-sm focus:border-[#531420] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                      Confirm New Admin Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={resetPasscodeConfirm}
                      onChange={(e) => setResetPasscodeConfirm(e.target.value)}
                      className="mt-1 w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3 py-2.5 text-sm focus:border-[#531420] focus:outline-none"
                    />
                  </div>
                  <SqueezeButton type="submit" variant="burgundy" disabled={securityBusy} className="w-full">
                    <KeyRound className="h-4 w-4 text-[#ead395]" />
                    <span>Save New Password &amp; Unlock</span>
                  </SqueezeButton>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setRecoveryVerified(false);
                  setOtpInput('');
                  setResetPasscode('');
                  setResetPasscodeConfirm('');
                  setLockMessage(null);
                  setLockNoticeKind('err');
                }}
                className="w-full text-center text-xs font-medium text-[#496342] underline hover:text-[#531420]"
              >
                Back to Admin Password Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold tracking-[0.1em] text-[#3c554e] uppercase">
                    Admin Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setRecoveryVerified(false);
                      setLockMessage(null);
                      setLockNoticeKind('err');
                    }}
                    className="text-[11px] font-semibold text-[#531420] underline hover:text-[#3a4f35]"
                  >
                    Forgot password? (OTP)
                  </button>
                </div>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={gatePasscode}
                  onChange={(e) => setGatePasscode(e.target.value)}
                  placeholder="Enter your admin password"
                  className="mt-1 w-full border border-[#b89036]/45 bg-[#f8f5ee] px-3 py-2.5 text-sm focus:border-[#531420] focus:outline-none"
                />
              </div>

              <SqueezeButton
                type="submit"
                variant="burgundy"
                disabled={securityBusy}
                className="w-full"
              >
                <Lock className="h-4 w-4 text-[#ead395]" />
                <span>Unlock with Password</span>
              </SqueezeButton>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[#b89036]/25" />
                <span className="px-3 text-[10px] font-semibold tracking-[0.14em] text-[#73685a] uppercase">
                  Or
                </span>
                <div className="flex-1 border-t border-[#b89036]/25" />
              </div>

              {hasAnyEnrolledBiometric(securityDoc) ? (
                <SqueezeButton
                  type="button"
                  variant="sage"
                  disabled={securityBusy}
                  onClick={() => void handleVerifyBiometricGate()}
                  className="w-full"
                >
                  <Fingerprint className="h-4 w-4 text-[#ead395]" />
                  <span>Unlock with Fingerprint</span>
                </SqueezeButton>
              ) : (
                <div className="space-y-2">
                  <SqueezeButton
                    type="button"
                    variant="sage"
                    disabled={securityBusy}
                    onClick={() => void handleRegisterFingerprintFromGate()}
                    className="w-full"
                  >
                    <Fingerprint className="h-4 w-4 text-[#ead395]" />
                    <span>Register Fingerprint &amp; Unlock</span>
                  </SqueezeButton>
                  <p className="text-center text-[11px] leading-relaxed text-[#4f483d]">
                    Fingerprint not added yet. Type your Admin Password above once, then click <strong>Register Fingerprint &amp; Unlock</strong> to enable it on this laptop or phone.
                  </p>
                </div>
              )}

              {biometricBlockedFallback && safeStandaloneUrl && (
                <a
                  href={safeStandaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#3c554e]/45 bg-[#edf3ed] px-4 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#0c2b22] uppercase hover:bg-[#dfece0]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open in New Tab for Fingerprint</span>
                </a>
              )}
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#b89036]/20 pt-4 text-xs">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="inline-flex items-center gap-1.5 font-medium text-[#496342]"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="underline text-[#5c5346] hover:text-[#531420]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pleat-ivory pb-20">
      {/* Top Admin Header */}
      <section className="pleat-burgundy border-b border-[#b89036]/45 text-[#f8f5ee]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#ead395] uppercase">
              Secure Management Console
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#fcfaf6] sm:text-4xl">
              AT TRADERS Admin Dashboard
            </h1>
            <p className="mt-1 text-xs text-[#f2ece0]/80">
              Signed in as {user.email}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SqueezeButton
              type="button"
              variant="gold"
              disabled={busy}
              onClick={() => void handleSyncDefaultCatalog(false)}
            >
              <Database className="h-3.5 w-3.5" />
              <span>Sync Default Catalog</span>
            </SqueezeButton>

            <button
              type="button"
              onClick={handleLockPanel}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ead395]/60 bg-[#0c2b22] px-4 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#ead395] uppercase hover:bg-[#164235]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Lock Panel</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="rounded-full border border-[#ead395]/50 px-4 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#f8f5ee] uppercase hover:bg-[#531420]"
            >
              View Storefront
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#f8f5ee]/30 px-4 py-2.5 text-xs font-medium text-[#f8f5ee]/90 hover:bg-[#2c0910]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {notice && (
          <div
            className={`mb-6 border px-4 py-3 text-sm ${
              notice.kind === 'ok'
                ? 'border-[#3a4f35]/40 bg-[#e9efe6] text-[#293825]'
                : 'border-[#7c2435]/40 bg-[#f9f0f2] text-[#531420]'
            }`}
          >
            {notice.text}
          </div>
        )}

        <SlidingTabs
          tabs={[
            { id: 'products', label: 'Products', count: products.length },
            { id: 'categories', label: 'Categories', count: categories.length },
            { id: 'settings', label: 'Banners, Contact & About' },
            { id: 'enquiries', label: 'Enquiries', count: enquiriesLoaded ? enquiries.length : undefined },
            { id: 'security', label: 'Security & Biometric' },
          ]}
          activeId={activeTab}
          onChange={setActiveTab}
          layoutId="admin-dashboard-tabs"
        />

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (() => {
          const withPhotoCount = products.filter((p) => Boolean(p.imageUrl)).length;
          const missingPhotoCount = products.length - withPhotoCount;
          const visibleAdminProducts = products.filter((p) => {
            if (adminPhotoFilter === 'photo') return Boolean(p.imageUrl);
            if (adminPhotoFilter === 'missing') return !p.imageUrl;
            return true;
          });
          return (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-[#4f483d]">
                  All <span className="font-semibold text-[#531420] tabular-nums">{products.length}</span> products listed ·{' '}
                  <span className="font-semibold text-[#3a4f35] tabular-nums">{withPhotoCount}</span> with real studio photos ·{' '}
                  <span className="font-semibold text-[#967224] tabular-nums">{missingPhotoCount}</span> pending photo.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${products.length})` },
                      { id: 'photo', label: `With Real Photo (${withPhotoCount})` },
                      { id: 'missing', label: `Needs Photo (${missingPhotoCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setAdminPhotoFilter(f.id)}
                      className={`rounded-full border px-3.5 py-1 text-[11px] font-semibold tracking-[0.06em] transition-colors ${
                        adminPhotoFilter === f.id
                          ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                          : 'border-[#b89036]/40 bg-[#fcfaf6] text-[#4f483d] hover:border-[#531420]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <SqueezeButton type="button" variant="burgundy" onClick={openNewProduct}>
                <Plus className="h-3.5 w-3.5 text-[#ead395]" />
                <span>Add New Product</span>
              </SqueezeButton>
            </div>

            {editingProduct && (
              <form
                onSubmit={saveProduct}
                className="border border-[#b89036]/50 bg-[#fcfaf6] p-6 space-y-4 shadow-md"
              >
                <div className="flex items-center justify-between border-b border-[#b89036]/25 pb-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                    {isNewProduct ? 'Add Product' : `Edit ${editingProduct.name}`}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="p-1 text-[#531420]"
                    aria-label="Cancel editing"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Product Name</span>
                    <input
                      required
                      maxLength={120}
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Category</span>
                    <select
                      value={editingProduct.categoryId || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Illustration Style (Fallback)</span>
                    <select
                      value={editingProduct.artVariant || 'wheat-golden'}
                      onChange={(e) => setEditingProduct({ ...editingProduct, artVariant: e.target.value })}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    >
                      {ART_VARIANT_OPTIONS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                  <span>Short Description</span>
                  <input
                    required
                    maxLength={280}
                    value={editingProduct.shortDescription || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                    }
                    className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                  <span>Full Description</span>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={editingProduct.description || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Varieties (comma-separated)</span>
                    <input
                      value={varietiesText}
                      onChange={(e) => setVarietiesText(e.target.value)}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Packaging Options (comma-separated)</span>
                    <input
                      value={packagingText}
                      onChange={(e) => setPackagingText(e.target.value)}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
                  <div className="sm:col-span-2">
                    <div className="h-20 w-28 overflow-hidden border border-[#b89036]/40 bg-[#ede7d9]">
                      <ProductVisual
                        imageUrl={editingProduct.imageUrl || undefined}
                        artVariant={editingProduct.artVariant || 'wheat-golden'}
                        name={editingProduct.name || 'Preview'}
                        aspectClass="h-full w-full"
                      />
                    </div>
                  </div>
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase sm:col-span-5">
                    <span>Product Image URL (Optional)</span>
                    <input
                      maxLength={2000}
                      value={editingProduct.imageUrl || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                      }
                      placeholder="/src/assets/images/... or https://..."
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase sm:col-span-5">
                    <span>Origin Note</span>
                    <input
                      maxLength={200}
                      value={editingProduct.origin || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, origin: e.target.value })
                      }
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case text-[#26231e]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-[#26231e]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.featured)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, featured: e.target.checked })
                      }
                    />
                    <span>Featured on Homepage</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.originVerified)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, originVerified: e.target.checked })
                      }
                    />
                    <span>Verified Origin</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editingProduct.inStock !== false}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, inStock: e.target.checked })
                      }
                    />
                    <span>In Stock</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span>Featured Order:</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={editingProduct.featuredOrder ?? 99}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, featuredOrder: Number(e.target.value) })
                      }
                      className="w-16 border border-[#b89036]/40 bg-[#f8f5ee] px-2 py-1 tabular-nums"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <SqueezeButton type="submit" variant="burgundy" disabled={busy}>
                    Save Product
                  </SqueezeButton>
                  <SqueezeButton
                    type="button"
                    variant="outline"
                    onClick={() => setEditingProduct(null)}
                  >
                    Cancel
                  </SqueezeButton>
                </div>
              </form>
            )}

            <div className="overflow-x-auto border border-[#b89036]/30 bg-[#fcfaf6]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#b89036]/30 bg-[#f2ece0] text-[11px] font-semibold tracking-[0.1em] text-[#531420] uppercase">
                  <tr>
                    <th className="px-4 py-3">Photo</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Featured</th>
                    <th className="px-4 py-3">Varieties</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#b89036]/15">
                  {visibleAdminProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#f8f5ee]">
                      <td className="px-4 py-2.5">
                        <div className="h-12 w-16 overflow-hidden border border-[#b89036]/30 bg-[#ede7d9]">
                          <ProductVisual
                            imageUrl={p.imageUrl}
                            artVariant={p.artVariant}
                            name={p.name}
                            aspectClass="h-full w-full"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#531420]">
                        <div>{p.name}</div>
                        <div className="mt-0.5 text-[10px] font-semibold tracking-[0.06em] uppercase text-[#6d6355]">
                          {p.imageUrl ? 'Real Photo' : 'Illustration Pending'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#496342]">
                        {categories.find((c) => c.id === p.categoryId)?.shortName || p.categoryId}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(p)}
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            p.featured ? 'text-[#967224]' : 'text-[#8f8576] hover:text-[#531420]'
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${p.featured ? 'fill-[#cfa94d]' : ''}`} />
                          <span>{p.featured ? 'Featured' : 'Standard'}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#5c5346]">
                        {p.varieties.length}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="p-1.5 text-[#3a4f35] hover:bg-[#e9efe6]"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-[#7c2435] hover:bg-[#f9f0f2]"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* CATEGORIES TAB */}
        {activeTab === 'categories' && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#4f483d]">
                Manage the pleated 3D category doors displayed on the homepage.
              </p>
              <SqueezeButton
                type="button"
                variant="burgundy"
                onClick={() => {
                  setIsNewCategory(true);
                  setEditingCategory({
                    id: '',
                    name: '',
                    shortName: '',
                    description: '',
                    doorStyle: 'sage-gold',
                    sortOrder: categories.length + 1,
                  });
                }}
              >
                <Plus className="h-3.5 w-3.5 text-[#ead395]" />
                <span>Add Category</span>
              </SqueezeButton>
            </div>

            {editingCategory && (
              <form
                onSubmit={saveCategory}
                className="border border-[#b89036]/50 bg-[#fcfaf6] p-6 space-y-4 shadow-md"
              >
                <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                  {isNewCategory ? 'New Category' : `Edit ${editingCategory.name}`}
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Full Name</span>
                    <input
                      required
                      maxLength={120}
                      value={editingCategory.name || ''}
                      onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Short Tab Name</span>
                    <input
                      required
                      maxLength={60}
                      value={editingCategory.shortName || ''}
                      onChange={(e) => setEditingCategory({ ...editingCategory, shortName: e.target.value })}
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                    />
                  </label>
                  <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                    <span>Pleated Door Style</span>
                    <select
                      value={editingCategory.doorStyle || 'sage-gold'}
                      onChange={(e) =>
                        setEditingCategory({
                          ...editingCategory,
                          doorStyle: e.target.value as DoorStyle,
                        })
                      }
                      className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                    >
                      {DOOR_STYLE_OPTIONS.map((ds) => (
                        <option key={ds} value={ds}>
                          {ds}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                  <span>Description</span>
                  <input
                    maxLength={400}
                    value={editingCategory.description || ''}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, description: e.target.value })
                    }
                    className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                  />
                </label>
                <div className="flex gap-3">
                  <SqueezeButton type="submit" variant="burgundy" disabled={busy}>
                    Save Category
                  </SqueezeButton>
                  <SqueezeButton type="button" variant="outline" onClick={() => setEditingCategory(null)}>
                    Cancel
                  </SqueezeButton>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between gap-4 border border-[#b89036]/30 bg-[#fcfaf6] p-5"
                >
                  <div>
                    <p className="text-[11px] font-medium text-[#b89036] uppercase tabular-nums">
                      Door {c.sortOrder} · {c.doorStyle}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-[#531420]">{c.name}</h3>
                    <p className="mt-1 text-xs text-[#5c5346]">{c.description}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewCategory(false);
                        setEditingCategory({ ...c });
                      }}
                      className="p-2 text-[#3a4f35] hover:bg-[#e9efe6]"
                      aria-label={`Edit ${c.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c)}
                      className="p-2 text-[#7c2435] hover:bg-[#f9f0f2]"
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS / BANNERS / ABOUT TAB */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="mt-8 space-y-6 border border-[#b89036]/35 bg-[#fcfaf6] p-6 sm:p-8">
            <h2 className="font-serif text-3xl font-semibold text-[#531420]">
              Homepage Banner, Contact Details &amp; About Us
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>WhatsApp Number (Line 1)</span>
                <input
                  required
                  value={draftSettings.whatsappNumber}
                  onChange={(e) => setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm tabular-nums font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>WhatsApp Number (Line 2)</span>
                <input
                  value={draftSettings.whatsappNumber2 || ''}
                  onChange={(e) => setDraftSettings({ ...draftSettings, whatsappNumber2: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm tabular-nums font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Phone (Line 1)</span>
                <input
                  value={draftSettings.phone}
                  onChange={(e) => setDraftSettings({ ...draftSettings, phone: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm tabular-nums font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Phone (Line 2)</span>
                <input
                  value={draftSettings.phone2 || ''}
                  onChange={(e) => setDraftSettings({ ...draftSettings, phone2: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm tabular-nums font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Gmail / Email</span>
                <input
                  value={draftSettings.email}
                  onChange={(e) => setDraftSettings({ ...draftSettings, email: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase sm:col-span-2">
                <span>Address</span>
                <input
                  value={draftSettings.address}
                  onChange={(e) => setDraftSettings({ ...draftSettings, address: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
            </div>

            <div className="gold-rule" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Hero Headline</span>
                <input
                  value={draftSettings.heroHeadline}
                  onChange={(e) => setDraftSettings({ ...draftSettings, heroHeadline: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Hero Banner Image URL</span>
                <input
                  value={draftSettings.heroImageUrl}
                  onChange={(e) => setDraftSettings({ ...draftSettings, heroImageUrl: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase sm:col-span-2">
                <span>Hero Supporting Quote</span>
                <input
                  value={draftSettings.heroQuote}
                  onChange={(e) => setDraftSettings({ ...draftSettings, heroQuote: e.target.value })}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>
            </div>

            <div className="gold-rule" />

            <div className="space-y-4">
              {([
                ['aboutStory', 'About Us — Our Story'],
                ['aboutCommitment', 'About Us — Our Commitment'],
                ['aboutProducts', 'About Us — Our Products'],
                ['aboutQuality', 'About Us — Our Approach to Quality'],
                ['aboutVision', 'About Us — Our Vision'],
              ] as const).map(([key, label]) => (
                <label key={key} className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                  <span>{label}</span>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={draftSettings[key]}
                    onChange={(e) => setDraftSettings({ ...draftSettings, [key]: e.target.value })}
                    className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                  />
                </label>
              ))}
            </div>

            <SqueezeButton type="submit" variant="burgundy" disabled={busy}>
              Save Changes Live
            </SqueezeButton>
          </form>
        )}

        {/* ENQUIRIES TAB */}
        {activeTab === 'enquiries' && (() => {
          const formatEnquiryDate = (raw: EnquiryRecord['createdAt']): string => {
            if (!raw) return '';
            if (typeof raw === 'string') return raw;
            if (typeof raw === 'object' && typeof raw.toDate === 'function') {
              try {
                return raw.toDate().toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                });
              } catch {
                return '';
              }
            }
            if (typeof raw === 'object' && typeof raw.seconds === 'number') {
              return new Date(raw.seconds * 1000).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              });
            }
            return '';
          };

          const getTypeLabel = (t: EnquiryRecord['type']) => {
            if (t === 'cart') return 'Multi-Product Cart Enquiry';
            if (t === 'product') return 'Single Product Enquiry';
            return 'Contact / Custom Order Enquiry';
          };

          const filteredEnquiries = enquiries.filter((enq) => {
            if (enquiryFilter === 'all') return true;
            if (enquiryFilter === 'new') return enq.status === 'new';
            return enq.type === enquiryFilter;
          });

          const newCount = enquiries.filter((e) => e.status === 'new').length;
          const cartCount = enquiries.filter((e) => e.type === 'cart').length;
          const prodCount = enquiries.filter((e) => e.type === 'product').length;
          const contactCount = enquiries.filter((e) => e.type === 'contact').length;

          return (
          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-[#4f483d]">
                  Every message sent from the Cart Drawer, Product pages, Contact form, and Custom Order door — showing the signed-in sender so you know exactly who messaged.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${enquiries.length})` },
                      { id: 'new', label: `New (${newCount})` },
                      { id: 'cart', label: `Cart (${cartCount})` },
                      { id: 'product', label: `Product (${prodCount})` },
                      { id: 'contact', label: `Contact / Custom (${contactCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEnquiryFilter(f.id)}
                      className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                        enquiryFilter === f.id
                          ? 'border-[#0c2b22] bg-[#0c2b22] text-[#f9f7f2]'
                          : 'border-[#b89036]/40 bg-[#fcfaf6] text-[#531420] hover:border-[#0c2b22]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={loadEnquiries}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#b89036]/45 bg-[#fcfaf6] px-4 py-2 text-xs font-semibold text-[#531420] uppercase hover:bg-[#f2ece0]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>

            {filteredEnquiries.length === 0 ? (
              <div className="border border-[#b89036]/30 bg-[#fcfaf6] p-12 text-center text-sm text-[#5c5346]">
                {enquiries.length === 0
                  ? 'No customer enquiries recorded yet. Enquiries sent from the Cart Drawer, Product pages, Contact form, or Custom Order door will appear here.'
                  : 'No enquiries match the selected filter.'}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredEnquiries.map((enq) => {
                  const hasIdentity = Boolean(
                    enq.customerName || enq.customerPhone || enq.customerEmail
                  );
                  const sentAt = formatEnquiryDate(enq.createdAt);
                  return (
                  <div
                    key={enq.id}
                    className="border border-[#b89036]/40 bg-[#fcfaf6] p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b89036]/20 pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-[0.08em] uppercase">
                        <span className="text-[#496342]">{getTypeLabel(enq.type)}</span>
                        <span className="text-[#b89036]">·</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] ${
                            enq.status === 'new'
                              ? 'bg-[#531420] text-[#f9f7f2]'
                              : enq.status === 'contacted'
                              ? 'bg-[#3a4f35] text-[#f9f7f2]'
                              : 'bg-[#e6dfd1] text-[#5c5346]'
                          }`}
                        >
                          {enq.status}
                        </span>
                        {sentAt && (
                          <span className="text-[11px] font-normal normal-case tracking-normal text-[#73685a] tabular-nums">
                            {sentAt}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {enq.status !== 'closed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEnquiryStatus(enq, 'contacted')}
                              className="rounded-full border border-[#496342]/40 px-3 py-1 text-[11px] font-medium text-[#293825] hover:bg-[#e9efe6]"
                            >
                              Mark Contacted
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEnquiryStatus(enq, 'closed')}
                              className="rounded-full border border-[#531420]/40 px-3 py-1 text-[11px] font-medium text-[#531420] hover:bg-[#f9f0f2]"
                            >
                              Close
                            </button>
                          </>
                        )}
                        {confirmDeleteEnquiryId === enq.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteEnquiry(enq)}
                              className="rounded-full bg-[#7c2435] px-3 py-1 text-[11px] font-semibold text-[#fcfaf6] hover:bg-[#531420] disabled:opacity-50"
                            >
                              {busy ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmDeleteEnquiryId(null)}
                              className="rounded-full border border-[#5c5346]/35 px-2.5 py-1 text-[11px] font-medium text-[#5c5346] hover:bg-[#f2ece0]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteEnquiryId(enq.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#7c2435]/30 px-2.5 py-1 text-[11px] font-medium text-[#7c2435] hover:bg-[#f9f0f2] disabled:opacity-50"
                            aria-label="Delete enquiry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sender Identity Banner */}
                    <div
                      className={`flex flex-wrap items-center gap-x-4 gap-y-1 border px-3.5 py-2 text-xs ${
                        hasIdentity
                          ? 'border-[#3c554e]/30 bg-[#eef3ee] text-[#0c2b22]'
                          : 'border-[#b89036]/25 bg-[#f8f5ee] text-[#73685a]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.08em] text-[10px]">
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>From</span>
                      </span>
                      {hasIdentity ? (
                        <>
                          {enq.customerName && (
                            <span className="font-semibold text-[#531420]">{enq.customerName}</span>
                          )}
                          {enq.customerEmail && (
                            <a
                              href={`mailto:${enq.customerEmail}`}
                              className="underline hover:text-[#531420]"
                            >
                              {enq.customerEmail}
                            </a>
                          )}
                          {enq.customerPhone && (
                            <a
                              href={`tel:${enq.customerPhone}`}
                              className="tabular-nums underline hover:text-[#531420]"
                            >
                              {enq.customerPhone}
                            </a>
                          )}
                        </>
                      ) : (
                        <span className="italic">Guest visitor (not signed in)</span>
                      )}
                    </div>

                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#26231e]">
                      {enq.message}
                    </p>

                    {enq.items && enq.items.length > 0 && (
                      <ul className="divide-y divide-[#b89036]/15 border-t border-[#b89036]/20 pt-2 text-xs text-[#4f483d]">
                        {enq.items.map((item, idx) => (
                          <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                            <span>
                              <strong className="text-[#531420]">{item.productName}</strong> — {item.variety}
                            </span>
                            <span className="font-semibold tabular-nums text-[#0c2b22]">
                              {item.packaging}
                              {typeof item.quantity === 'number' && item.quantity > 0
                                ? ` · Qty ${item.quantity.toLocaleString()}`
                                : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
          );
        })()}
        {/* SECURITY & BIOMETRIC TAB */}
        {activeTab === 'security' && (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Fingerprint Passkey Card */}
            <div className="border border-[#b89036]/40 bg-[#fcfaf6] p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0c2b22] text-[#ead395]">
                  <Fingerprint className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                    Fingerprint Lock
                  </h2>
                  <p className="text-xs text-[#496342]">
                    Status:{' '}
                    {securityDoc?.biometricFingerprintCredentialId ||
                    securityDoc?.biometricCredentialId
                      ? 'Registered & active'
                      : 'Not registered'}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#4f483d]">
                First-time setup registers your Admin Password and Fingerprint. Every subsequent admin login only asks for <strong>either</strong> your Admin Password or Fingerprint.
              </p>

              <SqueezeButton
                type="button"
                variant="sage"
                disabled={securityBusy}
                onClick={() => void handleEnrollOrUpdateBiometric('fingerprint')}
                className="w-full px-4"
              >
                <Fingerprint className="h-4 w-4 text-[#ead395]" />
                <span>
                  {securityDoc?.biometricFingerprintCredentialId ||
                  securityDoc?.biometricCredentialId
                    ? 'Update Fingerprint'
                    : 'Register Fingerprint'}
                </span>
              </SqueezeButton>

              {!biometricAvailable && (
                <p className="text-[11px] text-[#73685a]">
                  On laptops without a built-in sensor, click above and choose <strong>&ldquo;Use a phone or tablet&rdquo;</strong> in your browser prompt to register via QR code using your phone&apos;s Fingerprint.
                </p>
              )}
            </div>

            {/* Update Admin Password Card */}
            <form
              onSubmit={handleUpdatePasscode}
              className="border border-[#b89036]/40 bg-[#fcfaf6] p-6 sm:p-8 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#531420] text-[#ead395]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                    Change Admin Password
                  </h2>
                  <p className="text-xs text-[#496342]">
                    Stored securely as a salted cryptographic hash
                  </p>
                </div>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>New Admin Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-[#496342] uppercase">
                <span>Confirm New Password</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPasscodeConfirm}
                  onChange={(e) => setNewPasscodeConfirm(e.target.value)}
                  className="w-full border border-[#b89036]/40 bg-[#f8f5ee] px-3 py-2 text-sm font-normal normal-case"
                />
              </label>

              <SqueezeButton type="submit" variant="burgundy" disabled={securityBusy}>
                Save New Admin Password
              </SqueezeButton>
            </form>

            {/* Authenticator 6-Digit OTP Recovery Setup Card */}
            <div className="border border-[#b89036]/40 bg-[#fcfaf6] p-6 sm:p-8 space-y-4 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#3c554e] text-[#ead395]">
                    <Smartphone className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-[#531420]">
                      Authenticator App OTP (Forgot-Password Recovery)
                    </h2>
                    <p className="text-xs text-[#496342]">
                      Status: {securityDoc?.totpEnabled ? 'Active (6-digit OTP ready)' : 'Not configured yet'}
                    </p>
                  </div>
                </div>

                {!pendingTotpSecret && (
                  <SqueezeButton
                    type="button"
                    variant="sage"
                    disabled={securityBusy}
                    onClick={handleStartTotpEnrollment}
                  >
                    <Smartphone className="h-4 w-4 text-[#ead395]" />
                    <span>
                      {securityDoc?.totpEnabled
                        ? 'Regenerate Authenticator Key'
                        : 'Set Up 6-Digit OTP Recovery'}
                    </span>
                  </SqueezeButton>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[#4f483d]">
                Link <strong>Google Authenticator</strong>, <strong>Authy</strong>, <strong>Microsoft Authenticator</strong>, or <strong>Apple Passwords</strong> to generate a private 6-digit OTP every 30 seconds. If you ever forget your Admin Password, enter that live OTP on the lock screen to reset it immediately. Your secret key is never sent to any external service.
              </p>

              {pendingTotpSecret && (
                <form
                  onSubmit={handleConfirmTotpEnrollment}
                  className="space-y-4 border border-[#3c554e]/35 bg-[#edf3ed] p-5"
                >
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.1em] text-[#0c2b22] uppercase">
                      Step 1 · Add This Secret Key in Your Authenticator App (Time-based / 6-digit)
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <code className="border border-[#3c554e]/40 bg-[#fcfaf6] px-3 py-2 font-mono text-sm font-semibold tracking-wider text-[#531420]">
                        {formatTotpSecret(pendingTotpSecret)}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyTotpSecret()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#3c554e]/45 bg-[#fcfaf6] px-4 py-2 text-xs font-semibold text-[#0c2b22] hover:bg-[#e1ebe1]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{totpCopied ? 'Copied!' : 'Copy Key'}</span>
                      </button>
                    </div>
                    <p className="mt-1.5 break-all text-[11px] text-[#4f483d]">
                      Account: <strong>AT TRADERS ({ADMIN_EMAIL})</strong> · URI:{' '}
                      <span className="font-mono text-[10px]">
                        {buildOtpAuthUri(ADMIN_EMAIL, pendingTotpSecret)}
                      </span>
                    </p>
                  </div>

                  <div className="max-w-xs">
                    <label className="block text-[11px] font-semibold tracking-[0.1em] text-[#0c2b22] uppercase">
                      Step 2 · Enter Live 6-Digit Code to Activate
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={totpEnrollCode}
                      onChange={(e) => setTotpEnrollCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="mt-1 w-full border border-[#3c554e]/45 bg-[#fcfaf6] px-3 py-2 text-center font-mono text-lg font-semibold tracking-[0.35em] text-[#0c2b22] focus:border-[#531420] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <SqueezeButton type="submit" variant="burgundy" disabled={securityBusy}>
                      Confirm &amp; Activate OTP
                    </SqueezeButton>
                    <SqueezeButton
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setPendingTotpSecret(null);
                        setTotpEnrollCode('');
                      }}
                    >
                      Cancel
                    </SqueezeButton>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
