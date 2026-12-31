import React, { useCallback, useEffect, useRef, useState } from 'react';

export type CircleActionVariant = 'undo' | 'reset' | 'hint';

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

interface GameActionCircleButtonProps {
  variant: CircleActionVariant;
  ariaLabel: string;
  tooltip: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const root = document.documentElement;
  if (root.classList.contains('reduce-motion')) return true;
  if (root.classList.contains('force-motion')) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Icon-only 52px circular game action button for Undo, Reset, and Hint.
 * Uses color-coded glow on pointer hover and keyboard focus, plus a brief
 * ripple, press-down, glow pulse, and symbol animation on click/tap without
 * leaving hover glow stuck on touch devices.
 */
export function GameActionCircleButton({
  variant,
  ariaLabel,
  tooltip,
  disabled = false,
  onClick,
  children,
}: GameActionCircleButtonProps) {
  const [pulsing, setPulsing] = useState(false);
  const [ripple, setRipple] = useState<RippleItem | null>(null);
  const rippleIdRef = useRef(0);
  const pulseTimerRef = useRef<number | null>(null);
  const rippleTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (rippleTimerRef.current !== null) {
      window.clearTimeout(rippleTimerRef.current);
      rippleTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (disabled) {
      clearTimers();
      setPulsing(false);
      setRipple(null);
    }
  }, [disabled, clearTimers]);

  const spawnRipple = useCallback((clientX: number, clientY: number, el: HTMLButtonElement) => {
    if (prefersReducedMotion()) return;
    const rect = el.getBoundingClientRect();
    const x = clientX > 0 ? clientX - rect.left : rect.width / 2;
    const y = clientY > 0 ? clientY - rect.top : rect.height / 2;
    const id = ++rippleIdRef.current;
    setRipple({ id, x, y });
    if (rippleTimerRef.current !== null) window.clearTimeout(rippleTimerRef.current);
    rippleTimerRef.current = window.setTimeout(() => {
      setRipple((curr) => (curr && curr.id === id ? null : curr));
      rippleTimerRef.current = null;
    }, 280);
  }, []);

  const triggerPulse = useCallback(() => {
    if (prefersReducedMotion()) return;
    setPulsing(false);
    // Restart animation cleanly on rapid repeated clicks
    requestAnimationFrame(() => {
      setPulsing(true);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => {
        setPulsing(false);
        pulseTimerRef.current = null;
      }, 280);
    });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    spawnRipple(e.clientX, e.clientY, e.currentTarget);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    // Keyboard activation (Enter/Space) fires click with detail === 0
    if (e.detail === 0) {
      spawnRipple(0, 0, e.currentTarget);
    }
    triggerPulse();
    onClick();
  };

  return (
    <span className="rr-circle-btn-wrap relative inline-flex shrink-0 items-center justify-center">
      <button
        type="button"
        data-no-fx="true"
        data-circle-action={variant}
        data-pulsing={pulsing && !disabled ? 'true' : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        className={`rr-circle-btn rr-circle-btn-${variant} w-[52px] h-[52px] rounded-full inline-flex items-center justify-center relative select-none touch-manipulation ${
          disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
        }`}
      >
        <span className="rr-circle-ripple-layer" aria-hidden="true">
          {ripple && !disabled && (
            <span
              key={ripple.id}
              className="rr-circle-ripple-dot"
              style={{ left: ripple.x, top: ripple.y }}
            />
          )}
        </span>
        <span className="rr-circle-icon relative z-10 inline-flex items-center justify-center">
          {children}
        </span>
      </button>
      {!disabled && (
        <span
          aria-hidden="true"
          className="rr-circle-tooltip pointer-events-none"
        >
          {tooltip}
        </span>
      )}
    </span>
  );
}
