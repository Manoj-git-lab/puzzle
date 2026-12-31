import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Flame,
  Info,
  Layers,
  Loader2,
  Menu,
  Moon,
  Shield,
  Star,
  Sun,
  Target,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { AVATAR_PRESETS } from '../game/data';
import { I18N } from '../game/engine';
import {
  AchievementDef,
  LanguageCode,
  PageRoute,
  ToastMessage,
  UserProfile,
} from '../game/types';
import { ActionButtonState, PawPrintTrail } from './effects/Motion';

/** Slowly floating blue orbs, translucent bubbles, and geometric rings behind glass surfaces */
export function AmbientGlassBackground() {
  return (
    <div
      aria-hidden="true"
      style={{ contain: 'strict', transform: 'translateZ(0)' }}
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none will-change-transform"
    >
      {/* Base atmospheric gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#F5F9FF] via-[#EDF5FF] to-[#F8FBFF] dark:from-[#080D1B] dark:via-[#0B1428] dark:to-[#080D1B]" />

      {/* Large floating soft blue orbs (smooth radial gradients — zero blur pass overhead) */}
      <div
        className="absolute -top-36 -left-28 w-[620px] h-[620px] rounded-full animate-rr-orb-a will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(57,139,255,0.22) 0%, rgba(57,139,255,0.08) 42%, transparent 72%)' }}
      />
      <div
        className="absolute top-[18%] -right-36 w-[660px] h-[660px] rounded-full animate-rr-orb-b will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(23,105,255,0.16) 0%, rgba(23,105,255,0.06) 44%, transparent 72%)' }}
      />
      <div
        className="absolute -bottom-36 left-[24%] w-[600px] h-[600px] rounded-full animate-rr-orb-a will-change-transform dark:opacity-25"
        style={{ background: 'radial-gradient(circle, rgba(220,235,255,0.75) 0%, rgba(57,139,255,0.08) 45%, transparent 72%)' }}
      />
      <div
        className="absolute top-[58%] -left-24 w-[420px] h-[420px] rounded-full animate-rr-orb-b will-change-transform"
        style={{ background: 'radial-gradient(circle, rgba(32,201,151,0.15) 0%, rgba(32,201,151,0.04) 45%, transparent 72%)' }}
      />

      {/* Delicate floating translucent glass bubbles & rings */}
      <div className="absolute top-[16%] left-[10%] w-24 h-24 rounded-full border border-white/80 dark:border-[#398BFF]/20 bg-white/30 dark:bg-[#398BFF]/5 animate-rr-bubble will-change-transform" />
      <div
        className="absolute top-[42%] right-[8%] w-32 h-32 rounded-full border border-white/85 dark:border-[#398BFF]/18 bg-white/25 dark:bg-[#1769FF]/6 animate-rr-float-delayed will-change-transform"
      />
      <div
        className="absolute bottom-[18%] left-[16%] w-14 h-14 rounded-full border border-[#398BFF]/25 bg-white/45 dark:bg-[#398BFF]/10 animate-rr-float will-change-transform"
      />
      <div
        className="absolute top-[28%] left-[52%] w-10 h-10 rounded-full border border-white/90 dark:border-white/10 bg-[#DCEBFF]/50 dark:bg-[#398BFF]/10 animate-rr-bubble will-change-transform"
        style={{ animationDelay: '2.4s' }}
      />
      <div
        className="absolute bottom-[28%] right-[24%] w-20 h-20 rounded-2xl rotate-12 border border-white/75 dark:border-white/10 bg-white/22 dark:bg-[#1769FF]/6 animate-rr-float will-change-transform"
      />
    </div>
  );
}

export function RouteRiddleLogo({
  size = 'md',
  animated = true,
  showText = true,
}: {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  showText?: boolean;
}) {
  const imgDim =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
        ? 'w-20 h-20'
        : 'w-10 h-10';
  const textCls =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <img
        src="/assets/opt/logo-256.webp"
        alt="RouteRiddle logo"
        width={size === 'sm' ? 32 : size === 'lg' ? 80 : 40}
        height={size === 'sm' ? 32 : size === 'lg' ? 80 : 40}
        decoding="async"
        className={`${imgDim} rounded-full object-cover shrink-0 shadow-[0_4px_14px_rgba(23,105,255,0.28)] ring-1 ring-white/80 dark:ring-white/15 ${
          animated ? 'transition-transform duration-300 hover:scale-105' : ''
        }`}
      />
      {showText && (
        <span className={`${textCls} font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]`}>
          Route<span className="text-[#1769FF] dark:text-[#398BFF]">Riddle</span>
        </span>
      )}
    </span>
  );
}

