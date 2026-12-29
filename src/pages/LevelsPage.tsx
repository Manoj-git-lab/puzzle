import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Lock, Play, Search, Sparkles } from 'lucide-react';
import { AnimalCharacter } from '../components/AnimalCharacters';
import { GlassButton, StarRating, TiltCard } from '../components/UI';
import { getAnimalStory } from '../game/animalStories';
import { DAILY_CHALLENGE, PUZZLE_LEVELS } from '../game/levels';
import { Difficulty, LevelProgress } from '../game/types';

export function LevelsPage({
  progress,
  unlockedNumbers,
  onPlayLevel,
}: {
  progress: Record<string, LevelProgress>;
  unlockedNumbers: number[];
  onPlayLevel: (levelId: string) => void;
}) {
  const [tierFilter, setTierFilter] = useState<'All' | Difficulty>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'completed' | 'locked'>('all');
  const [query, setQuery] = useState('');

  const filteredLevels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUZZLE_LEVELS.filter((lvl) => {
      if (tierFilter !== 'All' && lvl.difficulty !== tierFilter) return false;
      const unlocked = unlockedNumbers.includes(lvl.number);
      const completed = Boolean(progress[lvl.id]?.completed);
      if (statusFilter === 'unlocked' && !unlocked) return false;
      if (statusFilter === 'completed' && !completed) return false;
      if (statusFilter === 'locked' && unlocked) return false;
      const lvlStory = getAnimalStory(lvl);
      if (
        q &&
        !`${lvl.title} ${lvl.subtitle} ${lvl.description} ${lvl.difficulty} ${lvlStory.familyTitle} ${lvlStory.introTitle} ${lvlStory.biomeLabel} level ${lvl.number}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tierFilter, statusFilter, query, unlockedNumbers, progress]);

  const tiers: Array<'All' | Difficulty> = ['All', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-1.5">
            Level Explorer
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            Rescue every animal family
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#637795] dark:text-[#A6B1C8]">
            Each level introduces a unique biome and animal family waiting to be reunited. Every puzzle is verified solvable with an optimal par target.
          </p>
        </div>

        {/* Daily challenge floating gradient card */}
        <button
          type="button"
          onClick={() => onPlayLevel(DAILY_CHALLENGE.id)}
          className="group relative overflow-hidden inline-flex items-center justify-between gap-5 px-5 py-4 rounded-2xl bg-gradient-to-br from-[#1769FF] to-[#398BFF] text-white text-left shadow-[0_18px_36px_-14px_rgba(23,105,255,0.45)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer shrink-0"
        >
          <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-white/15 blur-xl pointer-events-none" />
          <div className="relative flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white/18 border border-white/30 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-white/80">Daily Bonus</p>
              <p className="text-sm font-bold text-white">{DAILY_CHALLENGE.title}</p>
            </div>
          </div>
          <span className="relative inline-flex items-center gap-1 text-xs font-semibold text-white group-hover:translate-x-0.5 transition-transform">
            Play
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>

      {/* Glass Filters & Search */}
      <div className="rr-glass-panel rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#DCEBFF]/50 dark:bg-[#080D1B]/60 border border-white/75 dark:border-white/[0.06]">
          {tiers.map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all duration-200 cursor-pointer ${
                tierFilter === tier
                  ? 'bg-[#1769FF] text-white shadow-[0_6px_14px_-4px_rgba(23,105,255,0.4)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              {tier}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#637795] dark:text-[#A6B1C8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search levels..."
              aria-label="Search puzzle levels"
              className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] placeholder:text-[#637795]/65 focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
            />
          </div>
          <select
            aria-label="Filter by completion status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3.5 py-2 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
          >
            <option value="all">All Statuses</option>
            <option value="unlocked">Unlocked</option>
            <option value="completed">Completed</option>
            <option value="locked">Locked</option>
          </select>
        </div>
      </div>

      {/* Level Cards Grid */}
      {filteredLevels.length === 0 ? (
        <div className="rr-glass-panel py-16 text-center rounded-3xl border border-dashed border-[#398BFF]/40">
          <p className="text-base font-semibold text-[#102447] dark:text-[#F5F7FF]">
            No levels match your filters
          </p>
          <p className="mt-1 text-sm text-[#637795] dark:text-[#A6B1C8]">
            Try clearing your search or selecting All categories.
          </p>
          <GlassButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setTierFilter('All');
              setStatusFilter('all');
              setQuery('');
            }}
            className="mt-5"
          >
            Clear Filters
          </GlassButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLevels.map((lvl) => {
            const unlocked = unlockedNumbers.includes(lvl.number);
            const prog = progress[lvl.id];
            const completed = Boolean(prog?.completed);
            const story = getAnimalStory(lvl);

            return (
              <TiltCard
                key={lvl.id}
                onClick={unlocked ? () => onPlayLevel(lvl.id) : undefined}
                disabled={!unlocked}
                ariaLabel={`Level ${lvl.number}: ${story.introTitle} (${story.familyTitle})${unlocked ? '' : ', locked'}`}
                className={`rounded-3xl p-6 flex flex-col justify-between transition-all ${
                  unlocked
                    ? 'rr-glass-card cursor-pointer'
                    : 'bg-white/78 dark:bg-[#0D1426]/72 border border-white/85 dark:border-white/[0.08] backdrop-blur-lg shadow-[0_8px_24px_-12px_rgba(16,36,71,0.12)] opacity-85 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#637795] dark:text-[#A6B1C8]">
                    <span className="font-mono tabular-nums font-medium">
                      {String(lvl.number).padStart(2, '0')} · {lvl.difficulty} · {lvl.rows}×{lvl.cols}
                    </span>
                    {completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#20C997]" aria-label="Completed" />
                    ) : !unlocked ? (
                      <Lock className="w-4 h-4 text-[#637795]/70 dark:text-[#A6B1C8]/60" aria-label="Locked" />
                    ) : null}
                  </div>

                  {/* Animal Family Duo Banner */}
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 bg-white/70 dark:bg-[#0D162B]/65 border border-[#DCEBFF]/85 dark:border-white/[0.08]">
                    <div className="flex items-center -space-x-2 shrink-0">
                      <AnimalCharacter species={story.species} role="parent" size={44} />
                      <AnimalCharacter species={story.species} role="baby" size={32} />
                    </div>
                    <div className="text-right min-w-0">
                      <p
                        className="text-xs font-bold truncate"
                        style={{ color: story.theme.accentHex }}
                      >
                        {story.familyTitle}
                      </p>
                      <p className="text-[11px] text-[#637795] dark:text-[#A6B1C8] truncate">
                        {story.biomeLabel}
                      </p>
                    </div>
                  </div>

                  <h2 className="mt-3.5 text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">
                    {story.introTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                    {story.storyText}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#DCEBFF]/90 dark:border-white/[0.08] flex items-center justify-between w-full">
                  <div className="flex flex-col gap-1">
                    <StarRating stars={prog?.stars ?? 0} size="xs" />
                    <span className="text-[11px] font-mono tabular-nums text-[#637795] dark:text-[#A6B1C8]">
                      Par {lvl.parMoves} · {lvl.basePoints} pts{lvl.checkpoints?.length ? ` · ${lvl.checkpoints.length}★` : ''}
                    </span>
                  </div>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1769FF]/10 dark:bg-[#398BFF]/15 text-xs font-semibold text-[#1769FF] dark:text-[#398BFF]">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {completed ? 'Replay' : 'Play'}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]/60">
                      Clear Lv.{lvl.number - 1}
                    </span>
                  )}
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </main>
  );
}
