import { useContext, useEffect, useState } from 'react';
import { MotionConfigContext } from 'framer-motion';

export function isEffectiveReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const root = document.documentElement;
  if (root.classList.contains('reduce-motion')) return true;
  if (root.classList.contains('force-motion')) return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Reactively tracks the OS prefers-reduced-motion media query.
 */
export function useOsPrefersReducedMotion(): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return matches;
}

/**
 * Unified reduced-motion hook honoring the in-app Animations setting
 * (html.reduce-motion / html.force-motion and MotionConfig reducedMotion).
 * Only consults OS prefers-reduced-motion when reducedMotion is 'user'.
 */
export function useEffectiveReducedMotion(): boolean {
  const { reducedMotion } = useContext(MotionConfigContext);
  const osReduced = useOsPrefersReducedMotion();
  const [clsState, setClsState] = useState<'default' | 'reduce' | 'force'>(() => {
    if (typeof document === 'undefined') return 'default';
    if (document.documentElement.classList.contains('reduce-motion')) return 'reduce';
    if (document.documentElement.classList.contains('force-motion')) return 'force';
    return 'default';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    const sync = () => {
      if (html.classList.contains('reduce-motion')) setClsState('reduce');
      else if (html.classList.contains('force-motion')) setClsState('force');
      else setClsState('default');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  if (clsState === 'reduce' || reducedMotion === 'always') return true;
  if (clsState === 'force' || reducedMotion === 'never') return false;
  return osReduced;
}
