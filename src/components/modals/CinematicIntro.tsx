import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FastForward,
  Heart,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../../game/audio';
import { ASSETS } from '../../game/data';
import { AnimalCharacter } from '../art/AnimalCharacters';

const TITLE_LETTERS = 'ROUTERIDDLE'.split('');
const INTRO_MUTED_KEY = 'routeriddle_intro_muted';
const STORY_DURATION_MS = 15000;

const MAIN_PATH_D =
  'M 95,144 C 195,144 205,46 335,52 C 465,58 450,168 580,162 C 710,156 715,58 840,70 C 925,78 955,144 1005,144';

const DECOY_BRANCHES = [
  'M 190,115 C 215,165 280,185 350,158',
  'M 415,92 C 455,28 565,24 625,68',
  'M 645,148 C 705,198 815,192 865,134',
  'M 250,55 C 275,18 335,16 372,32',
];

type StoryChapter = 'tap' | 'lost' | 'draw' | 'reunion';

const CHAPTER_CAPTION: Record<Exclude<StoryChapter, 'tap'>, { tag: string; line: string }> = {
  lost: {
    tag: 'Chapter 1 · Lost',
    line: 'A little fox wandered off beneath the stars...',
  },
  draw: {
    tag: 'Chapter 2 · The Path',
    line: 'A glowing trail lights the way home.',
  },
  reunion: {
    tag: 'Chapter 3 · Reunited',
    line: 'Every path leads to a reunion.',
  },
};

interface StarSpec {
  id: number;
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
}

interface ParticleSpec {
  id: number;
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
}

