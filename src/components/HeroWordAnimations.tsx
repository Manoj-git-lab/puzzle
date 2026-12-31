import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Honors both the OS prefers-reduced-motion setting and the in-app
 * Motion dropdown (html.reduce-motion / html.force-motion).
 */
export function useEffectiveReducedMotion(): boolean {
  const osReduced = useReducedMotion();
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

  if (clsState === 'reduce') return true;
  if (clsState === 'force') return false;
  return Boolean(osReduced);
}

/** Latches true once the intro closes so hero entrances play strictly once after intro. */
function useStartOnceAfterIntro(introOpen: boolean): boolean {
  const [started, setStarted] = useState(!introOpen);
  useEffect(() => {
    if (!introOpen && !started) {
      setStarted(true);
    }
  }, [introOpen, started]);
  return started;
}

function PawPrintSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="12" cy="15.2" rx="4.4" ry="3.8" />
      <circle cx="7.2" cy="9.4" r="1.95" />
      <circle cx="10.6" cy="7.2" r="1.95" />
      <circle cx="14.2" cy="7.4" r="1.9" />
      <circle cx="17.2" cy="9.8" r="1.8" />
    </svg>
  );
}

/**
 * Small label above the hero heading: fades in while letters settle closer together.
 */
export function HeroEyebrowReveal({
  text,
  introOpen,
  className = '',
}: {
  text: string;
  introOpen: boolean;
  className?: string;
}) {
  const reduced = useEffectiveReducedMotion();
  const started = useStartOnceAfterIntro(introOpen);

  if (reduced) {
    return <p className={className}>{text}</p>;
  }

  return (
    <motion.p
      className={className}
      initial={{ opacity: 0, letterSpacing: '0.06em', y: 4 }}
      animate={
        started
          ? { opacity: 1, letterSpacing: '0em', y: 0 }
          : { opacity: 0, letterSpacing: '0.06em', y: 4 }
      }
      transition={{ duration: 0.56, delay: 0.02, ease: EASE_SMOOTH }}
    >
      {text}
    </motion.p>
  );
}

/**
 * Main hero heading choreography (finishes within 2.0s after intro closes):
 * 1. "Draw the Path." — words slide up one by one; "Path." gets a soft moving gradient.
 * 2. "Save the Journey." — reveals behind a glowing path line sweeping left-to-right.
 * 3. "Reunite the Family." — outer words slide in from both sides to meet "the" in the middle;
 *    "Family." gets a soft moving gradient.
 * 4. Tiny paw-print trail walks under "Family." followed by a soft heart pop.
 */
