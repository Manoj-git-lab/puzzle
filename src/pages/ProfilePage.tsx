import React, { useState } from 'react';
import { Check, Edit3 } from 'lucide-react';
import { ScrollReveal } from '../components/effects/Motion';
import { AchievementIcon, GlassButton, PlayerAvatar, StarRating } from '../components/UI';
import { ACHIEVEMENTS, AVATAR_PRESETS } from '../game/data';
import { computePlayerStats, evaluateAchievements, formatTime } from '../game/engine';
import { PUZZLE_LEVELS } from '../game/levels';
import { PersistedState, UserProfile } from '../game/types';

export function ProfilePage({
  state,
  onUpdateProfile,
  onNotify,
}: {
  state: PersistedState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const stats = computePlayerStats(state.progress, PUZZLE_LEVELS);
  const achievements = evaluateAchievements(state, PUZZLE_LEVELS, ACHIEVEMENTS).filter((a) => a.earned);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(state.profile.username);
  const [bio, setBio] = useState(state.profile.bio);
  const [avatarId, setAvatarId] = useState(state.profile.avatarId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().length < 2) {
      onNotify('error', 'Username must be at least 2 characters.');
      return;
    }
    onUpdateProfile({
      username: username.trim(),
      bio: bio.trim(),
      avatarId,
    });
    setEditing(false);
    onNotify('success', 'Profile updated.');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-8">
      {/* Glass Profile Card */}
      <ScrollReveal>
      <section className="rr-glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <PlayerAvatar avatarId={state.profile.avatarId} name={state.profile.username} size="xl" />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
                {state.profile.username}
              </h1>
              <p className="mt-1 text-sm text-[#637795] dark:text-[#A6B1C8]">
                Level {stats.playerLevel} · {state.profile.isGuest ? 'Guest Mode' : state.profile.email} · Joined {state.profile.joinedAt}
              </p>
              <p className="mt-2 text-sm text-[#102447]/85 dark:text-[#F5F7FF]/85 max-w-xl">
                {state.profile.bio}
              </p>
            </div>
          </div>

          <GlassButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setUsername(state.profile.username);
              setBio(state.profile.bio);
              setAvatarId(state.profile.avatarId);
              setEditing((v) => !v);
            }}
            className="shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>{editing ? 'Cancel' : 'Edit Profile'}</span>
          </GlassButton>
        </div>

        {/* Edit Profile Form */}
        {editing && (
          <form
            onSubmit={handleSave}
            className="mt-6 pt-6 border-t border-[#DCEBFF] dark:border-white/[0.08] space-y-5 animate-rr-fade-up"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="profile-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-bio"
                  className="block text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-1.5"
                >
                  Short Bio
                </label>
                <input
                  id="profile-bio"
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#102447] dark:text-[#A6B1C8] mb-2.5">
                Choose Avatar
              </p>
              <div className="flex flex-wrap gap-3">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarId(preset.id)}
                      aria-label={`Select avatar ${preset.label}`}
                      className={`relative rounded-full p-0.5 transition-transform cursor-pointer ${
                        selected ? 'ring-2 ring-[#1769FF] dark:ring-[#398BFF] scale-105' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <PlayerAvatar avatarId={preset.id} name={preset.label} size="md" />
                      {selected && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1769FF] text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <GlassButton type="submit" variant="primary" size="md">
                Save Changes
              </GlassButton>
            </div>
          </form>
        )}

        {/* Stats Strip */}
        <div className="mt-8 pt-6 border-t border-[#DCEBFF] dark:border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white/65 dark:bg-[#080D1B]/55 border border-white/80 dark:border-white/[0.06] p-4">
            <p className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">Total Points</p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
              {stats.totalPoints.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl bg-white/65 dark:bg-[#080D1B]/55 border border-white/80 dark:border-white/[0.06] p-4">
            <p className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">Completed Puzzles</p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
              {stats.completedCount}/{PUZZLE_LEVELS.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/65 dark:bg-[#080D1B]/55 border border-white/80 dark:border-white/[0.06] p-4">
            <p className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">Best Score</p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#139E74] dark:text-[#20C997]">
              {stats.bestScore.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl bg-white/65 dark:bg-[#080D1B]/55 border border-white/80 dark:border-white/[0.06] p-4">
            <p className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">Badges Earned</p>
            <p className="mt-1 text-xl font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
              {achievements.length}/{ACHIEVEMENTS.length}
            </p>
          </div>
        </div>
      </section>
      </ScrollReveal>

      {/* Earned Badges */}
      <ScrollReveal delay={0.05}>
      <section className="rr-glass-panel rounded-3xl p-6 sm:p-7">
        <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF] mb-4">
          Earned Achievements
        </h2>
        {achievements.length === 0 ? (
          <p className="text-sm text-[#637795] dark:text-[#A6B1C8]">
            No badges earned yet. Solve a puzzle to add your first emblem here.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/75 dark:bg-[#080D1B]/55 border border-[#DCEBFF] dark:border-white/[0.06]"
              >
                <span className="w-10 h-10 rounded-xl bg-[#20C997]/15 text-[#139E74] dark:text-[#20C997] flex items-center justify-center shrink-0">
                  <AchievementIcon name={a.icon} className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF] truncate">
                    {a.title}
                  </p>
                  <p className="text-xs text-[#637795] dark:text-[#A6B1C8] truncate">{a.category}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </ScrollReveal>

      {/* Game History */}
      <ScrollReveal delay={0.08}>
      <section className="rr-glass-panel rounded-3xl p-6 sm:p-7">
        <h2 className="text-lg font-bold text-[#102447] dark:text-[#F5F7FF] mb-4">Game History</h2>
        {state.history.length === 0 ? (
          <p className="text-sm text-[#637795] dark:text-[#A6B1C8]">
            Completed runs will appear here with moves, time, stars, and score.
          </p>
        ) : (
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
                {state.history.slice(0, 15).map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 pr-4 font-semibold text-[#102447] dark:text-[#F5F7FF]">
                      {h.levelNumber === 99 ? 'Daily' : `Lv.${h.levelNumber}`} · {h.levelTitle}
                    </td>
                    <td className="py-3 px-3 text-[#637795] dark:text-[#A6B1C8]">{h.difficulty}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                      {h.moves}/{h.parMoves}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                      {formatTime(h.timeSeconds)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <StarRating stars={h.stars} size="xs" />
                    </td>
                    <td className="py-3 pl-3 text-right font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                      {h.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </ScrollReveal>
    </main>
  );
}