interface BurstSpec {
  id: number;
  bx: number;
  by: number;
  size: number;
  color: string;
  isStar: boolean;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function readSavedMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(INTRO_MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

function saveMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(INTRO_MUTED_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

interface CinematicIntroProps {
  reducedMotion: boolean;
  onPlayAdventure: () => void;
  onHowToPlay: () => void;
  onSkip: () => void;
}

export function CinematicIntro({
  reducedMotion,
  onPlayAdventure,
  onHowToPlay,
  onSkip,
}: CinematicIntroProps) {
  // Default sound ON unless the user previously chose Mute (remembered across visits).
  const [soundOn, setSoundOn] = useState<boolean>(() => !readSavedMuted());
  const [chapter, setChapter] = useState<StoryChapter>('tap');
  const [exiting, setExiting] = useState<'none' | 'play' | 'howto' | 'skip'>('none');

  // Direct DOM refs for 60fps transform/stroke updates without React re-renders
  const haloPathRef = useRef<SVGPathElement | null>(null);
  const corePathRef = useRef<SVGPathElement | null>(null);
  const threadPathRef = useRef<SVGPathElement | null>(null);
  const cometGroupRef = useRef<SVGGElement | null>(null);
  const foxElRef = useRef<HTMLDivElement | null>(null);
  const babyElRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const nebulaARef = useRef<HTMLDivElement | null>(null);
  const nebulaBRef = useRef<HTMLDivElement | null>(null);
  const starsRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);

  const pathLengthRef = useRef<number>(1120);
  const foxFacingRef = useRef<'right' | 'left'>('right');
  const exitTimerRef = useRef<number | null>(null);
  const soundOnRef = useRef<boolean>(soundOn);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const stars = useMemo<StarSpec[]>(() => {
    const r = seededRand(4217);
    return Array.from({ length: 32 }, (_, id) => ({
      id,
      left: r() * 100,
      top: r() * 78,
      size: 1.5 + r() * 2.6,
      delay: r() * 4.2,
      duration: 2.6 + r() * 3.0,
    }));
  }, []);

  const particles = useMemo<ParticleSpec[]>(() => {
    const r = seededRand(8831);
    const palette = ['#FFFFFF', '#8CC4FF', '#398BFF', '#20C997', '#DCEBFF'];
    return Array.from({ length: 12 }, (_, id) => ({
      id,
      left: 6 + r() * 88,
      top: 18 + r() * 72,
      size: 3 + r() * 4.5,
      delay: r() * 5.0,
      duration: 6.2 + r() * 4.2,
      color: palette[id % palette.length],
    }));
  }, []);

  const bursts = useMemo<BurstSpec[]>(() => {
    const palette = ['#FFFFFF', '#398BFF', '#7CC4FF', '#20C997', '#FBBF24'];
    return Array.from({ length: 20 }, (_, id) => {
      const angle = (id / 20) * Math.PI * 2 + (id % 2) * 0.14;
      const dist = 42 + (id % 3) * 24;
      return {
        id,
        bx: Math.round(Math.cos(angle) * dist),
        by: Math.round(Math.sin(angle) * dist),
        size: id % 4 === 0 ? 10 : 6 + (id % 3) * 2,
        color: palette[id % palette.length],
        isStar: id % 3 === 0,
      };
    });
  }, []);

  // Measure path length whenever SVG is mounted
  useEffect(() => {
    if (corePathRef.current) {
      try {
        pathLengthRef.current = corePathRef.current.getTotalLength();
      } catch {
        pathLengthRef.current = 1120;
      }
    }
  }, [chapter]);

  const applyFrame = useCallback((pathProgress: number, storyProgress: number, lostT: number) => {
    const clampedPath = Math.max(0, Math.min(1, pathProgress));
    const dashOffset = String((1 - clampedPath) * 1000);

    if (haloPathRef.current) haloPathRef.current.style.strokeDashoffset = dashOffset;
    if (corePathRef.current) corePathRef.current.style.strokeDashoffset = dashOffset;
    if (threadPathRef.current) threadPathRef.current.style.strokeDashoffset = dashOffset;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, storyProgress))})`;
    }

    // Baby fox gently wanders out to the clearing during Chapter 1 (lost)
    if (babyElRef.current) {
      const driftX = (1 - lostT) * -46;
      const scale = clampedPath >= 0.995 ? 1.08 : 0.96;
      const nudge = clampedPath >= 0.995 ? 14 : 0;
      babyElRef.current.style.opacity = storyProgress > 0.04 ? '1' : '0.35';
      babyElRef.current.style.transform = `translate3d(calc(-50% + ${driftX + nudge}px), calc(-50% - 8px), 0) scale(${scale})`;
    }

    const el = corePathRef.current;
    const totalLen = pathLengthRef.current || 1120;
    if (!el) return;

    try {
      const tip = el.getPointAtLength(clampedPath * totalLen);
      if (cometGroupRef.current) {
        const showComet = clampedPath > 0.01 && clampedPath < 0.995;
        cometGroupRef.current.style.opacity = showComet ? '1' : '0';
        cometGroupRef.current.setAttribute('transform', `translate(${tip.x.toFixed(1)}, ${tip.y.toFixed(1)})`);
      }

      const clampedFox = Math.max(0, Math.min(1, clampedPath - 0.045));
      const fox = el.getPointAtLength(clampedFox * totalLen);
      const ahead = el.getPointAtLength(Math.min(1, clampedFox + 0.012) * totalLen);
      const facing: 'right' | 'left' = ahead.x >= fox.x ? 'right' : 'left';
      foxFacingRef.current = facing;

      if (foxElRef.current && stageBoxRef.current) {
        const rect = stageBoxRef.current.getBoundingClientRect();
        const fx = (fox.x / 1100) * rect.width;
        const fy = (fox.y / 220) * rect.height;
        const nudge = clampedPath >= 0.995 ? -14 : 0;
        const flip = facing === 'left' ? -1 : 1;
        foxElRef.current.style.opacity = '1';
        foxElRef.current.style.transform = `translate3d(${(fx + nudge).toFixed(1)}px, ${(fy - 10).toFixed(1)}px, 0) translate(-50%, -50%) scaleX(${flip})`;
      }
    } catch {
      // ignore before paint
    }
  }, []);

  const storyStarted = chapter !== 'tap';

  // Run the 15-second animated story after user taps "Tap to Begin"
  useEffect(() => {
    if (!storyStarted) return;

    if (reducedMotion) {
      applyFrame(1, 1, 1);
      setChapter('reunion');
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    // 15-second story timing:
    // 0s -> 4.5s  : Baby fox gets lost
    // 4.5s -> 10.5s: Glowing path draws itself & parent follows
    // 10.5s -> 15s : Family reunites with celebration + title reveal
    const LOST_END = 4500;
    const DRAW_END = 10500;

    let enteredDraw = false;
    let enteredReunion = false;

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const storyProgress = Math.min(1, elapsed / STORY_DURATION_MS);
      const lostT = Math.min(1, elapsed / LOST_END);
      const drawRaw = (elapsed - LOST_END) / (DRAW_END - LOST_END);
      const t = Math.max(0, Math.min(1, drawRaw));
      const easedPath = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      if (!enteredDraw && elapsed >= LOST_END) {
        enteredDraw = true;
        setChapter('draw');
        audioEngine.playStoryPathCue();
      }

      if (!enteredReunion && elapsed >= DRAW_END) {
        enteredReunion = true;
        setChapter('reunion');
        audioEngine.playIntroReunion();
      }

      applyFrame(easedPath, storyProgress, lostT);

      if (elapsed < STORY_DURATION_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        applyFrame(1, 1, 1);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [storyStarted, reducedMotion, applyFrame]);

  // Immediate audio + timer cleanup when intro unmounts or closes
  useEffect(() => {
    return () => {
      audioEngine.stopIntroSoundscape();
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const stopAllAndExit = useCallback((kind: 'play' | 'howto' | 'skip', cb: () => void, delayMs: number) => {
    audioEngine.stopIntroSoundscape();
    setExiting(kind);
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
    exitTimerRef.current = window.setTimeout(cb, reducedMotion ? 40 : delayMs);
  }, [reducedMotion]);

  const handleSkip = useCallback(() => {
    if (exiting !== 'none') return;
    stopAllAndExit('skip', onSkip, 260);
  }, [exiting, onSkip, stopAllAndExit]);

  // Keyboard Escape skips cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && exiting === 'none') {
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exiting, handleSkip]);

  const handleTapToBegin = () => {
    // Unlock audio immediately on this user gesture; sound starts ON unless user previously muted.
    audioEngine.unlockAndStartIntroSound(soundOnRef.current);
    if (soundOnRef.current) {
      audioEngine.playStoryLostCue();
    }
    if (reducedMotion) {
      setChapter('reunion');
    } else {
      setChapter('lost');
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    saveMuted(!next);
    if (chapter === 'tap') {
      audioEngine.setIntroSoundEnabled(next);
      return;
    }
    audioEngine.setIntroSoundEnabled(next);
    if (next) {
      audioEngine.playIntroChime(659.25, 0.032);
    }
  };

  const handleMouseMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
    const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    if (nebulaARef.current) {
      nebulaARef.current.style.transform = `translate3d(${(nx * -22).toFixed(1)}px, ${(ny * -16).toFixed(1)}px, 0)`;
    }
    if (nebulaBRef.current) {
      nebulaBRef.current.style.transform = `translate3d(${(nx * 18).toFixed(1)}px, ${(ny * 14).toFixed(1)}px, 0)`;
    }
    if (starsRef.current) {
      starsRef.current.style.transform = `translate3d(${(nx * -12).toFixed(1)}px, ${(ny * -9).toFixed(1)}px, 0)`;
    }
  };

  const handlePlayAdventure = () => {
    if (exiting !== 'none') return;
    audioEngine.playIntroLaunch();
    stopAllAndExit('play', onPlayAdventure, 420);
  };

  const handleHowToPlay = () => {
    if (exiting !== 'none') return;
    audioEngine.playIntroChime(783.99, 0.032);
    stopAllAndExit('howto', onHowToPlay, 340);
  };

  const isReunited = chapter === 'reunion';
  const showButtons = chapter === 'reunion' || reducedMotion;
  const activeCaption = chapter === 'tap' ? null : CHAPTER_CAPTION[chapter];

  return (
    <div
      data-testid="cinematic-intro"
      onPointerMove={handleMouseMove}
      className={`fixed inset-0 z-[100] overflow-hidden select-none bg-[radial-gradient(ellipse_115%_85%_at_50%_18%,#E8F3FF_0%,#F4F9FF_48%,#FFFFFF_82%,#E6F1FF_100%)] dark:bg-[radial-gradient(ellipse_115%_85%_at_50%_18%,#1644A3_0%,#0A2056_42%,#051130_76%,#02081A_100%)] transition-[opacity,transform] ${
        exiting === 'play'
          ? 'duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] opacity-0 scale-[1.06]'
          : exiting === 'howto'
            ? 'duration-350 ease-out opacity-0 scale-[1.03]'
            : exiting === 'skip'
              ? 'duration-250 ease-out opacity-0'
              : 'duration-350 opacity-100 scale-100'
      }`}
    >
      {/* Background nebula + stars + particles (transform/opacity only) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          ref={nebulaARef}
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[92vw] max-w-[1120px] h-[64vh] rounded-full opacity-65 will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(57,139,255,0.48) 0%, rgba(23,105,255,0.18) 42%, transparent 72%)',
          }}
        />
        <div
          ref={nebulaBRef}
          className="absolute bottom-[-18%] right-[-10%] w-[70vw] max-w-[780px] h-[56vh] rounded-full opacity-50 will-change-transform"
          style={{
            background: 'radial-gradient(circle, rgba(32,201,151,0.3) 0%, rgba(32,201,151,0.08) 44%, transparent 72%)',
          }}
        />

        {/* Twinkling stars */}
        <div ref={starsRef} className="absolute inset-0 will-change-transform">
          {stars.map((star) => (
            <span
              key={star.id}
              className={`absolute rounded-full bg-[#1769FF]/35 dark:bg-white ${
                reducedMotion ? 'opacity-70' : 'animate-rr-intro-twinkle'
              }`}
              style={{
                left: `${star.left}%`,
                top: `${star.top}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: `${star.delay}s`,
                animationDuration: `${star.duration}s`,
              }}
            />
          ))}
        </div>

        {/* Floating luminous particles */}
        <div className="absolute inset-0">
          {particles.map((p) => (
            <span
              key={p.id}
              className={`absolute rounded-full ${
                reducedMotion ? 'opacity-40' : 'animate-rr-intro-particle'
              }`}
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: p.color,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            />
          ))}
        </div>

        {/* Soft diagonal light sweep once story begins */}
        {chapter !== 'tap' && !reducedMotion && (
          <div
            className="absolute top-[-10%] left-0 w-[38vw] min-w-[240px] h-[140vh] animate-rr-intro-sweep"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(57,139,255,0.08) 35%, rgba(220,235,255,0.3) 50%, rgba(57,139,255,0.08) 65%, transparent 100%)',
            }}
          />
        )}
      </div>

      {/* Top Controls: Mute (remembered) + Skip */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-8 pt-4 sm:pt-6">
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-[#102447]/80 dark:text-[#DCEBFF]/80 uppercase">
          <Sparkles className="w-3.5 h-3.5 text-[#1769FF] dark:text-[#7CC4FF]" aria-hidden="true" />
          <span className="hidden sm:inline">RouteRiddle Story</span>
          <span className="sm:hidden">Story</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            data-testid="intro-mute-btn"
            aria-label={soundOn ? 'Mute story sound' : 'Unmute story sound'}
            aria-pressed={!soundOn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/20 border border-[#1769FF]/20 dark:border-white/25 text-[#102447] dark:text-white text-xs font-semibold backdrop-blur-md shadow-sm cursor-pointer"
          >
            {soundOn ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#1769FF] dark:text-[#7CC4FF]" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[#526787] dark:text-white/75" />
                <span>Muted</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSkip}
            data-testid="skip-intro-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white dark:bg-white/12 dark:hover:bg-white/22 border border-[#1769FF]/20 dark:border-white/25 text-[#102447] dark:text-white/95 text-xs font-semibold backdrop-blur-md shadow-sm cursor-pointer"
          >
            <span>Skip</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Screen 1: "Tap to Begin" */}
      {chapter === 'tap' ? (
        <div className="relative z-10 h-[calc(100dvh-72px)] flex flex-col items-center justify-center px-6 text-center animate-rr-fade-up">
          <div className="relative mb-6">
            <div
              aria-hidden="true"
              className={`absolute -inset-6 rounded-full blur-2xl pointer-events-none ${
                reducedMotion ? 'opacity-60' : 'animate-rr-intro-halo'
              }`}
              style={{
                background:
                  'radial-gradient(circle, rgba(57,139,255,0.72) 0%, rgba(23,105,255,0.22) 55%, transparent 80%)',
              }}
            />
            <div className="relative p-2 rounded-[30px] bg-gradient-to-br from-white/35 via-[#DCEBFF]/18 to-[#1769FF]/30 border border-white/50 shadow-[0_24px_60px_-14px_rgba(57,139,255,0.7)] backdrop-blur-xl">
              <img
                src={ASSETS.logo}
                alt="RouteRiddle logo"
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-[22px] object-cover"
              />
            </div>
          </div>

          <h1 className="text-[clamp(2rem,6vw,3.6rem)] font-extrabold tracking-[0.08em] leading-none bg-gradient-to-b from-[#102447] via-[#1750BA] to-[#1769FF] dark:from-white dark:via-[#E8F2FF] dark:to-[#6FB0FF] bg-clip-text text-transparent">
            ROUTERIDDLE
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#3D5578] dark:text-[#DCEBFF]/85 max-w-sm">
            Every path leads to a reunion.
          </p>

          <button
            type="button"
            onClick={handleTapToBegin}
            data-testid="intro-tap-begin"
            className="rr-intro-shimmer-btn mt-8 inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl text-base font-extrabold tracking-wide text-white bg-gradient-to-r from-[#1769FF] via-[#2B7FFF] to-[#398BFF] border border-white/50 shadow-[0_18px_46px_-10px_rgba(23,105,255,0.55),inset_0_1px_0_rgba(255,255,255,0.55)] dark:shadow-[0_18px_46px_-10px_rgba(57,139,255,0.85),inset_0_1px_0_rgba(255,255,255,0.55)] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Tap to Begin</span>
          </button>

          <p className="mt-4 text-xs text-[#526787] dark:text-[#DCEBFF]/65">
            {soundOn ? '15-second story intro with sound' : '15-second story intro (muted)'}
          </p>
        </div>
      ) : (
        /* Screen 2: 15-Second Animated Story */
        <div className="relative z-10 h-[calc(100dvh-72px)] flex flex-col items-center justify-center px-4 sm:px-6 pb-10">
          {/* Compact Logo + Title Reveal */}
          <div className="flex flex-col items-center text-center mb-2 sm:mb-4">
            <div
              className={`relative p-1.5 rounded-[22px] bg-gradient-to-br from-white/35 via-[#DCEBFF]/18 to-[#1769FF]/30 border border-white/45 backdrop-blur-xl mb-3 ${
                reducedMotion ? '' : 'animate-rr-intro-logo-in'
              }`}
            >
              <img
                src={ASSETS.logo}
                alt="RouteRiddle logo"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-[16px] object-cover"
              />
            </div>

            <h1
              aria-label="ROUTERIDDLE"
              className="flex items-center justify-center flex-wrap gap-0.5 sm:gap-1 text-[clamp(1.9rem,5.5vw,3.9rem)] font-extrabold tracking-[0.08em] leading-none"
            >
              {TITLE_LETTERS.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  className={`inline-block bg-gradient-to-b from-[#102447] via-[#1750BA] to-[#1769FF] dark:from-white dark:via-[#E8F2FF] dark:to-[#6FB0FF] bg-clip-text text-transparent ${
                    reducedMotion ? 'opacity-100' : 'animate-rr-intro-letter'
                  }`}
                  style={{ animationDelay: `${idx * 45}ms` }}
                >
                  {char}
                </span>
              ))}
            </h1>

            {/* Story Chapter Caption */}
            {activeCaption && (
              <div
                key={chapter}
                className="mt-3 min-h-[44px] flex flex-col items-center animate-rr-fade-up"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#1769FF] dark:text-[#7CC4FF]">
                  {activeCaption.tag}
                </span>
                <p className="mt-0.5 text-sm sm:text-base italic text-[#3D5578] dark:text-[#DCEBFF]/92">
                  {activeCaption.line}
                </p>
              </div>
            )}
          </div>

          {/* 15s Story Stage: Lost Baby -> Drawn Path -> Reunion */}
          <div className="relative w-full max-w-[900px] my-5 sm:my-6 px-1 sm:px-0">
            <div ref={stageBoxRef} className="relative w-full aspect-[5/1]">
              <svg
                viewBox="0 0 1100 220"
                preserveAspectRatio="xMidYMid meet"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="rr-intro-path-grad"
                    gradientUnits="userSpaceOnUse"
                    x1="90"
                    y1="50"
                    x2="1010"
                    y2="165"
                  >
                    <stop offset="0%" stopColor="#20C997" />
                    <stop offset="48%" stopColor="#398BFF" />
                    <stop offset="100%" className="text-[#1769FF] dark:text-white" stopColor="currentColor" />
                  </linearGradient>
                </defs>

                {DECOY_BRANCHES.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    className="text-[#1769FF]/30 dark:text-[#8CC4FF]/25"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray="6 10"
                    strokeLinecap="round"
                  />
                ))}

                <path
                  d={MAIN_PATH_D}
                  fill="none"
                  className="text-[#1769FF]/18 dark:text-[#8CC4FF]/16"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                />

                {/* Lightweight multi-stroke glow (no heavy feGaussianBlur filter per frame) */}
                <path
                  ref={haloPathRef}
                  d={MAIN_PATH_D}
                  pathLength={1000}
                  fill="none"
                  stroke="url(#rr-intro-path-grad)"
                  strokeWidth="20"
                  strokeLinecap="round"
                  opacity="0.28"
                  style={{ strokeDasharray: 1000, strokeDashoffset: reducedMotion ? 0 : 1000 }}
                />

                <path
                  ref={corePathRef}
                  d={MAIN_PATH_D}
                  pathLength={1000}
                  fill="none"
                  stroke="url(#rr-intro-path-grad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  style={{ strokeDasharray: 1000, strokeDashoffset: reducedMotion ? 0 : 1000 }}
                />

                <path
                  ref={threadPathRef}
                  d={MAIN_PATH_D}
                  pathLength={1000}
                  fill="none"
                  className="text-[#DCEBFF] dark:text-white"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  opacity="0.94"
                  style={{ strokeDasharray: 1000, strokeDashoffset: reducedMotion ? 0 : 1000 }}
                />

                {/* Start Beacon */}
                <circle cx="95" cy="144" r="18" fill="#20C997" opacity="0.22" />
                <circle cx="95" cy="144" r="8" fill="#20C997" stroke="#FFFFFF" strokeWidth="2.5" />

                {/* Destination Sanctuary Ring */}
                <circle
                  cx="1005"
                  cy="144"
                  r={isReunited ? 40 : 28}
                  fill={isReunited ? '#FBBF24' : '#398BFF'}
                  opacity={isReunited ? '0.26' : '0.2'}
                  className="transition-[opacity,fill] duration-500"
                />
                <circle
                  cx="1005"
                  cy="144"
                  r="22"
                  fill="none"
                  stroke={isReunited ? '#FDE68A' : '#8CC4FF'}
                  strokeWidth="2.5"
                  opacity="0.7"
                />

                {/* Comet spark */}
                <g ref={cometGroupRef} style={{ opacity: 0 }}>
                  <circle r="22" fill="#398BFF" opacity="0.32" />
                  <circle r="10" fill="#7CC4FF" opacity="0.55" />
                  <circle r="6" fill="#FFFFFF" />
                </g>
              </svg>

              {/* Parent Animal — positioned directly via transform ref */}
              <div
                ref={foxElRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
                style={{
                  opacity: 1,
                  transform: 'translate3d(9%, 65%, 0) translate(-50%, -50%)',
                }}
              >
                <AnimalCharacter
                  species="fox"
                  role="parent"
                  state={isReunited ? 'celebrating' : chapter === 'draw' ? 'walking' : 'idle'}
                  facing="right"
                  size={56}
                />
              </div>

              {/* Baby Animal — wanders out in Chapter 1, waves in Chapter 2, hugs in Chapter 3 */}
              <div
                ref={babyElRef}
                aria-hidden="true"
                className="pointer-events-none absolute z-10 will-change-transform"
                style={{
                  left: `${(1005 / 1100) * 100}%`,
                  top: `${(144 / 220) * 100}%`,
                  opacity: 1,
                  transform: 'translate3d(-50%, calc(-50% - 8px), 0) scale(0.96)',
                }}
              >
                <AnimalCharacter
                  species="fox"
                  role="baby"
                  state={isReunited ? 'celebrating' : chapter === 'draw' ? 'waving' : 'hopping'}
                  facing="left"
                  size={44}
                />
              </div>

              {/* Reunion Burst */}
              {isReunited && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute z-30"
                  style={{
                    left: `${(1005 / 1100) * 100}%`,
                    top: `${(144 / 220) * 100}%`,
                  }}
                >
                  <span className="absolute -top-12 -left-3 animate-rr-heart">
                    <Heart className="w-6 h-6 text-[#FF6B81] fill-[#FF6B81]" />
                  </span>
                  <span
                    className="absolute -top-10 left-4 animate-rr-heart"
                    style={{ animationDelay: '0.25s' }}
                  >
                    <Heart className="w-4 h-4 text-[#FDE68A] fill-[#FDE68A]" />
                  </span>
                  {!reducedMotion &&
                    bursts.map((b) => (
                      <span
                        key={b.id}
                        className="absolute animate-rr-intro-burst"
                        style={
                          {
                            '--rr-bx': `${b.bx}px`,
                            '--rr-by': `${b.by}px`,
                            width: `${b.size}px`,
                            height: `${b.size}px`,
                            borderRadius: b.isStar ? '2px' : '9999px',
                            backgroundColor: b.color,
                            left: -b.size / 2,
                            top: -b.size / 2,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* CTA Buttons (fade in on reunion, or press Skip anytime) */}
          <div
            className={`mt-3 sm:mt-5 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-md transition-[opacity,transform] duration-400 ${
              showButtons
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={handlePlayAdventure}
              data-testid="intro-play-btn"
              className="rr-intro-shimmer-btn w-full sm:w-auto min-w-[205px] inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl text-sm sm:text-base font-extrabold tracking-wide text-white bg-gradient-to-r from-[#1769FF] via-[#2B7FFF] to-[#398BFF] border border-white/50 shadow-[0_18px_42px_-10px_rgba(57,139,255,0.85),inset_0_1px_0_rgba(255,255,255,0.55)] cursor-pointer"
            >
              <span>PLAY ADVENTURE</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={handleHowToPlay}
              data-testid="intro-howto-btn"
              className="w-full sm:w-auto min-w-[175px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-sm sm:text-base font-bold tracking-wide text-[#102447] dark:text-white bg-white/82 hover:bg-white dark:bg-white/12 dark:hover:bg-white/22 border border-[#1769FF]/22 dark:border-white/35 backdrop-blur-xl shadow-sm cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#1769FF] dark:text-[#9FD0FF]" />
              <span>HOW TO PLAY</span>
            </button>
          </div>

          {/* 15-second story progress line */}
          <div className="absolute bottom-5 inset-x-6 max-w-md mx-auto h-1 rounded-full bg-[#1769FF]/15 dark:bg-white/15 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#20C997] via-[#1769FF] to-[#398BFF] dark:from-[#20C997] dark:via-[#398BFF] dark:to-white"
              style={{ transform: reducedMotion ? 'scaleX(1)' : 'scaleX(0)' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
