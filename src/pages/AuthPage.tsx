import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ActionButtonState } from '../components/effects/Motion';
import { GlassButton, RouteRiddleLogo } from '../components/UI';
import { auth, googleProvider } from '../lib/firebase';
import { PageRoute, UserProfile } from '../game/types';

interface AuthPageProps {
  initialMode?: 'login' | 'signup' | 'forgot';
  pendingTargetLabel?: string | null;
  hasGuestProgressToMove?: boolean;
  onLoginSuccess: (firebaseUser: FirebaseUser, profile: Partial<UserProfile>, isNewSignUp: boolean) => void | Promise<void>;
  onGuestMode: () => void;
  onCancelPending?: () => void;
  onNavigate: (route: PageRoute) => void;
}

function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'That email or password didn’t match. Double-check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/too-many-requests':
      return 'Too many tries right now. Wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was closed before finishing. Try again when ready.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in pop-up. Allow pop-ups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & password sign-in isn’t turned on yet in Firebase Console. Use Google Sign-In or Play as Guest for now.';
    case 'auth/network-request-failed':
      return 'Could not connect right now. Check your internet connection and try again.';
    default:
      return 'Could not complete sign-in. Please try again or choose Play as Guest.';
  }
}

export function AuthPage({
  initialMode = 'login',
  pendingTargetLabel,
  hasGuestProgressToMove = false,
  onLoginSuccess,
  onGuestMode,
  onCancelPending,
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<ActionButtonState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const emailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    setSubmitState('loading');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      setSubmitState('success');
      setSuccess('Signed in with Google! Redirecting...');
      await onLoginSuccess(
        user,
        {
          id: user.uid,
          username: user.displayName || user.email?.split('@')[0] || 'Pathfinder',
          email: user.email || '',
          avatarId: 'explorer',
          isGuest: false,
          isAuthenticated: true,
        },
        false
      );
    } catch (err) {
      setSubmitState('error');
      setError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      if (!emailValid(normalizedEmail)) {
        setSubmitState('error');
        setError('Enter a valid email address to get a reset link.');
        return;
      }
      setSubmitting(true);
      setSubmitState('loading');
      try {
        await sendPasswordResetEmail(auth, normalizedEmail);
        setSubmitState('success');
        setSuccess('Reset email sent! Check your inbox for a link to set a new password.');
      } catch (err) {
        setSubmitState('error');
        setError(friendlyAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'signup') {
      const trimmedName = username.trim();
      if (trimmedName.length < 2) {
        setSubmitState('error');
        setError('Display name must be at least 2 characters.');
        return;
      }
      if (!emailValid(normalizedEmail)) {
        setSubmitState('error');
        setError('Enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setSubmitState('error');
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setSubmitState('error');
        setError('Passwords do not match.');
        return;
      }

      setSubmitting(true);
      setSubmitState('loading');
      try {
        const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
        await updateProfile(cred.user, { displayName: trimmedName });
        sendEmailVerification(cred.user).catch(() => {});
        setSubmitState('success');
        setSuccess('Account created! Check your email to verify your address.');
        await onLoginSuccess(
          cred.user,
          {
            id: cred.user.uid,
            username: trimmedName,
            email: cred.user.email || normalizedEmail,
            avatarId: 'explorer',
            isGuest: false,
            isAuthenticated: true,
          },
          true
        );
      } catch (err) {
        setSubmitState('error');
        setError(friendlyAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login
    if (!emailValid(normalizedEmail)) {
      setSubmitState('error');
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setSubmitState('error');
      setError('Enter your password (at least 6 characters).');
      return;
    }

    setSubmitting(true);
    setSubmitState('loading');
    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const user = cred.user;
      setSubmitState('success');
      setSuccess('Welcome back! Redirecting...');
      await onLoginSuccess(
        user,
        {
          id: user.uid,
          username: user.displayName || user.email?.split('@')[0] || 'Pathfinder',
          email: user.email || normalizedEmail,
          avatarId: 'explorer',
          isGuest: false,
          isAuthenticated: true,
        },
        false
      );
    } catch (err) {
      setSubmitState('error');
      setError(friendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-5rem)] rr-grid-bg flex items-center justify-center px-4 py-12">
      <div className="relative w-full max-w-md rr-glass-modal rounded-[2rem] p-7 sm:p-9 animate-rr-fade-up">
        <div className="flex flex-col items-center text-center mb-6">
          <RouteRiddleLogo size="lg" showText={false} />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            {mode === 'login'
              ? 'Sign in to RouteRiddle'
              : mode === 'signup'
                ? 'Create your account'
                : 'Reset password'}
          </h1>
          <p className="mt-1.5 text-xs text-[#637795] dark:text-[#A6B1C8]">
            Sign in with Firebase Authentication. Passwords are never saved in your browser.
          </p>
          {pendingTargetLabel && (
            <p className="mt-2 text-xs font-semibold text-[#1769FF] dark:text-[#398BFF]">
              Continue straight to {pendingTargetLabel} after choosing.
            </p>
          )}
          {hasGuestProgressToMove && mode === 'signup' && (
            <p className="mt-1.5 text-xs text-[#139E74] dark:text-[#20C997]">
              Your guest progress will be checked on the server and moved to your new account.
            </p>
          )}
        </div>

        {/* Google Sign-In button */}
        {mode !== 'forgot' && (
          <div className="mb-5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              data-testid="google-signin-btn"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#142038] hover:bg-[#F0F7FF] dark:hover:bg-[#1B2A48] border border-[#DCEBFF] dark:border-white/15 text-sm font-semibold text-[#102447] dark:text-[#F5F7FF] shadow-[0_6px_18px_-8px_rgba(23,105,255,0.22)] transition-all disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.26a12 12 0 0 0 0 10.78l4.01-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="mt-4 flex items-center gap-3 text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">
              <span className="h-px flex-1 bg-[#DCEBFF] dark:bg-white/10" />
              <span>or use email</span>
              <span className="h-px flex-1 bg-[#DCEBFF] dark:bg-white/10" />
            </div>
          </div>
        )}

        {/* Mode toggle tabs */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#DCEBFF]/55 dark:bg-[#080D1B]/70 border border-white/80 dark:border-white/[0.08] mb-5">
            {(['login', 'signup'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setMode(tab);
                    setSubmitState('idle');
                    setError(null);
                    setSuccess(null);
                  }}
                  className={`relative py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                    active
                      ? 'text-[#102447] dark:text-white'
                      : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="rr-auth-mode-tab"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-[#1769FF] shadow-[0_6px_16px_-6px_rgba(23,105,255,0.28)]"
                    />
                  )}
                  <span className="relative z-10">{tab === 'login' ? 'Login' : 'Sign Up'}</span>
                </button>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-username"
                className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
              >
                Display Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#637795] dark:text-[#A6B1C8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Your player name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/80 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/35 focus:border-[#1769FF] transition-all"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#637795] dark:text-[#A6B1C8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/80 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/35 focus:border-[#1769FF] transition-all"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[#102447] dark:text-[#A6B1C8]"
                >
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setSuccess(null);
                    }}
                    className="text-xs font-medium text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#637795] dark:text-[#A6B1C8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/80 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/35 focus:border-[#1769FF] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#637795] hover:text-[#102447] dark:text-[#A6B1C8] dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-confirm"
                className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#637795] dark:text-[#A6B1C8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/80 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/35 focus:border-[#1769FF] transition-all"
                />
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#F05265]/40 bg-[#F05265]/10 px-3.5 py-2.5 text-xs font-medium text-[#B81E34] dark:text-[#FF9AA7]"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="rounded-xl border border-[#20C997]/40 bg-[#20C997]/12 px-3.5 py-2.5 text-xs font-medium text-[#0B7A55] dark:text-[#7BF0C5]"
            >
              {success}
            </div>
          )}

          <GlassButton
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            actionState={submitState}
            className="w-full min-h-[44px]"
          >
            {submitState === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />}
            {submitState === 'error' && <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>
              {submitState === 'loading'
                ? mode === 'login'
                  ? 'Signing in...'
                  : mode === 'signup'
                    ? 'Creating account...'
                    : 'Sending link...'
                : submitState === 'success'
                  ? mode === 'login'
                    ? 'Signed In'
                    : mode === 'signup'
                      ? 'Account Created'
                      : 'Link Sent'
                  : mode === 'login'
                    ? 'Login'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Recovery Link'}
            </span>
          </GlassButton>
        </form>

        {mode === 'forgot' && (
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setSuccess(null);
            }}
            className="mt-4 w-full text-center text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
          >
            Back to Login
          </button>
        )}

        <div className="mt-6 pt-5 border-t border-[#DCEBFF] dark:border-white/[0.08] space-y-2.5">
          <GlassButton
            type="button"
            variant="secondary"
            size="md"
            disabled={submitting}
            onClick={onGuestMode}
            className="w-full min-h-[44px]"
          >
            Play as Guest
          </GlassButton>
          <button
            type="button"
            onClick={() => {
              onCancelPending?.();
              onNavigate('landing');
            }}
            className="w-full py-1.5 text-xs font-medium text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white transition-colors cursor-pointer"
          >
            Return to Home
          </button>
        </div>
      </div>
    </main>
  );
}