export function HeroHeadlineReveal({
  introOpen,
  className = '',
}: {
  introOpen: boolean;
  className?: string;
}) {
  const reduced = useEffectiveReducedMotion();
  const started = useStartOnceAfterIntro(introOpen);

  if (reduced) {
    return (
      <h1 className={className}>
        Draw the Path. Save the Journey. Reunite the Family.
      </h1>
    );
  }

  return (
    <h1 className={className}>
      <span className="sr-only">
        Draw the Path. Save the Journey. Reunite the Family.
      </span>

      <span aria-hidden="true" className="block">
        {/* Line 1: Words slide up one by one */}
        <span className="block">
          {[
            { text: 'Draw', delay: 0.08, highlight: false },
            { text: 'the', delay: 0.16, highlight: false },
            { text: 'Path.', delay: 0.25, highlight: true },
          ].map((word, idx) => (
            <React.Fragment key={word.text}>
              <span className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
                <motion.span
                  className={`inline-block will-change-transform ${
                    word.highlight ? 'rr-word-gradient-shift' : ''
                  }`}
                  initial={{ y: '108%', opacity: 0 }}
                  animate={
                    started ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }
                  }
                  transition={{ duration: 0.4, delay: word.delay, ease: EASE_SMOOTH }}
                >
                  {word.text}
                </motion.span>
              </span>
              {idx < 2 ? ' ' : null}
            </React.Fragment>
          ))}
        </span>

        {/* Line 2: Reveals behind a glowing path line sweeping across */}
        <span className="block mt-[0.04em]">
          <span className="relative inline-block max-w-full align-bottom pb-[0.08em] -mb-[0.08em]">
            <motion.span
              className="inline-block"
              initial={{ clipPath: 'inset(-10% 100% -10% 0%)', opacity: 0.99 }}
              animate={
                started
                  ? { clipPath: 'inset(-10% 0% -10% 0%)', opacity: 1 }
                  : { clipPath: 'inset(-10% 100% -10% 0%)', opacity: 0.99 }
              }
              transition={{ duration: 0.6, delay: 0.46, ease: EASE_SMOOTH }}
            >
              Save the Journey.
            </motion.span>

            {/* Glowing path line leading edge sweeping strictly via transform/opacity */}
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute top-[6%] bottom-[14%] left-0 w-full overflow-hidden"
              initial={{ opacity: 0 }}
              animate={
                started
                  ? { opacity: [0, 1, 1, 0] }
                  : { opacity: 0 }
              }
              transition={{
                duration: 0.64,
                delay: 0.45,
                times: [0, 0.08, 0.84, 1],
                ease: 'linear',
              }}
            >
              <motion.span
                className="relative block h-full w-full will-change-transform"
                initial={{ x: '-100%' }}
                animate={started ? { x: '0%' } : { x: '-100%' }}
                transition={{ duration: 0.6, delay: 0.46, ease: EASE_SMOOTH }}
              >
                {/* Soft glowing horizontal path trail */}
                <span className="absolute right-[3px] top-1/2 -translate-y-1/2 h-[3px] w-20 sm:w-28 rounded-full bg-gradient-to-r from-transparent via-[#398BFF]/75 to-[#FFFFFF]" />
                {/* Crisp glowing leading spark cursor */}
                <span className="absolute right-0 top-[6%] bottom-[6%] w-[3.5px] rounded-full bg-gradient-to-b from-[#20C997] via-[#FFFFFF] to-[#1769FF] shadow-[0_0_12px_2px_rgba(57,139,255,0.85)]" />
              </motion.span>
            </motion.span>
          </span>
        </span>

        {/* Line 3: Words arrive from both sides and meet in the middle */}
        <span className="block mt-[0.04em] overflow-x-clip">
          <span className="inline-flex flex-wrap items-baseline gap-x-[0.26em] max-w-full">
            <motion.span
              className="inline-block will-change-transform"
              initial={{ x: -28, opacity: 0 }}
              animate={started ? { x: 0, opacity: 1 } : { x: -28, opacity: 0 }}
              transition={{ duration: 0.48, delay: 0.86, ease: EASE_SMOOTH }}
            >
              Reunite
            </motion.span>

            <motion.span
              className="inline-block will-change-transform"
              initial={{ y: 12, scale: 0.92, opacity: 0 }}
              animate={
                started
                  ? { y: 0, scale: 1, opacity: 1 }
                  : { y: 12, scale: 0.92, opacity: 0 }
              }
              transition={{ duration: 0.42, delay: 0.94, ease: EASE_SMOOTH }}
            >
              the
            </motion.span>

            {/* Anchored container for "Family." + decorative paw trail & heart pop */}
            <span className="relative inline-block">
              <motion.span
                className="inline-block rr-word-gradient-shift will-change-transform"
                initial={{ x: 28, opacity: 0 }}
                animate={started ? { x: 0, opacity: 1 } : { x: 28, opacity: 0 }}
                transition={{ duration: 0.48, delay: 0.86, ease: EASE_SMOOTH }}
              >
                Family.
              </motion.span>

              {/* Paw-print trail walking under "Family" + soft heart pop (zero layout jump) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-[96%] flex items-center gap-1.5 sm:gap-2 pt-0.5"
              >
                {[
                  { rotate: -14, offsetY: 1, delay: 1.32 },
                  { rotate: 12, offsetY: -2, delay: 1.43 },
                  { rotate: -10, offsetY: 1, delay: 1.54 },
                  { rotate: 14, offsetY: -2, delay: 1.65 },
                ].map((paw, idx) => (
                  <motion.span
                    key={idx}
                    className="inline-flex text-[#1769FF] dark:text-[#398BFF] will-change-transform"
                    initial={{ opacity: 0, scale: 0.4, y: paw.offsetY + 4, rotate: paw.rotate }}
                    animate={
                      started
                        ? { opacity: [0, 0.95, 0.72], scale: [0.4, 1.12, 1], y: paw.offsetY, rotate: paw.rotate }
                        : { opacity: 0, scale: 0.4, y: paw.offsetY + 4, rotate: paw.rotate }
                    }
                    transition={{ duration: 0.28, delay: paw.delay, ease: EASE_SMOOTH }}
                  >
                    <PawPrintSvg className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </motion.span>
                ))}

                <motion.span
                  className="inline-flex text-[#F05265] ml-0.5 will-change-transform"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={
                    started
                      ? { opacity: [0, 1, 0.95], scale: [0, 1.28, 1] }
                      : { opacity: 0, scale: 0 }
                  }
                  transition={{ duration: 0.26, delay: 1.74, ease: EASE_SMOOTH }}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 sm:w-4 sm:h-4">
                    <path d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 3.7 1.2 5.5 3.1C13.8 6.2 15.3 5 17.5 5 21.5 5 23.5 9 21.5 12.5 19 16.5 12 21 12 21z" />
                  </svg>
                </motion.span>
              </span>
            </span>
          </span>
        </span>
      </span>
    </h1>
  );
}

/**
 * Hero description: reveals line/phrase by line with a gentle blur-to-clear effect.
 * Zero layout jumps, natural word wrapping on 360px, full sentence readable by screen readers.
 */
export function HeroDescriptionReveal({
  lines,
  introOpen,
  className = '',
}: {
  lines: string[];
  introOpen: boolean;
  className?: string;
}) {
  const reduced = useEffectiveReducedMotion();
  const started = useStartOnceAfterIntro(introOpen);
  const fullText = lines.join(' ');

  if (reduced) {
    return <p className={className}>{fullText}</p>;
  }

  return (
    <p className={className}>
      <span className="sr-only">{fullText}</span>
      <span aria-hidden="true">
        {lines.map((line, idx) => (
          <React.Fragment key={idx}>
            <motion.span
              className="inline"
              initial={{ opacity: 0, filter: 'blur(5px)' }}
              animate={
                started
                  ? { opacity: 1, filter: 'blur(0px)' }
                  : { opacity: 0, filter: 'blur(5px)' }
              }
              transition={{
                duration: 0.48,
                delay: 0.68 + idx * 0.19,
                ease: EASE_SMOOTH,
              }}
            >
              {line}
            </motion.span>
            {idx < lines.length - 1 ? ' ' : null}
          </React.Fragment>
        ))}
      </span>
    </p>
  );
}

/**
 * Section heading: words rise smoothly into place once when scrolled into view.
 */
export function ScrollWordHeading({
  as = 'h2',
  text,
  highlightWords = [],
  className = '',
}: {
  as?: 'h2' | 'h3';
  text: string;
  highlightWords?: string[];
  className?: string;
}) {
  const reduced = useEffectiveReducedMotion();
  const Tag = as;

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  const words = text.split(' ').filter(Boolean);
  const normalizedHighlights = new Set(highlightWords.map((w) => w.toLowerCase()));

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="inline"
      >
        {words.map((word, idx) => {
          const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
          const isHighlight = normalizedHighlights.has(clean);
          return (
            <React.Fragment key={`${word}-${idx}`}>
              <span className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
                <motion.span
                  className={`inline-block will-change-transform ${
                    isHighlight ? 'rr-word-gradient-shift' : ''
                  }`}
                  variants={{
                    hidden: { y: '105%', opacity: 0 },
                    visible: {
                      y: '0%',
                      opacity: 1,
                      transition: {
                        duration: 0.38,
                        delay: Math.min(idx * 0.04, 0.32),
                        ease: EASE_SMOOTH,
                      },
                    },
                  }}
                >
                  {word}
                </motion.span>
              </span>
              {idx < words.length - 1 ? ' ' : null}
            </React.Fragment>
          );
        })}
      </motion.span>
    </Tag>
  );
}
