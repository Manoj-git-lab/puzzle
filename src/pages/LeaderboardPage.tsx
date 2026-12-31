import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Play, RefreshCw, Trophy, WifiOff } from 'lucide-react';
import { PathDrawingLoader, ScrollReveal } from '../components/effects/Motion';
import { GlassButton, PlayerAvatar, StarRating } from '../components/UI';
import { formatTime } from '../game/engine';
import { PUZZLE_LEVELS } from '../game/levels';
import { LeaderboardEntry, PageRoute, PersistedState } from '../game/types';
import { fetchGlobalLeaderboard } from '../lib/cloudSync';
import { formatFirebaseErrorMessage } from '../lib/firebase';
import { useOnlineStatus } from '../lib/useOnlineStatus';

export function LeaderboardPage({
  state,
  guestActive = false,
  onNavigate,
  onStartPlaying,
  onPlayLevel,
}: {
  state: PersistedState;
  guestActive?: boolean;
  onNavigate?: (route: PageRoute) => void;
  onStartPlaying?: () => void;
  onPlayLevel?: (levelId: string) => void;
}) {
  const isOnline = useOnlineStatus();
  const [scope, setScope] = useState<'global' | 'weekly' | 'monthly'>('global');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const handleRetry = useCallback(() => {
    setRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    if (!isOnline) {
      setEntries([]);
      setLoading(false);
      setLoadError('You appear to be offline. Reconnect to view global rankings.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    fetchGlobalLeaderboard(scope, state.profile.isAuthenticated ? state.profile.id : undefined)
      .then((rows) => {
        if (!active) return;
        setEntries(rows);
      })
      .catch((err) => {
        if (!active) return;
        setEntries([]);
        setLoadError(formatFirebaseErrorMessage(err, isOnline));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [scope, state.profile.isAuthenticated, state.profile.id, isOnline, retryTick]);

  const myRow = entries.find((e) => e.isCurrentPlayer);

  const handleStartPlaying = () => {
    if (onStartPlaying) onStartPlaying();
    else if (onPlayLevel) onPlayLevel('lvl-1');
    else onNavigate?.('levels');
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      <ScrollReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-1.5">
            Rankings
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
            Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8]">
            {state.profile.isAuthenticated
              ? 'Live rankings from verified RouteRiddle player routes.'
              : 'Guest progress is saved only in this browser and does not appear on the global leaderboard.'}
          </p>
        </div>

        <div className="rr-glass-control inline-flex items-center gap-1 p-1 rounded-2xl shrink-0">
          {(['global', 'weekly', 'monthly'] as const).map((tab) => {
            const active = scope === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setScope(tab)}
                className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-xl capitalize cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1769FF] text-white shadow-[0_6px_14px_-4px_rgba(23,105,255,0.4)]'
                    : 'text-[#475D7F] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>
      </ScrollReveal>

      {myRow && (
        <ScrollReveal delay={0.04} className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1769FF] to-[#398BFF] text-white p-5 sm:p-6 shadow-[0_18px_36px_-14px_rgba(23,105,255,0.42)] flex flex-wrap items-center justify-between gap-4">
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
        </ScrollReveal>
      )}

      {loading ? (
        <div className="rr-glass-panel rounded-3xl px-6">
          <PathDrawingLoader label="Loading rankings..." />
        </div>
      ) : loadError ? (
        <div
          role="alert"
          data-testid="leaderboard-error"
          className="rr-glass-panel rounded-3xl py-14 px-6 text-center flex flex-col items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#F05265]/12 text-[#B81E34] dark:text-[#FF9AA7] flex items-center justify-center">
            <WifiOff className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md">
            <p className="text-base font-bold text-[#102447] dark:text-[#F5F7FF]">
              {isOnline ? 'Could not load rankings' : 'You are offline'}
            </p>
            <p className="text-sm text-[#637795] dark:text-[#A6B1C8]">{loadError}</p>
          </div>
          <GlassButton
            type="button"
            variant="primary"
            size="sm"
            onClick={handleRetry}
            ariaLabel="Retry loading leaderboard"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Retry
          </GlassButton>
        </div>
      ) : entries.length > 0 ? (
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
              {entries.map((entry, idx) => (
                <motion.tr
                  key={`${scope}-${entry.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{ duration: 0.24, delay: Math.min(idx * 0.025, 0.2), ease: [0.22, 1, 0.36, 1] }}
                  className={entry.isCurrentPlayer ? 'bg-[#DCEBFF]/45 dark:bg-[#1769FF]/15' : 'hover:bg-[#F0F7FF]/60 dark:hover:bg-white/[0.03] transition-colors'}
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
                          {entry.isCurrentPlayer && (
                            <span className="ml-2 text-xs font-medium text-[#1769FF] dark:text-[#398BFF]">
                              (You)
                            </span>
                          )}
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
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ScrollReveal className="rr-glass-panel rounded-3xl py-16 px-6 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-[#1769FF]/12 text-[#1769FF] dark:text-[#398BFF] flex items-center justify-center mb-5">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">
            No leaderboard entries yet
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
            {scope === 'global'
              ? 'Sign in and complete your first puzzle route to claim the #1 spot.'
              : `No verified puzzle completions recorded for the ${scope} window yet.`}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <GlassButton type="button" variant="primary" size="md" onClick={handleStartPlaying}>
              <Play className="w-4 h-4 fill-current" />
              Start Playing
            </GlassButton>
            {onNavigate && (
              <GlassButton type="button" variant="glass" size="md" onClick={() => onNavigate('levels')}>
                <span>Explore Levels</span>
                <ArrowRight className="w-4 h-4" />
              </GlassButton>
            )}
          </div>
        </ScrollReveal>
      )}

      {/* Personal local history for signed-in or guest players */}
      {(state.profile.isAuthenticated || guestActive) && state.history.length > 0 && (
        <ScrollReveal delay={0.06}>
        <section className="rr-glass-panel rounded-3xl p-6 sm:p-7 space-y-4">
          <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF]">
            {state.profile.isAuthenticated ? 'Your Recent Runs' : 'Your Local Guest Runs'}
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
                {state.history.slice(0, 15).map((run, idx) => (
                  <motion.tr
                    key={run.id}
                    initial={{ opacity: 0, y: 6 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.22, delay: Math.min(idx * 0.02, 0.18), ease: [0.22, 1, 0.36, 1] }}
                  >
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
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        </ScrollReveal>
      )}
    </main>
  );
}
