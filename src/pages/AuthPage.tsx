import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { GlassButton, RouteRiddleLogo } from '../components/UI';
import { hashPassword } from '../game/storage';
import { PageRoute, UserProfile } from '../game/types';

interface AuthPageProps {
  initialMode?: 'login' | 'signup' | 'forgot';
  registeredAccounts: Array<{
    email: string;
    passwordHash: string;
    username: string;
    avatarId: string;
  }>;
  onLoginSuccess: (
    profile: Partial<UserProfile>,
    registerNew?: {
      email: string;
      passwordHash: string;
      username: string;
      avatarId: string;
    }
  ) => void;
  onGuestMode: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function AuthPage({
  initialMode = 'login',
  registeredAccounts,
  onLoginSuccess,
  onGuestMode,
  onNavigate,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const emailValid = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normalizedEmail = email.trim().toLowerCase();

    if (mode === 'forgot') {
      if (!emailValid(normalizedEmail)) {
        setError('Enter a valid email address to send a recovery link.');
        return;
      }
      setSuccess(
        'Password reset email is not available for browser-local accounts. Create a new account or continue in Guest Mode.'
      );
      return;
    }

    if (mode === 'signup') {
      if (username.trim().length < 2) {
        setError('Display name must be at least 2 characters.');
        return;
      }
      if (!emailValid(normalizedEmail)) {
        setError('Enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (registeredAccounts.some((a) => a.email === normalizedEmail)) {
        setError('An account with that email already exists locally. Please log in instead.');
        return;
      }
      const newAcc = {
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        username: username.trim(),
        avatarId: 'explorer',
      };
      setSuccess('Account created! Redirecting to your dashboard...');
      window.setTimeout(() => {
        onLoginSuccess(
          {
            username: newAcc.username,
            email: newAcc.email,
            avatarId: newAcc.avatarId,
            isGuest: false,
            isAuthenticated: true,
          },
          newAcc
        );
      }, 450);
      return;
    }

    // Login
    if (!emailValid(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Enter your password (at least 6 characters).');
      return;
    }
    const found = registeredAccounts.find((a) => a.email === normalizedEmail);
    if (found) {
      if (found.passwordHash !== hashPassword(password)) {
        setError('Incorrect password for this account.');
        return;
      }
      setSuccess('Welcome back! Loading your dashboard...');
      window.setTimeout(() => {
        onLoginSuccess({
          username: found.username,
          email: found.email,
          avatarId: found.avatarId,
          isGuest: false,
          isAuthenticated: true,
        });
      }, 350);
    } else {
      setError('No local account matches that email. Sign up first or continue in Guest Mode.');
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
            Your profile and scores are saved locally in this browser.
          </p>
        </div>

        {/* Mode toggle tabs */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#DCEBFF]/55 dark:bg-[#080D1B]/70 border border-white/80 dark:border-white/[0.08] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccess(null);
              }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1769FF] text-[#102447] dark:text-white shadow-[0_6px_16px_-6px_rgba(23,105,255,0.28)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
                setSuccess(null);
              }}
              className={`py-2 text-xs font-semibold rounded-xl transition-all duration-200 cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#1769FF] text-[#102447] dark:text-white shadow-[0_6px_16px_-6px_rgba(23,105,255,0.28)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              Sign Up
            </button>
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
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Alex Mercer"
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

          <GlassButton type="submit" variant="primary" size="md" className="w-full">
            {mode === 'login'
              ? 'Login'
              : mode === 'signup'
                ? 'Create Account'
                : 'Send Recovery Link'}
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
          <GlassButton type="button" variant="secondary" size="md" onClick={onGuestMode} className="w-full">
            Continue in Guest Mode
          </GlassButton>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="w-full py-1.5 text-xs font-medium text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white transition-colors cursor-pointer"
          >
            Return to Home
          </button>
        </div>
      </div>
    </main>
  );
}