/** Interactive button with fast (<300ms) lift, blue glow, light sweep, press squish, and real action states */
export function GlassButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size,
  disabled = false,
  className = '',
  dataStart,
  ariaLabel,
  actionState = 'idle',
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'glass' | 'success' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  dataStart?: boolean;
  ariaLabel?: string;
  actionState?: ActionButtonState;
}) {
  const variantCls =
    actionState === 'error'
      ? 'rr-btn-danger animate-rr-shake'
      : actionState === 'success'
        ? 'rr-btn-success animate-rr-btn-pop'
        : variant === 'primary'
          ? 'rr-btn-primary'
          : variant === 'success'
            ? 'rr-btn-success'
            : variant === 'danger'
              ? 'rr-btn-danger'
              : 'rr-glass-control text-[#102447] dark:text-[#F5F7FF] hover:border-[#1769FF]/45 hover:bg-white/95 dark:hover:bg-[#182644] hover:shadow-[0_10px_26px_-10px_rgba(23,105,255,0.22)]';

  const sizeCls =
    size === 'sm'
      ? 'px-4 py-2 text-xs'
      : size === 'md'
        ? 'px-5 py-2.5 text-sm'
        : size === 'lg'
          ? 'px-6 py-3.5 text-base'
          : '';

  return (
    <button
      type={type}
      disabled={disabled || actionState === 'loading'}
      aria-busy={actionState === 'loading' || undefined}
      data-start={dataStart ? 'true' : undefined}
      data-action-state={actionState !== 'idle' ? actionState : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`rr-btn-interactive inline-flex items-center justify-center gap-2 rounded-xl font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed will-change-transform ${sizeCls} ${variantCls} ${className}`}
    >
      {dataStart && <PawPrintTrail />}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {actionState === 'loading' && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </span>
    </button>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F0F7FF] via-[#DCEBFF] to-[#F5F9FF] dark:from-[#111A2E] dark:to-[#080D1B] text-[#637795] p-4 ${className}`}
      >
        <Compass className="w-8 h-8 text-[#1769FF]/70 mb-2" aria-hidden="true" />
        {fallbackLabel && (
          <span className="text-xs font-medium tracking-wide text-center text-[#102447] dark:text-[#F5F7FF]/80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function PlayerAvatar({
  avatarId,
  name,
  size = 'md',
}: {
  avatarId: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}) {
  const preset = AVATAR_PRESETS.find((p) => p.id === avatarId) ?? AVATAR_PRESETS[0];
  const dimCls =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
        ? 'w-9 h-9 text-xs'
        : size === 'lg'
          ? 'w-14 h-14 text-base'
          : size === 'xl'
            ? 'w-20 h-20 text-xl'
            : 'w-10 h-10 text-xs';

  if (preset.type === 'image') {
    return (
      <div className={`${dimCls} rounded-full overflow-hidden ring-2 ring-white shadow-[0_6px_16px_rgba(23,105,255,0.25)] shrink-0 bg-[#DCEBFF]`}>
        <SafeImage
          src={preset.src}
          alt={name}
          className="w-full h-full object-cover"
          fallbackLabel={name.slice(0, 2).toUpperCase()}
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      style={{
        background: `linear-gradient(135deg, ${preset.from}, ${preset.to})`,
      }}
      className={`${dimCls} rounded-full flex items-center justify-center font-bold text-white shrink-0 ring-2 ring-white/80 shadow-[0_6px_16px_rgba(23,105,255,0.22)]`}
    >
      {preset.letters}
    </div>
  );
}

/** 3D Perspective Tilt Card with ref-driven zero-rerender specular highlight and touch feedback */
export function TiltCard({
  children,
  className = '',
  onClick,
  asButton = false,
  ariaLabel,
  disabled = false,
  onHoverChange,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  asButton?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
  onHoverChange?: (hovered: boolean) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const divRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLSpanElement | null>(null);

  const canTilt = () => {
    if (disabled || typeof window === 'undefined') return false;
    if (document.documentElement.classList.contains('reduce-motion')) return false;
    if (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
      !document.documentElement.classList.contains('force-motion')
    ) {
      return false;
    }
    if (window.matchMedia?.('(hover: none)').matches) return false;
    return true;
  };

  const applyTransform = (value: string) => {
    const el = buttonRef.current ?? divRef.current;
    if (el) el.style.transform = value;
  };

  const handleEnter = () => {
    if (!disabled) onHoverChange?.(true);
  };

  const handleMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!canTilt()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 5.5;
    const ry = (px - 0.5) * 5.5;
    applyTransform(
      `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -3px, 0)`
    );
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(57, 139, 255, 0.16), transparent 65%)`;
    }
  };

  const handleLeave = () => {
    applyTransform('perspective(950px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)');
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
    onHoverChange?.(false);
  };

  const glareLayer = (
    <span
      ref={glareRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
    />
  );

  if (asButton || onClick) {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        data-no-fx="true"
        onMouseEnter={handleEnter}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onFocus={handleEnter}
        onBlur={handleLeave}
        className={`relative overflow-hidden text-left transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform active:scale-[0.985] ${className}`}
      >
        {glareLayer}
        <span className="relative z-10 flex flex-col w-full h-full">{children}</span>
      </button>
    );
  }

  return (
    <div
      ref={divRef}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out will-change-transform ${className}`}
    >
      {glareLayer}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function StarRating({
  stars,
  max = 3,
  size = 'sm',
}: {
  stars: number;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const iconCls =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'md'
        ? 'w-5 h-5'
        : size === 'lg'
          ? 'w-7 h-7'
          : 'w-4 h-4';

  return (
    <span className="inline-flex items-center gap-1" aria-label={`${stars} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, idx) => {
        const filled = idx < stars;
        return (
          <Star
            key={idx}
            className={`${iconCls} transition-colors ${
              filled
                ? 'fill-[#1769FF] text-[#1769FF] dark:fill-[#398BFF] dark:text-[#398BFF]'
                : 'fill-transparent text-[#637795]/35 dark:text-[#A6B1C8]/30'
            }`}
            aria-hidden="true"
          />
        );
      })}
    </span>
  );
}

export function ProgressBar({
  value,
  max,
  label,
  tone = 'blue',
}: {
  value: number;
  max: number;
  label?: string;
  tone?: 'blue' | 'cyan' | 'success' | 'purple';
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((value / max) * 100)));
  const fillCls =
    tone === 'cyan'
      ? 'bg-gradient-to-r from-[#398BFF] to-[#6BB6FF]'
      : tone === 'success'
        ? 'bg-gradient-to-r from-[#20C997] to-[#39D9AD]'
        : tone === 'purple'
          ? 'bg-gradient-to-r from-[#1769FF] to-[#398BFF]'
          : 'bg-gradient-to-r from-[#1769FF] to-[#398BFF]';

  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between text-xs text-[#637795] dark:text-[#A6B1C8] mb-1.5">
          <span>{label}</span>
          <span className="font-mono tabular-nums font-semibold text-[#102447] dark:text-[#F5F7FF]">{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-2.5 w-full rounded-full bg-[#DCEBFF]/80 dark:bg-[#080D1B]/80 overflow-hidden shadow-inner"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-out ${fillCls}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function AchievementIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: AchievementDef['icon'];
  className?: string;
}) {
  switch (name) {
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'target':
      return <Target className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'clock':
      return <Clock className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
  }
}

function ThemeToggleButton({
  theme,
  onToggle,
  testId,
}: {
  theme: 'light' | 'dark';
  onToggle: () => void;
  testId: string;
}) {
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <div className="relative group shrink-0">
      <button
        type="button"
        onClick={onToggle}
        data-testid={testId}
        title={label}
        aria-label={label}
        aria-pressed={isDark}
        className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full rr-glass-control text-[#102447] dark:text-[#F5F7FF] hover:text-[#1769FF] dark:hover:text-[#5DA6FF] hover:border-[#1769FF]/45 dark:hover:border-[#398BFF]/60 focus-visible:outline-2 focus-visible:outline-[#1769FF] dark:focus-visible:outline-[#398BFF] focus-visible:outline-offset-2 cursor-pointer overflow-hidden"
      >
        <span className="sr-only">{label}</span>
        <Sun
          aria-hidden="true"
          className={`w-[18px] h-[18px] text-[#1769FF] dark:text-[#FBBF24] transition-all duration-200 ${
            isDark
              ? 'opacity-100 rotate-0 scale-100'
              : 'opacity-0 -rotate-90 scale-50 absolute'
          }`}
        />
        <Moon
          aria-hidden="true"
          className={`w-[18px] h-[18px] text-[#102447] dark:text-[#DCEBFF] transition-all duration-200 ${
            isDark
              ? 'opacity-0 rotate-90 scale-50 absolute'
              : 'opacity-100 rotate-0 scale-100'
          }`}
        />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full mt-2 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap bg-[#102447] text-white dark:bg-[#F5F7FF] dark:text-[#080D1B] shadow-lg opacity-0 -translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 z-50"
      >
        {label}
      </span>
    </div>
  );
}

export function Navbar({
  currentRoute,
  onNavigate,
  profile,
  guestActive = false,
  onLogOut,
  language,
  theme,
  onToggleTheme,
}: {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute, opts?: { authMode?: 'login' | 'signup' }) => void;
  profile: UserProfile;
  guestActive?: boolean;
  onLogOut?: () => void;
  language: LanguageCode;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = I18N[language];

  const links: Array<{ label: string; route: PageRoute }> = [
    { label: t.navHome, route: 'landing' },
    { label: t.navExplore, route: 'levels' },
    { label: t.navHowToPlay, route: 'instructions' },
    { label: t.navLeaderboard, route: 'leaderboard' },
    { label: t.navAbout, route: 'about' },
  ];

  const go = (route: PageRoute, opts?: { authMode?: 'login' | 'signup' }) => {
    setMobileOpen(false);
    onNavigate(route, opts);
  };

  return (
    <div className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pointer-events-none">
      <header className="pointer-events-auto max-w-7xl mx-auto rr-glass-nav rounded-2xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => go('landing')}
          className="cursor-pointer whitespace-nowrap shrink-0 rounded-xl focus-visible:outline-2"
          aria-label="RouteRiddle Home"
        >
          <RouteRiddleLogo size="md" />
        </button>

        {/* Zone 2: 5 concise single-line nav links with sliding active highlight & underline */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1.5">
          {links.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === 'levels' && (currentRoute === 'play' || currentRoute === 'victory'));
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`relative px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#1769FF] dark:text-[#398BFF]'
                    : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-[#F5F7FF]'
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="rr-nav-active-pill"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-xl bg-white/90 dark:bg-[#1769FF]/18 shadow-[0_4px_14px_-6px_rgba(23,105,255,0.28)] -z-10"
                    />
                    <motion.span
                      layoutId="rr-nav-active-underline"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 520, damping: 36 }}
                      className="absolute left-3 right-3 bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-[#1769FF] to-[#398BFF]"
                    />
                  </>
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + Auth / Dashboard / Log Out actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <ThemeToggleButton
            theme={theme}
            onToggle={onToggleTheme}
            testId="theme-toggle-desktop"
          />
          {profile.isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-sm font-semibold text-[#102447] dark:text-[#F5F7FF] rr-glass-control hover:border-[#1769FF]/45 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlayerAvatar avatarId={profile.avatarId} name={profile.username} size="xs" />
                <span>{t.dashboard}</span>
              </button>
              {onLogOut && (
                <button
                  type="button"
                  onClick={onLogOut}
                  data-testid="nav-logout-btn"
                  className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log Out
                </button>
              )}
            </>
          ) : guestActive ? (
            <>
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#139E74] dark:text-[#20C997] rr-glass-control whitespace-nowrap shrink-0 cursor-pointer"
              >
                Guest Mode
              </button>
              <button
                type="button"
                onClick={() => go('auth', { authMode: 'signup' })}
                className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#1769FF] dark:text-[#398BFF] hover:bg-white/60 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.signUp}
              </button>
              {onLogOut && (
                <button
                  type="button"
                  onClick={onLogOut}
                  data-testid="nav-logout-btn"
                  className="px-3 py-2 rounded-xl text-sm font-medium text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log Out
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go('auth', { authMode: 'login' })}
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] hover:bg-white/60 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.login}
              </button>
              <GlassButton
                onClick={() => go('auth', { authMode: 'signup' })}
                className="px-4 py-2 text-sm whitespace-nowrap shrink-0"
              >
                {t.signUp}
              </GlassButton>
            </>
          )}
        </div>

        {/* Mobile theme toggle + menu button */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <ThemeToggleButton
            theme={theme}
            onToggle={onToggleTheme}
            testId="theme-toggle-mobile"
          />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl rr-glass-control text-[#102447] dark:text-[#F5F7FF] shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile glass drawer */}
      <AnimatePresence>
      {mobileOpen && (
        <motion.div
          key="mobile-nav-drawer"
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto md:hidden mt-2 max-w-7xl mx-auto rr-glass-modal rounded-2xl px-4 py-4 space-y-2"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {links.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF]'
                      : 'text-[#102447] dark:text-[#A6B1C8] hover:bg-white/70 dark:hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => go('dashboard')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] hover:bg-white/70 dark:hover:bg-white/5"
            >
              {t.dashboard}
            </button>
            <button
              type="button"
              onClick={() => go('achievements')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] hover:bg-white/70 dark:hover:bg-white/5"
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => go('settings')}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] hover:bg-white/70 dark:hover:bg-white/5"
            >
              Settings
            </button>
          </nav>
          <div className="pt-3 border-t border-[#1769FF]/12 dark:border-white/10 flex gap-2">
            {profile.isAuthenticated ? (
              <>
                <GlassButton onClick={() => go('profile')} className="flex-1 py-2.5 text-sm">
                  {profile.username}
                </GlassButton>
                {onLogOut && (
                  <GlassButton
                    variant="glass"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogOut();
                    }}
                    className="py-2.5 px-4 text-sm"
                  >
                    Log Out
                  </GlassButton>
                )}
              </>
            ) : guestActive ? (
              <>
                <GlassButton
                  onClick={() => go('auth', { authMode: 'signup' })}
                  className="flex-1 py-2.5 text-sm"
                >
                  {t.signUp}
                </GlassButton>
                {onLogOut && (
                  <GlassButton
                    variant="glass"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogOut();
                    }}
                    className="py-2.5 px-4 text-sm"
                  >
                    Log Out
                  </GlassButton>
                )}
              </>
            ) : (
              <>
                <GlassButton
                  variant="glass"
                  onClick={() => go('auth', { authMode: 'login' })}
                  className="flex-1 py-2.5 text-sm"
                >
                  {t.login}
                </GlassButton>
                <GlassButton
                  onClick={() => go('auth', { authMode: 'signup' })}
                  className="flex-1 py-2.5 text-sm"
                >
                  {t.signUp}
                </GlassButton>
              </>
            )}
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

export function Footer({ onNavigate }: { onNavigate: (route: PageRoute) => void }) {
  return (
    <footer className="mt-12 px-3 sm:px-6 pb-6">
      <div className="max-w-7xl mx-auto rr-glass-card rounded-3xl px-6 sm:px-10 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <RouteRiddleLogo size="md" animated={false} />
            <p className="text-sm text-[#637795] dark:text-[#A6B1C8] max-w-md leading-relaxed">
              Find your path. Challenge your mind. A blue-and-white glassmorphism path-finding platform engineered for clarity, elegance, and real algorithmic gameplay.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#102447] dark:text-[#F5F7FF] mb-3">Play</h3>
            <ul className="space-y-2 text-sm text-[#637795] dark:text-[#A6B1C8]">
              <li><button type="button" onClick={() => onNavigate('levels')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Explore Levels</button></li>
              <li><button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Player Dashboard</button></li>
              <li><button type="button" onClick={() => onNavigate('instructions')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Hints &amp; Instructions</button></li>
              <li><button type="button" onClick={() => onNavigate('achievements')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Achievements</button></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#102447] dark:text-[#F5F7FF] mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-[#637795] dark:text-[#A6B1C8]">
              <li><button type="button" onClick={() => onNavigate('leaderboard')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Leaderboard</button></li>
              <li><button type="button" onClick={() => onNavigate('profile')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Player Profile</button></li>
              <li><button type="button" onClick={() => onNavigate('settings')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">Settings</button></li>
              <li><button type="button" onClick={() => onNavigate('about')} className="hover:text-[#1769FF] dark:hover:text-[#398BFF] cursor-pointer">About &amp; Help</button></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-[#1769FF]/12 dark:border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#637795] dark:text-[#A6B1C8]">
          <span>© {new Date().getFullYear()} RouteRiddle. Progress saved locally in your browser.</span>
          <span>Beyond the Interface</span>
        </div>
      </div>
    </footer>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const icon =
            toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#20C997] shrink-0" />
            ) : toast.type === 'error' ? (
              <XCircle className="w-4 h-4 text-[#F05265] shrink-0" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-[#1769FF] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-[#398BFF] shrink-0" />
            );

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto rr-glass-modal flex items-start gap-2.5 px-4 py-3 rounded-2xl text-[#102447] dark:text-[#F5F7FF]"
            >
              <div className="mt-0.5">{icon}</div>
              <p className="text-sm leading-snug flex-1">{toast.text}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#637795] hover:text-[#102447] dark:hover:text-white min-w-[32px] min-h-[32px] -m-1.5 inline-flex items-center justify-center rounded-lg shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rr-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102447]/35 dark:bg-[#080D1B]/72 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rr-glass-modal rounded-3xl p-6 sm:p-7"
          >
            <h2 id="rr-modal-title" className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">{message}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <GlassButton variant="glass" onClick={onCancel} className="px-4 py-2 text-sm">
                {cancelLabel}
              </GlassButton>
              <GlassButton
                variant={destructive ? 'danger' : 'primary'}
                onClick={onConfirm}
                className="px-4 py-2 text-sm"
              >
                {confirmLabel}
              </GlassButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
