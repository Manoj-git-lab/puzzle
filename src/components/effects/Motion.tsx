import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  isEffectiveReducedMotion,
  useEffectiveReducedMotion,
} from '../../lib/useEffectiveReducedMotion';

export type ActionButtonState = 'idle' | 'loading' | 'success' | 'error';

const EASE_OUT_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Sets `data-page-hidden="true"` on <html> while the tab is backgrounded so
 * looping ambient CSS animations pause immediately and save battery/CPU.
 */
export function usePageVisibilityPause() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      document.documentElement.dataset.pageHidden = document.hidden ? 'true' : 'false';
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      delete document.documentElement.dataset.pageHidden;
    };
  }, []);
}

/**
 * Tracks whether a DOM element is visible in the viewport so off-screen
 * timers and preview loops pause automatically.
 */
export function useInViewport(
  ref: React.RefObject<Element | null>,
  rootMargin = '80px'
): boolean {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin, threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}

/**
 * Installs a single delegated pointerdown ripple listener so every enabled
 * button across the app displays a fast (<280ms), GPU-composited ripple
 * expanding from the exact click/tap point without ever delaying clicks.
 */
export function useGlobalButtonRipple(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const timers = new Set<number>();

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isEffectiveReducedMotion()) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (!btn) return;
      if (btn.disabled) return;
      if (btn.dataset.node !== undefined) return; // Never ripple maze board grid tiles
      if (btn.dataset.noRipple === 'true') return;
      if (btn.dataset.noFx === 'true') return;
      if (document.body.dataset.drawing === 'true') return;

      const rect = btn.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // Keep button positioned so the ripple stays inside its visual bounds
      const hostStyle = window.getComputedStyle(btn);
      if (hostStyle.position === 'static') {
        btn.classList.add('rr-ripple-host');
      }

      let layer = btn.querySelector<HTMLElement>(':scope > .rr-ripple-layer');
      if (!layer) {
        layer = document.createElement('span');
        layer.className = 'rr-ripple-layer';
        layer.setAttribute('aria-hidden', 'true');
        btn.prepend(layer);
      }

      const size = Math.max(rect.width, rect.height) * 1.15;
      const x = e.clientX > 0 || e.clientY > 0 ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientX > 0 || e.clientY > 0 ? e.clientY - rect.top : rect.height / 2;

      const dot = document.createElement('span');
      dot.className = 'rr-ripple-dot';
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      layer.appendChild(dot);

      const tid = window.setTimeout(() => {
        timers.delete(tid);
        dot.remove();
        if (layer && layer.childElementCount === 0) {
          layer.remove();
        }
      }, 280);
      timers.add(tid);
    };

    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      timers.forEach((tid) => window.clearTimeout(tid));
      timers.clear();
    };
  }, [enabled]);
}

/**
 * Gentle transform + opacity reveal as headings and cards scroll into view.
 * Animates once, stays short, settles to visible cleanly, and honors reduced motion.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 12,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const prefersReduced = useEffectiveReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.28, delay: Math.min(delay, 0.24), ease: EASE_OUT_SMOOTH }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle three-paw trail shown inside Start Playing buttons on hover/focus.
 * Uses only transform & opacity, strictly under 280ms total.
 */
export function PawPrintTrail() {
  return (
    <span aria-hidden="true" className="rr-paw-trail pointer-events-none">
      {[0, 1, 2].map((i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={`rr-paw-print rr-paw-print-${i}`}
          fill="currentColor"
        >
          <circle cx="7.5" cy="8.5" r="2.1" />
          <circle cx="12" cy="6.2" r="2.1" />
          <circle cx="16.5" cy="8.5" r="2.1" />
          <path d="M12 10.6c-3.1 0-5.4 2.2-5.4 4.8 0 1.9 1.4 3.2 3.1 3.2.9 0 1.6-.4 2.3-.4s1.4.4 2.3.4c1.7 0 3.1-1.3 3.1-3.2 0-2.6-2.3-4.8-5.4-4.8Z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Path-drawing loading animation using SVG pathLength and a traveling beacon dot.
 * Only uses transform and opacity/stroke-dashoffset for smooth low-end phone playback.
 */
export function PathDrawingLoader({
  label = 'Finding the route...',
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  const prefersReduced = useEffectiveReducedMotion();
  const pathD = 'M 14 50 L 42 50 L 42 18 L 78 18 L 78 50 L 106 50 L 106 24 L 126 24';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center ${compact ? 'gap-2 py-4' : 'gap-4 py-12'}`}
    >
      <svg
        viewBox="0 0 140 68"
        className={compact ? 'w-24 h-12 overflow-visible' : 'w-36 h-16 overflow-visible'}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rr-loader-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C5CFF" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        {/* Subtle guide track */}
        <path
          d={pathD}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-slate-300 dark:text-slate-700/80"
        />
        {/* Animated drawn violet-to-cyan route */}
        <motion.path
          d={pathD}
          fill="none"
          stroke="url(#rr-loader-grad)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0.08, opacity: 0.7 }}
          animate={
            prefersReduced
              ? { pathLength: 1, opacity: 1 }
              : { pathLength: [0.08, 1, 1], opacity: [0.75, 1, 0.35] }
          }
          transition={{
            duration: 1.45,
            repeat: Infinity,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
        {/* Start dot */}
        <circle cx="14" cy="50" r="6" fill="#7C5CFF" />
        {/* End dot pulse */}
        <motion.circle
          cx="126"
          cy="24"
          r="6"
          fill="#22D3EE"
          animate={prefersReduced ? undefined : { scale: [1, 1.24, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '126px 24px' }}
        />
      </svg>
      {label && (
        <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</span>
      )}
    </div>
  );
}
