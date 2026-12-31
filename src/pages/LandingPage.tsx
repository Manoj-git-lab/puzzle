import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  GitBranch,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { AnimalCharacter } from '../components/art/AnimalCharacters';
import {
  HeroDescriptionReveal,
  HeroEyebrowReveal,
  HeroHeadlineReveal,
  ScrollWordHeading,
} from '../components/effects/HeroWordAnimations';
import { ScrollReveal, useInViewport } from '../components/effects/Motion';
import { GlassButton, SafeImage, StarRating, TiltCard } from '../components/UI';
import { getAnimalStory } from '../game/animalStories';
import { ASSETS } from '../game/data';
import { findShortestPathBFS, parseNodeKey } from '../game/engine';
import { getDailyBonusLevel, PUZZLE_LEVELS } from '../game/levels';
import { LevelProgress, PageRoute } from '../game/types';

export function LandingPage({
  onNavigate,
  onStartPlaying,
  onPlayLevel,
  onPlayDaily,
  progress,
  unlockedNumbers,
  introOpen = false,
}: {
  onNavigate: (route: PageRoute) => void;
  onStartPlaying: () => void;
  onPlayLevel: (levelId: string) => void;
  onPlayDaily: () => void;
  progress: Record<string, LevelProgress>;
  unlockedNumbers: number[];
  introOpen?: boolean;
}) {
  const dailyLevel = useMemo(() => getDailyBonusLevel(unlockedNumbers), [unlockedNumbers]);
  const previewLevel = PUZZLE_LEVELS[0];
  const previewPath = useMemo(() => findShortestPathBFS(previewLevel) ?? [], [previewLevel]);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewInView = useInViewport(previewRef);
  const [traceStep, setTraceStep] = useState(1);
  const [hoveredFeaturedId, setHoveredFeaturedId] = useState<string | null>(null);

  useEffect(() => {
    if (!previewInView) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setTraceStep((s) => (s >= previewPath.length ? 1 : s + 1));
    }, 780);
    return () => window.clearInterval(id);
  }, [previewPath.length, previewInView]);

  const featuredLevels = [PUZZLE_LEVELS[0], PUZZLE_LEVELS[3], PUZZLE_LEVELS[6]];

  const activePoints = previewPath
    .slice(0, traceStep)
    .map((k) => {
      const { row, col } = parseNodeKey(k);
      return `${col * 100 + 50},${row * 100 + 50}`;
    })
    .join(' ');

  return (
    <main className="overflow-x-hidden">
      {/* HERO */}
      <section className="relative rr-grid-bg">
        {/* Atmospheric generated glass labyrinth backdrop */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden -z-[1]">
          <SafeImage
            src={ASSETS.heroGlassLight}
            alt=""
            priority
            className="w-full h-full object-cover object-right opacity-85 dark:hidden"
          />
          <SafeImage
            src={ASSETS.heroMaze}
            alt=""
            className="hidden dark:block w-full h-full object-cover object-right opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F5F9FF] via-[#F5F9FF]/84 to-[#F5F9FF]/22 dark:from-[#080D1B] dark:via-[#080D1B]/86 dark:to-[#080D1B]/32" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#F5F9FF] via-transparent to-transparent dark:from-[#080D1B] dark:via-transparent dark:to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Copy (no wrapper fade so buttons are immediately visible and clickable) */}
            <div className="lg:col-span-6 space-y-6">
              <HeroEyebrowReveal
                introOpen={introOpen}
                text={`Animal Family Rescue Puzzles · ${PUZZLE_LEVELS.length} Biomes`}
                className="text-sm font-semibold text-[#1769FF] dark:text-[#398BFF]"
              />
              <HeroHeadlineReveal
                introOpen={introOpen}
                className="text-[clamp(2.5rem,4.6vw,4.1rem)] font-extrabold tracking-tight leading-[1.06] text-[#102447] dark:text-[#F5F7FF] text-balance"
              />
              <HeroDescriptionReveal
                introOpen={introOpen}
                lines={[
                  `Press and draw continuous lines across ${PUZZLE_LEVELS.length} enchanting animal`,
                  'rescue adventures — guide every parent around forest, ocean, sky,',
                  'and glacier obstacles to reach their baby.',
                ]}
                className="text-base sm:text-lg text-[#637795] dark:text-[#A6B1C8] max-w-lg leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <GlassButton
                  dataStart
                  onClick={onStartPlaying}
                  className="px-6 py-3.5 text-sm"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Start Playing</span>
                </GlassButton>
                <GlassButton
                  variant="glass"
                  onClick={() => onNavigate('levels')}
                  className="px-6 py-3.5 text-sm"
                >
                  <span>Explore Levels</span>
                  <ArrowRight className="w-4 h-4" />
                </GlassButton>
              </div>

              {/* Floating compact stats row */}
              <div className="pt-4 grid grid-cols-3 gap-3 max-w-md">
                {[
                  { value: String(PUZZLE_LEVELS.length), label: 'Rescue levels' },
                  { value: '5', label: 'Difficulty tiers' },
                  { value: 'BFS', label: 'Smart route engine' },
                ].map((stat, idx) => (
                  <div
                    key={stat.label}
                    className="rr-glass-card rounded-2xl p-3.5 animate-rr-float-gentle"
                    style={{ animationDelay: `${idx * 0.45}s` }}
                  >
                    <p className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                      {stat.value}
                    </p>
                    <p className="text-[11px] text-[#637795] dark:text-[#A6B1C8] mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Large Floating Glass Maze Preview + Floating Glass Stat Badges */}
            <div ref={previewRef} className="lg:col-span-6 relative flex flex-col gap-2.5 max-w-[470px] w-full mx-auto lg:ml-auto lg:mr-0 animate-rr-fade-up">
              {/* Floating secondary stat card top-left (unobstructed above card) */}
              <div className="hidden sm:flex self-start z-20 rr-glass-panel rounded-2xl px-4 py-2 items-center gap-3 animate-rr-float-delayed">
                <span className="w-8 h-8 rounded-xl bg-[#20C997]/15 text-[#118A67] dark:text-[#20C997] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] leading-tight text-[#637795] dark:text-[#A6B1C8]">Route Validation</p>
                  <p className="text-sm leading-tight font-bold text-[#102447] dark:text-[#F5F7FF]">Real-Time BFS</p>
                </div>
              </div>

              <div className="rr-glass-modal rounded-[28px] p-4 sm:p-5 animate-rr-float">
                <div className="flex items-center justify-between text-xs text-[#637795] dark:text-[#A6B1C8] mb-3.5">
                  <span className="font-semibold text-[#102447] dark:text-[#F5F7FF]">
                    Live Preview · Fox Family
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#1769FF] dark:text-[#398BFF]">
                    Step {traceStep}/{previewPath.length}
                  </span>
                </div>

                {/* Animated Fox Family Rescue Preview Overlay */}
                <div className="relative">
                  <svg
                    viewBox="0 0 400 400"
                    role="img"
                    aria-label="Animated preview of Mother Fox tracing a safe forest path to reunite with Baby Fox"
                    className="w-full aspect-square rounded-2xl bg-gradient-to-br from-[#F1FBF6] to-[#FFFFFF] dark:from-[#0D211D] dark:to-[#0E172B] border border-[#DCEBFF] dark:border-white/[0.08] p-2"
                  >
                  <defs>
                    <linearGradient
                      id="hero-blue-glass"
                      gradientUnits="userSpaceOnUse"
                      x1="0"
                      y1="0"
                      x2="400"
                      y2="400"
                    >
                      <stop offset="0%" stopColor="#20C997" />
                      <stop offset="40%" stopColor="#1769FF" />
                      <stop offset="100%" stopColor="#398BFF" />
                    </linearGradient>
                  </defs>

                  {[0, 1, 2, 3].map((r) =>
                    [0, 1, 2, 3].map((c) => {
                      const blocked = previewLevel.blocked.some((b) => b.row === r && b.col === c);
                      if (blocked) return null;
                      return (
                        <g key={`c-${r}-${c}`}>
                          {c < 3 && !previewLevel.blocked.some((b) => b.row === r && b.col === c + 1) && (
                            <line
                              x1={c * 100 + 50}
                              y1={r * 100 + 50}
                              x2={(c + 1) * 100 + 50}
                              y2={r * 100 + 50}
                              stroke="rgba(23,105,255,0.22)"
                              strokeWidth="3.5"
                            />
                          )}
                          {r < 3 && !previewLevel.blocked.some((b) => b.row === r + 1 && b.col === c) && (
                            <line
                              x1={c * 100 + 50}
                              y1={r * 100 + 50}
                              x2={c * 100 + 50}
                              y2={(r + 1) * 100 + 50}
                              stroke="rgba(23,105,255,0.22)"
                              strokeWidth="3.5"
                            />
                          )}
                        </g>
                      );
                    })
                  )}

                  {activePoints && (
                    <polyline
                      points={activePoints}
                      fill="none"
                      stroke="url(#hero-blue-glass)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {activePoints && (
                    <polyline
                      points={activePoints}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="10 12"
                      className="animate-rr-dash"
                    />
                  )}

                  {[0, 1, 2, 3].map((r) =>
                    [0, 1, 2, 3].map((c) => {
                      const cx = c * 100 + 50;
                      const cy = r * 100 + 50;
                      const isStart = r === 0 && c === 0;
                      const isEnd = r === 3 && c === 3;
                      const isBlocked = previewLevel.blocked.some((b) => b.row === r && b.col === c);
                      const inTrace = previewPath.slice(0, traceStep).includes(`${r},${c}`);
                      const isHead = previewPath[traceStep - 1] === `${r},${c}`;

                      if (isBlocked) {
                        return (
                          <g key={`n-${r}-${c}`}>
                            <rect
                              x={cx - 32}
                              y={cy - 32}
                              width="64"
                              height="64"
                              rx="16"
                              className="fill-[#FFEFF2] dark:fill-[#2C1520] stroke-[#F05265]/65 dark:stroke-[#FF6B7D]/80"
                              strokeWidth="2.5"
                            />
                            <path
                              d={`M${cx - 12} ${cy - 12} L${cx + 12} ${cy + 12} M${cx + 12} ${cy - 12} L${cx - 12} ${cy + 12}`}
                              className="stroke-[#F05265] dark:stroke-[#FF6B7D]"
                              strokeWidth="4"
                              strokeLinecap="round"
                            />
                          </g>
                        );
                      }

                      return (
                        <g key={`n-${r}-${c}`}>
                          <rect
                            x={cx - 32}
                            y={cy - 32}
                            width="64"
                            height="64"
                            rx="16"
                            className={
                              isStart
                                ? 'fill-[#20C997] dark:fill-[#143D32] stroke-white dark:stroke-[#2DD4A7]'
                                : isEnd
                                  ? inTrace
                                    ? 'fill-[#20C997] dark:fill-[#123A32] stroke-white dark:stroke-[#2DD4A7]'
                                    : 'fill-[#E8F2FF] dark:fill-[#0F273B] stroke-[#1769FF] dark:stroke-[#4FA3FF]'
                                  : inTrace
                                    ? 'fill-[#1769FF] dark:fill-[#2563EB] stroke-[#DCEBFF] dark:stroke-[#7CC4FF]'
                                    : 'fill-white dark:fill-[#13203A] stroke-[#DCEBFF] dark:stroke-white/14'
                            }
                            strokeWidth={isHead || isEnd || isStart ? '3' : '2'}
                          />
                          {(isStart || isEnd) && (
                            <text
                              x={cx}
                              y={cy + 8}
                              textAnchor="middle"
                              className={
                                isStart
                                  ? 'fill-[#04241A] dark:fill-[#2DD4A7]'
                                  : isEnd && inTrace
                                    ? 'fill-[#04241A] dark:fill-[#2DD4A7]'
                                    : 'fill-[#1769FF] dark:fill-[#4FA3FF]'
                              }
                              fontSize="22"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {isStart ? 'S' : 'F'}
                            </text>
                          )}
                          {!isStart && !isEnd && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={inTrace ? '6' : '4'}
                              className={
                                inTrace
                                  ? 'fill-white'
                                  : 'fill-[#A9C4EB] dark:fill-[#4B648E]'
                              }
                            />
                          )}
                        </g>
                      );
                    })
                  )}
                </svg>

                  {/* Animated Traveling Mother Fox + Waiting Baby Fox inside the Live Preview */}
                  {(() => {
                    const headKey = previewPath[Math.max(0, traceStep - 1)] ?? '0,0';
                    const headCoord = parseNodeKey(headKey);
                    const reunited = traceStep === previewPath.length;
                    return (
                      <>
                        <div
                          aria-hidden="true"
                          className="absolute pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center"
                          style={{
                            left: '8px',
                            top: '8px',
                            width: 'calc((100% - 16px) / 4)',
                            height: 'calc((100% - 16px) / 4)',
                            transform: `translate3d(${headCoord.col * 100 + (reunited ? -16 : 0)}%, ${headCoord.row * 100}%, 0)`,
                          }}
                        >
                          <AnimalCharacter
                            species="fox"
                            role="parent"
                            state={reunited ? 'celebrating' : 'walking'}
                            facing="right"
                            size={46}
                          />
                        </div>
                        <div
                          aria-hidden="true"
                          className="absolute pointer-events-none flex items-center justify-center"
                          style={{
                            right: '8px',
                            bottom: '8px',
                            width: 'calc((100% - 16px) / 4)',
                            height: 'calc((100% - 16px) / 4)',
                            transform: reunited ? 'translateX(14%)' : 'translateX(0)',
                          }}
                        >
                          <AnimalCharacter
                            species="fox"
                            role="baby"
                            state={reunited ? 'celebrating' : traceStep >= previewPath.length - 2 ? 'waving' : 'idle'}
                            facing="left"
                            size={42}
                          />
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="mt-3.5 flex items-center justify-between">
                  <span className="text-xs italic text-[#637795] dark:text-[#A6B1C8]">
                    Every path leads to someone waiting.
                  </span>
                  <button
                    type="button"
                    onClick={onStartPlaying}
                    className="min-h-[32px] py-1.5 -my-1.5 inline-flex items-center text-xs font-bold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
                  >
                    Play Now →
                  </button>
                </div>
              </div>

              {/* Floating secondary stat card bottom-right (unobstructed below card) */}
              <div className="hidden sm:flex self-end -mt-1 z-20 rr-glass-panel rounded-2xl px-4 py-2.5 items-center gap-3 animate-rr-float">
                <span className="w-8 h-8 rounded-xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] leading-tight text-[#637795] dark:text-[#A6B1C8]">Optimal Par</p>
                  <p className="text-sm leading-tight font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                    6 Moves · 3 Stars
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CHALLENGES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] mb-1.5">
              Featured Challenges
            </p>
            <ScrollWordHeading
              text="Progressive glass grids from clean corridors to sealed vaults"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]"
            />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('levels')}
            className="rr-btn-interactive rounded-xl px-2 py-1 text-sm font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            View All {PUZZLE_LEVELS.length} Levels
            <ArrowRight className="w-4 h-4" />
          </button>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredLevels.map((lvl, idx) => {
            const prog = progress[lvl.id];
            const unlocked = unlockedNumbers.includes(lvl.number);
            const img = lvl.artwork === 'advanced' ? ASSETS.levelAdvanced : ASSETS.levelBeginner;
            const story = getAnimalStory(lvl);
            const isHovered = hoveredFeaturedId === lvl.id;
            return (
              <ScrollReveal key={lvl.id} delay={idx * 0.06} className="flex">
                <TiltCard
                  onClick={unlocked ? () => onPlayLevel(lvl.id) : undefined}
                  disabled={!unlocked}
                  onHoverChange={(active) => setHoveredFeaturedId(active ? lvl.id : null)}
                  ariaLabel={
                    unlocked
                      ? `Open level ${lvl.number}: ${story.introTitle}`
                      : `Level ${lvl.number}: ${story.introTitle} — Complete Level ${lvl.number - 1} to unlock`
                  }
                  className={`group w-full rr-glass-card rounded-3xl overflow-hidden flex flex-col ${
                    unlocked
                      ? 'cursor-pointer hover:border-[#1769FF]/45 hover:shadow-[0_24px_48px_-18px_rgba(23,105,255,0.24)]'
                      : 'opacity-85 cursor-not-allowed'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#DCEBFF] dark:bg-[#080D1B]">
                    <SafeImage
                      src={img}
                      alt={`${story.introTitle} biome illustration`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      fallbackLabel={story.introTitle}
                    />
                    {!unlocked && (
                      <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#102447]/80 text-white px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Locked</span>
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 flex items-center -space-x-2 rounded-2xl bg-white/85 dark:bg-[#080D1B]/80 backdrop-blur-md px-2.5 py-1.5 shadow-sm border border-white/80 dark:border-white/10">
                      <AnimalCharacter species={story.species} role="parent" state={isHovered ? 'waving' : 'idle'} size={34} />
                      <AnimalCharacter species={story.species} role="baby" state={isHovered ? 'hopping' : 'idle'} size={26} />
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-xs text-[#637795] dark:text-[#A6B1C8]">
                      <span>Level {lvl.number} · {story.familyTitle}</span>
                      <StarRating stars={prog?.stars ?? 0} size="xs" />
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">
                      {story.introTitle}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#637795] dark:text-[#A6B1C8] flex-1 leading-relaxed">
                      {story.storyText}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#1769FF]/10 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="font-mono tabular-nums text-[#637795] dark:text-[#A6B1C8]">
                        {lvl.rows}×{lvl.cols} · Par {lvl.parMoves}
                      </span>
                      {unlocked ? (
                        <span className="text-[#1769FF] dark:text-[#398BFF]">
                          {prog?.completed ? 'Replay →' : 'Play →'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#637795] dark:text-[#A6B1C8]">
                          <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Complete Level {lvl.number - 1} to unlock</span>
                        </span>
                      )}
                    </div>
                  </div>
                </TiltCard>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ScrollReveal className="rr-glass-panel rounded-[32px] p-8 sm:p-12">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] mb-1.5">
              How It Works
            </p>
            <ScrollWordHeading
              text="Three deliberate steps to every verified route"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                idx: '01',
                title: 'Read the Grid',
                desc: 'Locate the green Start beacon, the glowing blue Destination, red blocked barriers, and sealed bridge gates.',
                icon: Compass,
              },
              {
                idx: '02',
                title: 'Trace Connected Steps',
                desc: 'Click or drag orthogonally across open nodes. Undo instantly or tap an earlier node to reroute cleanly.',
                icon: GitBranch,
              },
              {
                idx: '03',
                title: 'Validate & Climb',
                desc: 'Run Check Path to verify every graph constraint. Match par moves without hints for 3 stars.',
                icon: ShieldCheck,
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.idx} delay={idx * 0.06} className="space-y-3">
                  <div className="inline-flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-[#1769FF]/12 border border-[#1769FF]/20 flex items-center justify-center text-[#1769FF] dark:text-[#398BFF]">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#637795] dark:text-[#A6B1C8]">{item.idx}.</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">{item.title}</h3>
                  <p className="text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">{item.desc}</p>
                </ScrollReveal>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* FEATURES + DAILY CHALLENGE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              {
                icon: Sparkles,
                title: 'Smart BFS Hints',
                desc: 'Hints calculate the shortest valid path from your current node or guide you cleanly back from dead ends.',
              },
              {
                icon: Zap,
                title: 'Keyboard & Touch Ready',
                desc: 'Play smoothly with clicks, drag-tracing, touch screens, or Arrow/WASD keyboard navigation.',
              },
              {
                icon: Trophy,
                title: 'Achievements & Streaks',
                desc: 'Earn milestone badges, track fastest clears, and maintain daily challenge streaks.',
              },
              {
                icon: Compass,
                title: 'Accessible by Design',
                desc: 'Light and dark themes, high-contrast node outlines, non-color barrier icons, and reduced-motion support.',
              },
            ].map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <ScrollReveal key={feat.title} delay={idx * 0.05} className="flex">
                  <TiltCard className="w-full rr-glass-card rounded-3xl p-6">
                    <span className="w-10 h-10 rounded-xl bg-[#F0F7FF] dark:bg-[#1769FF]/15 border border-[#DCEBFF] dark:border-[#398BFF]/25 flex items-center justify-center text-[#1769FF] dark:text-[#398BFF] mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-bold text-[#102447] dark:text-[#F5F7FF]">{feat.title}</h3>
                    <p className="mt-1.5 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">{feat.desc}</p>
                  </TiltCard>
                </ScrollReveal>
              );
            })}
          </div>

          <ScrollReveal delay={0.1} className="lg:col-span-5 flex">
            <div className="w-full rounded-3xl bg-gradient-to-br from-[#1769FF] via-[#2777FF] to-[#398BFF] p-8 text-white shadow-[0_26px_60px_-20px_rgba(23,105,255,0.58)] border border-white/40 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#DCEBFF]">Daily Bonus · Level {dailyLevel.number}</p>
                <ScrollWordHeading
                  text={getAnimalStory(dailyLevel).introTitle}
                  className="mt-2 text-2xl sm:text-3xl font-bold"
                />
                <p className="mt-2 text-sm text-white/85 leading-relaxed">
                  Daily Bonus picks only from your unlocked levels. Play today&apos;s featured rescue to keep your streak going.
                </p>
                <div className="mt-5 flex items-center gap-3 text-xs font-mono tabular-nums text-white/90">
                  <span>{dailyLevel.rows}×{dailyLevel.cols} Grid</span>
                  <span>·</span>
                  <span>Par {dailyLevel.parMoves}</span>
                  <span>·</span>
                  <span>{dailyLevel.basePoints} pts</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onPlayDaily}
                className="rr-btn-interactive mt-8 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-bold text-[#1769FF] bg-white hover:bg-[#F0F7FF] shadow-[0_12px_28px_-10px_rgba(16,36,71,0.28)] cursor-pointer"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  <span>Launch Daily Bonus</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}
