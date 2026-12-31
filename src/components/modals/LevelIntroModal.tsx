import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, FastForward, Heart } from 'lucide-react';
import { AnimalStory } from '../../game/animalStories';
import { PuzzleLevel } from '../../game/types';
import { AnimalCharacter } from '../art/AnimalCharacters';
import { BiomeAmbientLayer, BIOME_FRAME_CLASSES } from '../art/BiomeDecor';
import { GlassButton } from '../UI';

interface LevelIntroModalProps {
  level: PuzzleLevel;
  story: AnimalStory;
  onStart: () => void;
  onSkip: () => void;
}

export function LevelIntroModal({ level, story, onStart, onSkip }: LevelIntroModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onStart();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart, onSkip]);

  const levelBadge = level.isDaily
    ? 'DAILY RESCUE'
    : `LEVEL ${String(level.number).padStart(2, '0')}`;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rr-intro-title"
      data-testid="level-intro-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102447]/35 dark:bg-[#050811]/72 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={`relative w-full max-w-lg rounded-[32px] overflow-hidden border bg-gradient-to-br ${BIOME_FRAME_CLASSES[story.biome]} shadow-[0_30px_72px_-20px_rgba(16,36,71,0.4),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-[18px]`}
        style={{ borderColor: story.theme.borderTint }}
      >
        <BiomeAmbientLayer biome={story.biome} />

        <div className="relative z-10 p-6 sm:p-8 text-center">
          <p
            className="text-[11px] font-bold tracking-[0.18em] uppercase"
            style={{ color: story.theme.accentHex }}
          >
            {levelBadge} · {story.biomeLabel}
          </p>

          <h2
            id="rr-intro-title"
            className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#102447] dark:text-[#F5F7FF]"
          >
            {story.introTitle}
          </h2>

          <p className="mt-1 text-xs font-semibold text-[#637795] dark:text-[#A6B1C8]">
            {story.familyTitle} · {level.rows}×{level.cols} Grid · Par {level.parMoves}
          </p>

          {/* Scenic Animated Parent -> Path -> Baby Preview Stage */}
          <div className="mt-6 rounded-3xl bg-white/75 dark:bg-[#0D162B]/68 border border-white/90 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] px-5 py-6 flex items-center justify-between gap-2 relative overflow-hidden">
            <div className="flex flex-col items-center gap-1.5 z-10 min-w-[78px]">
              <AnimalCharacter
                species={story.species}
                role="parent"
                state={story.travelMode === 'fly' ? 'flying' : story.travelMode === 'swim' ? 'swimming' : 'walking'}
                facing="right"
                size={76}
              />
              <span className="text-[11px] font-bold text-[#102447] dark:text-[#F5F7FF]">
                {story.parentName}
              </span>
            </div>

            {/* Connecting stepping stones preview */}
            <div className="flex-1 flex flex-col items-center justify-center gap-1.5 px-1">
              <Heart
                className="w-4 h-4 text-[#F05265] fill-[#F05265] animate-rr-float-gentle"
                aria-hidden="true"
              />
              <div className="w-full flex items-center justify-center gap-1.5 sm:gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full animate-rr-float-gentle"
                    style={{
                      backgroundColor: i % 2 === 0 ? story.theme.pathStart : story.theme.pathEnd,
                      animationDelay: `${i * 0.18}s`,
                      opacity: 0.72,
                    }}
                  />
                ))}
                <ArrowRight
                  className="w-4 h-4 shrink-0"
                  style={{ color: story.theme.pathEnd }}
                  aria-hidden="true"
                />
              </div>
              <span className="text-[10px] font-medium text-[#637795] dark:text-[#A6B1C8]">
                Avoid {story.theme.obstacleLabel.toLowerCase()}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5 z-10 min-w-[78px]">
              <AnimalCharacter
                species={story.species}
                role="baby"
                state="waving"
                facing="left"
                size={68}
              />
              <span className="text-[11px] font-bold text-[#102447] dark:text-[#F5F7FF]">
                {story.babyName}
              </span>
            </div>
          </div>

          <p className="mt-5 text-sm sm:text-base text-[#102447]/88 dark:text-[#DCEBFF] leading-relaxed">
            {story.storyText}
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center gap-3">
            <GlassButton
              variant="primary"
              size="md"
              onClick={onStart}
              className="w-full sm:flex-1 py-3.5"
            >
              <span>Start Adventure</span>
              <ArrowRight className="w-4 h-4" />
            </GlassButton>
            <GlassButton
              variant="glass"
              size="md"
              onClick={onSkip}
              className="w-full sm:w-auto px-5 py-3.5"
            >
              <FastForward className="w-4 h-4" />
              <span>Skip Introduction</span>
            </GlassButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
