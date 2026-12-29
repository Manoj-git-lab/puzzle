import { useEffect, useState } from 'react';
import { ArrowRight, Heart, Home, RotateCcw, Sparkles } from 'lucide-react';
import { AnimalAnimState, AnimalCharacter } from '../components/AnimalCharacters';
import { BiomeAmbientLayer, BIOME_FRAME_CLASSES } from '../components/BiomeDecor';
import { GlassButton, StarRating } from '../components/UI';
import { VictoryConfetti } from '../components/VictoryConfetti';
import { AnimalStory, getAnimalStory } from '../game/animalStories';
import { formatTime } from '../game/engine';
import { PageRoute, VictorySnapshot } from '../game/types';

function reunionActionToAnim(action: AnimalStory['reunionAction']): AnimalAnimState {
  switch (action) {
    case 'roll':
      return 'rolling';
    case 'fly':
      return 'flying';
    case 'jump':
    case 'leap':
      return 'jumping';
    default:
      return 'celebrating';
  }
}

export function VictoryPage({
  snapshot,
  onNavigate,
  onPlayLevel,
}: {
  snapshot: VictorySnapshot | null;
  onNavigate: (route: PageRoute) => void;
  onPlayLevel: (levelId: string) => void;
}) {
  const [united, setUnited] = useState(false);

  useEffect(() => {
    setUnited(false);
    const id = window.setTimeout(() => setUnited(true), 120);
    return () => window.clearTimeout(id);
  }, [snapshot?.levelId]);

  if (!snapshot) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="rr-glass-panel rounded-3xl p-8 space-y-4">
          <h1 className="text-2xl font-bold text-[#102447] dark:text-[#F5F7FF]">No completed run yet</h1>
          <p className="text-sm text-[#637795] dark:text-[#A6B1C8]">
            Finish any rescue puzzle to celebrate your first reunited animal family.
          </p>
          <GlassButton type="button" variant="primary" size="md" onClick={() => onNavigate('levels')}>
            Explore Levels
          </GlassButton>
        </div>
      </main>
    );
  }

  const story = getAnimalStory(snapshot.levelId);
  const babyState = reunionActionToAnim(story.reunionAction);
  const parentState: AnimalAnimState =
    story.reunionAction === 'fly' ? 'flying' : 'celebrating';

  return (
    <main className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-6 sm:py-7 rr-grid-bg overflow-hidden">
      <VictoryConfetti active={true} />

      <div
        className={`relative z-10 w-full max-w-xl rounded-[2rem] border bg-gradient-to-br ${BIOME_FRAME_CLASSES[story.biome]} backdrop-blur-2xl shadow-[0_32px_80px_-22px_rgba(32,201,151,0.34)] p-5 sm:p-7 animate-rr-fade-up text-center overflow-hidden`}
        style={{ borderColor: story.theme.borderTint }}
      >
        <BiomeAmbientLayer biome={story.biome} />

        <div className="relative z-10">
          <p
            className="text-xs font-bold tracking-wide uppercase"
            style={{ color: story.theme.accentHex }}
          >
            Level {snapshot.levelNumber === 99 ? 'Daily' : snapshot.levelNumber} · {story.familyTitle} · {story.biomeLabel}
          </p>

          <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            FAMILY REUNITED!
          </h1>

          {/* Scenic Animated Reunion Stage */}
          <div className="mt-4 relative rounded-3xl bg-white/75 dark:bg-[#0D162B]/72 border border-white/90 dark:border-white/10 px-6 py-5 flex items-center justify-center overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]">
            {/* Floating celebration hearts & sparkles */}
            <span aria-hidden="true" className="absolute top-3 left-1/4 animate-rr-heart">
              <Heart className="w-5 h-5 text-[#F05265] fill-[#F05265]" />
            </span>
            <span
              aria-hidden="true"
              className="absolute top-2 left-1/2 -translate-x-1/2 animate-rr-heart"
              style={{ animationDelay: '0.25s' }}
            >
              <Heart className="w-6 h-6 text-[#F05265] fill-[#F05265]" />
            </span>
            <span
              aria-hidden="true"
              className="absolute top-4 right-1/4 animate-rr-heart"
              style={{ animationDelay: '0.5s' }}
            >
              <Sparkles className="w-5 h-5 text-[#F59E0B]" />
            </span>

            {/* Parent sliding slightly right to meet baby */}
            <div
              className={`transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                united ? 'translate-x-3' : '-translate-x-10'
              }`}
            >
              <AnimalCharacter
                species={story.species}
                role="parent"
                state={parentState}
                facing="right"
                size={96}
              />
            </div>

            {/* Baby happily rushing toward parent */}
            <div
              className={`transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                united ? '-translate-x-2' : 'translate-x-12'
              }`}
            >
              <AnimalCharacter
                species={story.species}
                role="baby"
                state={babyState}
                facing="left"
                size={84}
              />
            </div>
          </div>

          <p className="mt-4 text-sm sm:text-base text-[#102447]/90 dark:text-[#DCEBFF] leading-relaxed">
            {story.reunionText}
            {snapshot.isNewBest && (
              <span className="block mt-1 text-xs font-bold text-[#139E74] dark:text-[#20C997]">
                New Personal Best Score!
              </span>
            )}
          </p>

          <div className="mt-5 flex justify-center">
            <StarRating stars={snapshot.breakdown.stars} size="lg" />
          </div>

          {/* Summary metrics */}
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/80 dark:bg-[#080D1B]/68 border border-[#DCEBFF] dark:border-white/[0.08] py-3.5 px-2">
              <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Final Score</p>
              <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                {snapshot.breakdown.totalScore}
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 dark:bg-[#080D1B]/68 border border-[#DCEBFF] dark:border-white/[0.08] py-3.5 px-2">
              <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Time Taken</p>
              <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                {formatTime(snapshot.timeTaken)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/80 dark:bg-[#080D1B]/68 border border-[#DCEBFF] dark:border-white/[0.08] py-3.5 px-2">
              <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Moves / Par</p>
              <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                {snapshot.movesUsed}/{snapshot.parMoves}
              </p>
            </div>
          </div>

          {/* Score breakdown */}
          <div className="mt-5 rounded-2xl bg-white/65 dark:bg-[#080D1B]/52 border border-[#DCEBFF] dark:border-white/[0.08] p-4 space-y-2 text-sm text-left">
            <div className="flex justify-between text-[#637795] dark:text-[#A6B1C8]">
              <span>Base puzzle points</span>
              <span className="font-mono font-semibold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                +{snapshot.breakdown.basePoints}
              </span>
            </div>
            <div className="flex justify-between text-[#637795] dark:text-[#A6B1C8]">
              <span>Efficiency bonus</span>
              <span className="font-mono font-semibold tabular-nums text-[#139E74] dark:text-[#20C997]">
                +{snapshot.breakdown.efficiencyBonus}
              </span>
            </div>
            <div className="flex justify-between text-[#637795] dark:text-[#A6B1C8]">
              <span>Speed bonus</span>
              <span className="font-mono font-semibold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                +{snapshot.breakdown.timeBonus}
              </span>
            </div>
            {snapshot.breakdown.hintPenalty > 0 && (
              <div className="flex justify-between text-[#637795] dark:text-[#A6B1C8]">
                <span>Hint penalty ({snapshot.hintsUsed})</span>
                <span className="font-mono font-semibold tabular-nums text-[#D9384D] dark:text-[#F05265]">
                  -{snapshot.breakdown.hintPenalty}
                </span>
              </div>
            )}
          </div>

          {snapshot.unlockedNextLevel && (
            <p className="mt-4 text-xs font-semibold text-[#1769FF] dark:text-[#398BFF]">
              Unlocked next rescue: {getAnimalStory(snapshot.unlockedNextLevel.id).familyTitle} — {getAnimalStory(snapshot.unlockedNextLevel.id).introTitle}
            </p>
          )}

          {/* Actions */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            {snapshot.unlockedNextLevel ? (
              <GlassButton
                type="button"
                variant="primary"
                size="md"
                onClick={() => onPlayLevel(snapshot.unlockedNextLevel!.id)}
                className="flex-1"
              >
                <span>Next Level</span>
                <ArrowRight className="w-4 h-4" />
              </GlassButton>
            ) : (
              <GlassButton
                type="button"
                variant="primary"
                size="md"
                onClick={() => onNavigate('levels')}
                className="flex-1"
              >
                <span>Explore Levels</span>
                <ArrowRight className="w-4 h-4" />
              </GlassButton>
            )}
            <GlassButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => onPlayLevel(snapshot.levelId)}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </GlassButton>
            <GlassButton
              type="button"
              variant="secondary"
              size="md"
              onClick={() => onNavigate('dashboard')}
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </GlassButton>
          </div>

          <p className="mt-5 text-xs italic text-[#637795] dark:text-[#A6B1C8]">
            &ldquo;Draw the path. Save the journey. Reunite the family.&rdquo;
          </p>
        </div>
      </div>
    </main>
  );
}
