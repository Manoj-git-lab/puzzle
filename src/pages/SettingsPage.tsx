import { useState } from 'react';
import { Moon, Sparkles, Sun, Trash2 } from 'lucide-react';
import { ScrollReveal } from '../components/Motion';
import { ConfirmModal, GlassButton } from '../components/UI';
import { AppSettings, LanguageCode, MotionMode, PageRoute, UserProfile } from '../game/types';

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">{label}</p>
        <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 cursor-pointer ${
          checked
            ? 'bg-gradient-to-r from-[#1769FF] to-[#398BFF] shadow-[0_4px_12px_-2px_rgba(23,105,255,0.45)]'
            : 'bg-[#DCEBFF] dark:bg-white/15'
        }`}
      >
        <span
          className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage({
  settings,
  profile,
  guestActive = false,
  onUpdateSettings,
  onSignOut,
  onResetAllProgress,
  onReplayIntro,
  onNavigate,
}: {
  settings: AppSettings;
  profile: UserProfile;
  guestActive?: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSignOut: () => void;
  onResetAllProgress: () => void;
  onReplayIntro: () => void;
  onNavigate: (route: PageRoute) => void;
}) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-6">
      <ScrollReveal className="mb-2">
        <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-1.5">
          Preferences
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF]">
          Settings
        </h1>
        <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8]">
          Tune audio, theme, animations, language, and accessibility options. All preferences save automatically.
        </p>
      </ScrollReveal>

      {/* Audio */}
      <ScrollReveal delay={0.04}>
      <section className="rr-glass-panel rounded-3xl px-6 py-2 divide-y divide-[#DCEBFF] dark:divide-white/[0.08]">
        <h2 className="py-4 text-sm font-bold text-[#102447] dark:text-[#F5F7FF]">Audio</h2>
        <ToggleRow
          label="Sound Effects"
          description="Play tactile tones when selecting nodes, undoing moves, hitting barriers, or verifying routes."
          checked={settings.soundEnabled}
          onChange={(v) => onUpdateSettings({ soundEnabled: v })}
        />
        <ToggleRow
          label="Ambient Music Pad"
          description="Gentle synthesized background chord while browsing and solving puzzles."
          checked={settings.musicEnabled}
          onChange={(v) => onUpdateSettings({ musicEnabled: v })}
        />
      </section>
      </ScrollReveal>

      {/* Appearance & Motion */}
      <ScrollReveal delay={0.08}>
      <section className="rr-glass-panel rounded-3xl p-6 space-y-5">
        <h2 className="text-sm font-bold text-[#102447] dark:text-[#F5F7FF]">Appearance &amp; Motion</h2>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">Color Theme</p>
            <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mt-0.5">
              Switch between crisp Blue &amp; White glass light mode and midnight dark mode.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#DCEBFF]/60 dark:bg-[#080D1B]/70 border border-white/80 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-[#1769FF] text-white shadow-[0_4px_12px_-2px_rgba(23,105,255,0.4)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-[#1769FF] text-white shadow-[0_4px_12px_-2px_rgba(23,105,255,0.4)]'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447] dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DCEBFF] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">Animation Preference</p>
            <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mt-0.5">
              Reduce motion disables floating orbs, flowing dashes, pulses, and victory confetti.
            </p>
          </div>
          <select
            aria-label="Animation preference"
            value={settings.motion}
            onChange={(e) => onUpdateSettings({ motion: e.target.value as MotionMode })}
            className="px-3.5 py-2 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
          >
            <option value="system">System Default</option>
            <option value="full">Full Animations</option>
            <option value="reduced">Reduced Motion</option>
          </select>
        </div>

        <div className="pt-4 border-t border-[#DCEBFF] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">Interface Language</p>
            <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mt-0.5">
              Translates core navigation and gameplay HUD controls.
            </p>
          </div>
          <select
            aria-label="Interface language"
            value={settings.language}
            onChange={(e) => onUpdateSettings({ language: e.target.value as LanguageCode })}
            className="px-3.5 py-2 rounded-xl border border-[#DCEBFF] dark:border-white/12 bg-white/85 dark:bg-[#080D1B]/70 text-sm text-[#102447] dark:text-[#F5F7FF] focus:outline-none focus:ring-2 focus:ring-[#1769FF]/30 focus:border-[#1769FF]"
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
          </select>
        </div>

        <div className="pt-4 border-t border-[#DCEBFF] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#102447] dark:text-[#F5F7FF]">Opening Animation</p>
            <p className="text-xs text-[#637795] dark:text-[#A6B1C8] mt-0.5">
              Watch the cinematic RouteRiddle opening journey again anytime.
            </p>
          </div>
          <GlassButton type="button" variant="secondary" size="sm" onClick={onReplayIntro}>
            <Sparkles className="w-3.5 h-3.5 text-[#1769FF] dark:text-[#398BFF]" />
            Watch Story
          </GlassButton>
        </div>
      </section>
      </ScrollReveal>

      {/* Accessibility */}
      <ScrollReveal delay={0.1}>
      <section className="rr-glass-panel rounded-3xl px-6 py-2 divide-y divide-[#DCEBFF] dark:divide-white/[0.08]">
        <h2 className="py-4 text-sm font-bold text-[#102447] dark:text-[#F5F7FF]">Accessibility</h2>
        <ToggleRow
          label="High-Contrast Node Borders"
          description="Strengthen outlines around open and available puzzle nodes for extra clarity."
          checked={settings.highContrastNodes}
          onChange={(v) => onUpdateSettings({ highContrastNodes: v })}
        />
        <ToggleRow
          label="Show Grid Coordinates"
          description="Display subtle row and column coordinates on each playable node."
          checked={settings.showGridCoords}
          onChange={(v) => onUpdateSettings({ showGridCoords: v })}
        />
      </section>
      </ScrollReveal>

      {/* Account & Data */}
      <ScrollReveal delay={0.12}>
      <section className="rr-glass-panel rounded-3xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#102447] dark:text-[#F5F7FF]">Account &amp; Local Data</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#637795] dark:text-[#A6B1C8]">
            Signed in as <strong className="text-[#102447] dark:text-[#F5F7FF]">{profile.username}</strong>
          </div>
          {profile.isAuthenticated ? (
            <GlassButton type="button" variant="secondary" size="sm" onClick={onSignOut}>
              Log Out
            </GlassButton>
          ) : guestActive ? (
            <div className="flex items-center gap-2">
              <GlassButton type="button" variant="primary" size="sm" onClick={() => onNavigate('auth')}>
                Create Account
              </GlassButton>
              <GlassButton type="button" variant="secondary" size="sm" onClick={onSignOut}>
                Log Out
              </GlassButton>
            </div>
          ) : (
            <GlassButton type="button" variant="primary" size="sm" onClick={() => onNavigate('auth')}>
              Create Account
            </GlassButton>
          )}
        </div>
        <div className="pt-4 border-t border-[#DCEBFF] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#637795] dark:text-[#A6B1C8]">
            Reset all saved scores, unlocked levels, history, and preferences stored in this browser.
          </p>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#D9384D] dark:text-[#F05265] border border-[#F05265]/40 bg-[#F05265]/6 hover:bg-[#F05265]/12 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset All Progress
          </button>
        </div>
      </section>
      </ScrollReveal>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset all RouteRiddle progress?"
        message="This will clear your completed levels, best scores, earned achievements, game history, and saved profile settings."
        confirmLabel="Yes, Reset Data"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetAllProgress();
        }}
      />
    </main>
  );
}
