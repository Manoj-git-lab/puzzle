import { Flame, Lock, Trophy } from 'lucide-react';
import { ScrollReveal } from '../components/effects/Motion';
import { AchievementIcon, ProgressBar } from '../components/UI';
import { ACHIEVEMENTS } from '../game/data';
import { computePlayerStats, evaluateAchievements } from '../game/engine';
import { PUZZLE_LEVELS } from '../game/levels';
import { PersistedState } from '../game/types';

export function AchievementsPage({ state }: { state: PersistedState }) {
  const list = evaluateAchievements(state, PUZZLE_LEVELS, ACHIEVEMENTS);
  const stats = computePlayerStats(state.progress, PUZZLE_LEVELS);
  const earnedCount = list.filter((a) => a.earned).length;
  const totalRewardPts = list.filter((a) => a.earned).reduce((acc, a) => acc + a.rewardPoints, 0);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-1.5">
            Achievements &amp; Rewards
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            Milestones earned along every route
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#637795] dark:text-[#A6B1C8]">
            Unlock badges by mastering difficulty tiers, finishing boards without hints, and maintaining your daily streak.
          </p>
        </div>

        <div className="rr-glass-panel rounded-2xl px-5 py-3.5 flex items-center gap-6 text-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#F05265]/12 text-[#F05265] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Daily Streak</p>
              <p className="font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                {state.profile.streakDays} {state.profile.streakDays === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>
          <div className="w-px h-8 bg-[#DCEBFF] dark:bg-white/[0.1]" />
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF] flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Badges Earned</p>
              <p className="font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                {earnedCount} / {list.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Overall progress & personal records */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="md:col-span-2 rr-glass-panel rounded-3xl p-6 flex flex-col justify-center gap-3">
          <ProgressBar
            value={earnedCount}
            max={list.length}
            label={`Overall Reward Completion (${earnedCount} of ${list.length})`}
          />
          <p className="text-xs text-[#637795] dark:text-[#A6B1C8]">
            Reward points unlocked from badges:{' '}
            <span className="font-mono tabular-nums text-[#1769FF] dark:text-[#398BFF] font-bold">
              {totalRewardPts} pts
            </span>
          </p>
        </div>
        <div className="rr-glass-panel rounded-3xl p-6 space-y-2.5 text-sm">
          <h2 className="text-xs font-semibold tracking-wide text-[#637795] dark:text-[#A6B1C8]">
            Personal Records
          </h2>
          <div className="flex justify-between">
            <span className="text-[#637795] dark:text-[#A6B1C8]">Best score</span>
            <span className="font-mono font-semibold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
              {stats.bestScore}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#637795] dark:text-[#A6B1C8]">Campaign clears</span>
            <span className="font-mono font-semibold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
              {stats.completedCount}/{PUZZLE_LEVELS.length}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#637795] dark:text-[#A6B1C8]">Stars earned</span>
            <span className="font-mono font-semibold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
              {stats.totalStars}/{stats.maxStars}
            </span>
          </div>
        </div>
      </div>

      {/* Achievement cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {list.map((ach, idx) => (
          <ScrollReveal key={ach.id} delay={Math.min(idx % 3, 2) * 0.04} className="flex">
          <div
            className={`w-full rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 ${
              ach.earned
                ? 'rr-glass-card border-[#20C997]/40'
                : 'bg-white/55 dark:bg-[#0D1426]/60 border border-white/70 dark:border-white/[0.07] backdrop-blur-md'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                    ach.earned
                      ? 'bg-[#20C997]/16 text-[#139E74] dark:text-[#20C997]'
                      : 'bg-[#DCEBFF]/70 dark:bg-white/[0.06] text-[#637795] dark:text-[#A6B1C8]/60'
                  }`}
                >
                  <AchievementIcon name={ach.icon} className="w-5 h-5" />
                </span>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums flex items-center gap-1 ${
                    ach.earned
                      ? 'text-[#139E74] dark:text-[#20C997]'
                      : 'text-[#637795] dark:text-[#A6B1C8]'
                  }`}
                >
                  {!ach.earned && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                  {ach.earned ? 'Earned' : `+${ach.rewardPoints} pts`}
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-[#102447] dark:text-[#F5F7FF]">
                {ach.title}
              </h2>
              <p className="mt-1 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                {ach.description}
              </p>
            </div>

            <div className="mt-5">
              <ProgressBar
                value={ach.progress}
                max={ach.target}
                label={`${ach.category} · ${ach.progress}/${ach.target}`}
                tone={ach.earned ? 'success' : 'blue'}
              />
            </div>
          </div>
          </ScrollReveal>
        ))}
      </div>
    </main>
  );
}
