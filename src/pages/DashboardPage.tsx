import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Play,
  Settings,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { ScrollReveal } from '../components/effects/Motion';
import {
  AchievementIcon,
  GlassButton,
  PlayerAvatar,
  ProgressBar,
  TiltCard,
} from '../components/UI';
import { getAnimalStory } from '../game/animalStories';
import { ACHIEVEMENTS } from '../game/data';
import { computePlayerStats, evaluateAchievements } from '../game/engine';
import { getDailyBonusLevel, getNextUnfinishedLevel, PUZZLE_LEVELS } from '../game/levels';
import { Difficulty, PageRoute, PersistedState } from '../game/types';

export function DashboardPage({
  state,
  onNavigate,
  onPlayLevel,
  onPlayDaily,
}: {
  state: PersistedState;
  onNavigate: (route: PageRoute) => void;
  onPlayLevel: (levelId: string) => void;
  onPlayDaily: () => void;
}) {
  const stats = computePlayerStats(state.progress, PUZZLE_LEVELS);
  const achievements = evaluateAchievements(state, PUZZLE_LEVELS, ACHIEVEMENTS);
  const earnedAchievements = achievements.filter((a) => a.earned);

  const nextLevel = getNextUnfinishedLevel(state.progress, state.unlockedLevelNumbers);
  const dailyLevel = getDailyBonusLevel(state.unlockedLevelNumbers);

  const difficulties: Difficulty[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Master'];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      {/* Glass Player Profile Header */}
      <ScrollReveal>
      <div className="rr-glass-panel rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <PlayerAvatar avatarId={state.profile.avatarId} name={state.profile.username} size="lg" />
          <div>
            <p className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF]">
              Level {stats.playerLevel} Pathfinder · {state.profile.streakDays}-day streak
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#102447] dark:text-[#F5F7FF]">
              Welcome back, {state.profile.username}
            </h1>
            {!state.profile.isAuthenticated && (
              <p className="mt-1 text-xs text-[#637795] dark:text-[#A6B1C8]">
                Guest progress is saved only in this browser and does not appear on the global leaderboard.
              </p>
            )}
          </div>
        </div>

        <GlassButton onClick={() => onPlayLevel(nextLevel.id)} className="px-6 py-3 text-sm shrink-0">
          <Play className="w-4 h-4 fill-current" />
          <span>Continue Level {nextLevel.number}</span>
        </GlassButton>
      </div>
      </ScrollReveal>

      {/* Floating Glass KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Points', value: stats.totalPoints.toLocaleString(), tone: 'text-[#1769FF] dark:text-[#398BFF]' },
          { label: 'Completed Puzzles', value: `${stats.completedCount} / ${PUZZLE_LEVELS.length}`, tone: 'text-[#102447] dark:text-[#F5F7FF]' },
          { label: 'Best Score', value: stats.bestScore.toLocaleString(), tone: 'text-[#118A67] dark:text-[#20C997]' },
          { label: 'Stars Earned', value: `${stats.totalStars} / ${stats.maxStars}`, tone: 'text-[#1769FF] dark:text-[#398BFF]' },
        ].map((kpi, idx) => (
          <ScrollReveal key={kpi.label} delay={idx * 0.04} className="flex">
            <TiltCard
              className="w-full rr-glass-card rounded-3xl p-5 sm:p-6 animate-rr-float-gentle"
            >
              <div style={{ animationDelay: `${idx * 0.3}s` }}>
                <p className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">{kpi.label}</p>
                <p className={`mt-1.5 text-2xl sm:text-3xl font-mono font-bold tabular-nums ${kpi.tone}`}>
                  {kpi.value}
                </p>
              </div>
            </TiltCard>
          </ScrollReveal>
        ))}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ScrollReveal delay={0.04} className="lg:col-span-7 space-y-6">
          <TiltCard className="rr-glass-card rounded-3xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold text-[#637795] dark:text-[#A6B1C8]">Continue Playing</p>
                <h2 className="mt-1 text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">
                  Level {nextLevel.number}: {nextLevel.title}
                </h2>
                <p className="mt-1 text-sm text-[#637795] dark:text-[#A6B1C8]">
                  {nextLevel.description}
                </p>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF] shrink-0">
                {nextLevel.rows}×{nextLevel.cols}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08]">
              <span className="text-xs text-[#637795] dark:text-[#A6B1C8]">
                {nextLevel.difficulty} · Par {nextLevel.parMoves} moves · {nextLevel.basePoints} base pts
              </span>
              <button
                type="button"
                onClick={() => onPlayLevel(nextLevel.id)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
              >
                Open Puzzle
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </TiltCard>

          <div className="rr-glass-card rounded-3xl p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#102447] dark:text-[#F5F7FF]">Campaign Progress by Tier</h2>
              <span className="text-xs font-mono tabular-nums text-[#637795] dark:text-[#A6B1C8]">
                XP {stats.xpIntoLevel}/{stats.xpPerLevel}
              </span>
            </div>
            {difficulties.map((diff) => {
              const tierLevels = PUZZLE_LEVELS.filter((l) => l.difficulty === diff);
              const done = tierLevels.filter((l) => state.progress[l.id]?.completed).length;
              const tone = diff === 'Beginner' ? 'success' : diff === 'Intermediate' ? 'cyan' : 'blue';
              return (
                <ProgressBar
                  key={diff}
                  value={done}
                  max={tierLevels.length}
                  label={`${diff} (${done}/${tierLevels.length})`}
                  tone={tone}
                />
              );
            })}
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.08} className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-[#1769FF] to-[#398BFF] p-6 sm:p-7 text-white shadow-[0_22px_50px_-18px_rgba(23,105,255,0.52)] border border-white/40">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#DCEBFF]">Daily Bonus · Level {dailyLevel.number}</span>
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h2 className="mt-2 text-xl font-bold">{getAnimalStory(dailyLevel).introTitle}</h2>
            <p className="mt-1 text-sm text-white/85">Selected from your unlocked levels to keep your streak growing.</p>
            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs font-mono tabular-nums text-white/90">
                {state.progress[dailyLevel.id]?.completed ? 'Cleared · Replay' : `${dailyLevel.basePoints} base pts`}
              </span>
              <button
                type="button"
                onClick={onPlayDaily}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#1769FF] bg-white hover:bg-[#F0F7FF] transition-colors cursor-pointer"
              >
                {state.progress[dailyLevel.id]?.completed ? 'Replay' : 'Play Daily'}
              </button>
            </div>
          </div>

          <div className="rr-glass-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#102447] dark:text-[#F5F7FF]">Recent Achievements</h2>
              <button
                type="button"
                onClick={() => onNavigate('achievements')}
                className="text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            {earnedAchievements.length === 0 ? (
              <p className="text-sm text-[#637795] dark:text-[#A6B1C8]">
                Complete Level 1 to unlock your first achievement badge.
              </p>
            ) : (
              <div className="space-y-3">
                {earnedAchievements.slice(0, 3).map((ach) => (
                  <div key={ach.id} className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#20C997]/15 text-[#118A67] dark:text-[#20C997] flex items-center justify-center shrink-0">
                      <AchievementIcon name={ach.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF] truncate">{ach.title}</p>
                      <p className="text-xs text-[#637795] dark:text-[#A6B1C8] truncate">{ach.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>

      {/* Quick Access */}
      <ScrollReveal delay={0.08}>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Levels', route: 'levels' as PageRoute, icon: Compass },
          { label: 'How to Play', route: 'instructions' as PageRoute, icon: BookOpen },
          { label: 'Achievements', route: 'achievements' as PageRoute, icon: Award },
          { label: 'Leaderboard', route: 'leaderboard' as PageRoute, icon: Trophy },
          { label: 'Profile', route: 'profile' as PageRoute, icon: User },
          { label: 'Settings', route: 'settings' as PageRoute, icon: Settings },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <TiltCard
              key={q.route}
              onClick={() => onNavigate(q.route)}
              className="rr-glass-card rounded-2xl p-4 flex flex-col items-center gap-2 hover:border-[#1769FF]/45 cursor-pointer"
            >
              <div className="flex flex-col items-center gap-2 w-full">
                <Icon className="w-5 h-5 text-[#1769FF] dark:text-[#398BFF]" />
                <span className="text-xs font-semibold text-[#102447] dark:text-[#F5F7FF]">{q.label}</span>
              </div>
            </TiltCard>
          );
        })}
      </div>
      </ScrollReveal>
    </main>
  );
}
