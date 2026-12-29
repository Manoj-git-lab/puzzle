import { useMemo, useState } from 'react';
import { ArrowRight, Play, Trophy } from 'lucide-react';
import { GlassButton, PlayerAvatar, StarRating } from '../components/UI';
import { computePlayerStats, formatTime } from '../game/engine';
import { PUZZLE_LEVELS } from '../game/levels';
import { LeaderboardEntry, PageRoute, PersistedState } from '../game/types';

export function LeaderboardPage({
  state,
  onNavigate,
}: {
  state: PersistedState;
  onNavigate?: (route: PageRoute) => void;
}) {
  const [scope, setScope] = useState<'global' | 'weekly' | 'monthly'>('global');
  const stats = computePlayerStats(state.progress, PUZZLE_LEVELS);

  const filteredHistory = useMemo(() => {
    if (scope === 'global') return state.history;
    const now = Date.now();
    const windowMs = scope === 'weekly' ? 7 * 86400000 : 30 * 86400000;
    return state.history.filter((entry) => now - new Date(entry.completedAt).getTime() <= windowMs);
  }, [scope, state.history]);

  const scopedPoints = useMemo(() => {
    if (scope === 'global') return stats.totalPoints;
    const bestPerLevel = new Map<string, number>();
    for (const run of filteredHistory) {
      const prev = bestPerLevel.get(run.levelId) ?? 0;
      if (run.score > prev) bestPerLevel.set(run.levelId, run.score);
    }
    return Array.from(bestPerLevel.values()).reduce((sum, v) => sum + v, 0);
  }, [scope, stats.totalPoints, filteredHistory]);

  const scopedLevels = useMemo(() => {
    if (scope === 'global') return stats.completedCount;
    return new Set(
      filteredHistory
        .filter((run) => PUZZLE_LEVELS.some((l) => l.id === run.levelId))
        .map((run) => run.levelId)
    ).size;
  }, [scope, stats.completedCount, filteredHistory]);

  const entries: LeaderboardEntry[] = useMemo(() => {
    if (scopedPoints === 0 && filteredHistory.length === 0) return [];
    return [
      {
        rank: 1,
        id: state.profile.id,
        username: state.profile.username,
        avatarId: state.profile.avatarId,
        points: scopedPoints,
        completedLevels: scopedLevels,
        change: 0,
        badge: scopedLevels === PUZZLE_LEVELS.length ? 'Grandmaster' : undefined,
        isCurrentPlayer: true,
      },
    ];
  }, [
    state.profile.id,
    state.profile.username,
    state.profile.avatarId,
    scopedPoints,
    scopedLevels,
    filteredHistory.length,
  ]);

  const myRow = entries[0];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-1.5">
            Rankings
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8]">
            Live standings generated strictly from verified puzzle completions saved in this browser.
          </p>
        </div>

        <div className="rr-glass-control inline-flex items-center gap-1 p-1 rounded-2xl shrink-0">
          {(['global', 'weekly', 'monthly'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setScope(tab)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl capitalize transition-all duration-200 cursor-pointer ${
                scope === tab
                  ? 'bg-[#1769FF] text-white shadow-[0_6px_14px_-4px_rgba(23,105,255,0.4)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Current player highlight strip when player has real data */}
      {myRow ? (
        <>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1769FF] to-[#398BFF] text-white p-5 sm:p-6 shadow-[0_18px_36px_-14px_rgba(23,105,255,0.42)] flex flex-wrap items-center justify-between gap-4">
            <div className="absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />
            <div className="relative flex items-center gap-4">
              <span className="font-mono font-bold text-xl tabular-nums text-white">
                #{myRow.rank}
              </span>
              <PlayerAvatar avatarId={myRow.avatarId} name={myRow.username} size="md" />
              <div>
                <p className="text-sm font-bold text-white">
                  {myRow.username} (You)
                </p>
                <p className="text-xs text-white/80">
                  {myRow.completedLevels} of {PUZZLE_LEVELS.length} levels completed
                </p>
              </div>
            </div>
            <p className="relative font-mono text-2xl font-bold tabular-nums text-white">
              {myRow.points.toLocaleString()} pts
            </p>
          </div>

          {/* Player Standings Table */}
          <div className="rr-glass-panel rounded-3xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCEBFF] dark:border-white/[0.08] text-xs font-semibold text-[#637795] dark:text-[#A6B1C8]">
                  <th className="py-4 px-5">Rank</th>
                  <th className="py-4 px-4">Player</th>
                  <th className="py-4 px-4 text-right">Levels</th>
                  <th className="py-4 px-5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEBFF]/70 dark:divide-white/[0.06] text-sm">
                {entries.map((entry) => (
                  <tr
                    key={`${scope}-${entry.id}`}
                    className="bg-[#DCEBFF]/45 dark:bg-[#1769FF]/15"
                  >
                    <td className="py-4 px-5 font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                      {entry.rank}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3 min-w-[160px]">
                        <PlayerAvatar avatarId={entry.avatarId} name={entry.username} size="sm" />
                        <div>
                          <p className="font-semibold text-[#102447] dark:text-[#F5F7FF]">
                            {entry.username}
                            <span className="ml-2 text-xs font-medium text-[#1769FF] dark:text-[#398BFF]">
                              (You)
                            </span>
                          </p>
                          {entry.badge && (
                            <p className="text-[11px] text-[#637795] dark:text-[#A6B1C8]">{entry.badge}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-mono tabular-nums text-[#637795] dark:text-[#A6B1C8]">
                      {entry.completedLevels}/{PUZZLE_LEVELS.length}
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                      {entry.points.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Verified Runs Breakdown */}
          {filteredHistory.length > 0 && (
            <section className="rr-glass-panel rounded-3xl p-6 sm:p-7 space-y-4">
              <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">
                Recent Verified Runs
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#DCEBFF] dark:border-white/[0.08] text-xs font-semibold text-[#637795] dark:text-[#A6B1C8]">
                      <th className="py-3 pr-4">Level</th>
                      <th className="py-3 px-3">Difficulty</th>
                      <th className="py-3 px-3 text-right">Moves</th>
                      <th className="py-3 px-3 text-right">Time</th>
                      <th className="py-3 px-3 text-center">Stars</th>
                      <th className="py-3 pl-3 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCEBFF]/70 dark:divide-white/[0.06]">
                    {filteredHistory.slice(0, 15).map((run) => (
                      <tr key={run.id}>
                        <td className="py-3 pr-4 font-semibold text-[#102447] dark:text-[#F5F7FF]">
                          {run.levelNumber === 99 ? 'Daily' : `Lv.${run.levelNumber}`} · {run.levelTitle}
                        </td>
                        <td className="py-3 px-3 text-[#637795] dark:text-[#A6B1C8]">{run.difficulty}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                          {run.moves}/{run.parMoves}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                          {formatTime(run.timeSeconds)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <StarRating stars={run.stars} size="xs" />
                        </td>
                        <td className="py-3 pl-3 text-right font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                          {run.score.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="rr-glass-panel rounded-3xl py-16 px-6 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF] flex items-center justify-center mb-5">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">
            No leaderboard entries yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
            {scope === 'global'
              ? 'Complete your first puzzle route to record your score, clear count, and personal ranking here.'
              : `No verified puzzle completions recorded for the ${scope} window yet.`}
          </p>
          {onNavigate && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <GlassButton type="button" variant="primary" size="md" onClick={() => onNavigate('play')}>
                <Play className="w-4 h-4 fill-current" />
                Start Playing
              </GlassButton>
              <GlassButton type="button" variant="glass" size="md" onClick={() => onNavigate('levels')}>
                <span>Explore Levels</span>
                <ArrowRight className="w-4 h-4" />
              </GlassButton>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
