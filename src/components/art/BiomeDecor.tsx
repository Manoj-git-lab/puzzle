import React from 'react';
import { BiomeId } from '../../game/animalStories';

/** Static Tailwind v4 class strings so both light & dark biome gradients compile cleanly */
export const BIOME_FRAME_CLASSES: Record<BiomeId, string> = {
  forest: 'from-[#F1FBF6]/95 via-white/92 to-[#EBF5FF]/92 dark:from-[#0D211D]/92 dark:via-[#111A2E]/94 dark:to-[#0E1E2E]/92',
  river: 'from-[#E9F4FF]/95 via-[#F7FBFF]/92 to-[#E3F1FF]/92 dark:from-[#0B1E36]/92 dark:via-[#111A2E]/94 dark:to-[#0A223A]/92',
  snow: 'from-[#F2F8FF]/96 via-white/94 to-[#E6F2FF]/94 dark:from-[#0D1F38]/92 dark:via-[#101C30]/94 dark:to-[#132945]/92',
  'magical-forest': 'from-[#F3F6FF]/95 via-[#FBF9FF]/92 to-[#EBF5FF]/92 dark:from-[#16193A]/92 dark:via-[#111A2E]/94 dark:to-[#10253A]/92',
  savanna: 'from-[#FFF9EC]/95 via-white/92 to-[#F0F7FF]/92 dark:from-[#2A2012]/92 dark:via-[#151D2F]/94 dark:to-[#101C30]/92',
  beach: 'from-[#ECFCFA]/95 via-[#F8FCFF]/92 to-[#FFF8E8]/92 dark:from-[#0B282C]/92 dark:via-[#111E30]/94 dark:to-[#13293A]/92',
  bamboo: 'from-[#EFFBF2]/95 via-white/92 to-[#EAF5FF]/92 dark:from-[#0E241A]/92 dark:via-[#111A2E]/94 dark:to-[#0E202B]/92',
  grassland: 'from-[#FFFBEB]/95 via-[#F8FCFF]/92 to-[#F0FAF4]/92 dark:from-[#222416]/92 dark:via-[#121D32]/94 dark:to-[#102430]/92',
  ocean: 'from-[#E4F4FF]/95 via-[#EFF9FF]/94 to-[#E0F2FE]/94 dark:from-[#07203A]/92 dark:via-[#0A1E36]/94 dark:to-[#092942]/92',
  fantasy: 'from-[#EFF4FF]/95 via-[#F7F3FF]/92 to-[#E8F4FF]/92 dark:from-[#17163B]/92 dark:via-[#121933]/94 dark:to-[#1B1A42]/92',
  garden: 'from-[#FFF4F8]/95 via-white/92 to-[#EFFAF3]/92 dark:from-[#281629]/92 dark:via-[#121A2F]/94 dark:to-[#0F2420]/92',
  mountain: 'from-[#F1F5FA]/95 via-white/92 to-[#EBF2FF]/92 dark:from-[#161D2E]/92 dark:via-[#111A2E]/94 dark:to-[#1A2134]/92',
  eucalyptus: 'from-[#EFFBF7]/95 via-white/92 to-[#EAF5FF]/92 dark:from-[#0D2322]/92 dark:via-[#111A2E]/94 dark:to-[#102430]/92',
  lake: 'from-[#EDF8FF]/95 via-white/94 to-[#E6F4FF]/94 dark:from-[#0A2036]/92 dark:via-[#101C32]/94 dark:to-[#0E2842]/92',
  valley: 'from-[#FFF6EB]/95 via-white/92 to-[#F2F7FF]/92 dark:from-[#2A1D12]/92 dark:via-[#141C30]/94 dark:to-[#101D34]/92',
  jungle: 'from-[#ECFCF0]/95 via-white/92 to-[#F3FBF2]/92 dark:from-[#0B2418]/92 dark:via-[#111D30]/94 dark:to-[#0F2420]/92',
  'deep-ocean': 'from-[#E2F2FF]/95 via-[#EFF8FF]/94 to-[#DBEAFE]/94 dark:from-[#051830]/92 dark:via-[#091C36]/94 dark:to-[#072242]/92',
  'night-forest': 'from-[#EEF3FF]/95 via-white/92 to-[#E8F0FF]/92 dark:from-[#0D162D]/92 dark:via-[#111A2E]/94 dark:to-[#141E3A]/92',
  tundra: 'from-[#F0F6FF]/96 via-white/94 to-[#E5EFFF]/94 dark:from-[#0C1930]/92 dark:via-[#111A2E]/94 dark:to-[#142340]/92',
  'sky-kingdom': 'from-[#FFF4ED]/95 via-[#F8F5FF]/94 to-[#EBF5FF]/94 dark:from-[#2A1424]/92 dark:via-[#151836]/94 dark:to-[#1D1C42]/92',
};

/** Ambient floating particles tailored to each animal level's environment */
export const BiomeAmbientLayer = React.memo(function BiomeAmbientLayer({ biome }: { biome: BiomeId }) {
  const dots = [
    { left: '8%', top: '12%', delay: '0s', dur: '4.2s', size: 8 },
    { left: '22%', top: '76%', delay: '0.7s', dur: '3.8s', size: 10 },
    { left: '42%', top: '18%', delay: '1.3s', dur: '4.6s', size: 7 },
    { left: '66%', top: '82%', delay: '0.4s', dur: '3.6s', size: 11 },
    { left: '84%', top: '24%', delay: '1.9s', dur: '4.1s', size: 9 },
    { left: '92%', top: '64%', delay: '1.1s', dur: '4.8s', size: 7 },
  ];

  if (biome === 'snow' || biome === 'tundra') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              top: '-6px',
              width: d.size,
              height: d.size,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className="absolute rounded-full bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.9)] animate-rr-snow"
          />
        ))}
      </div>
    );
  }

  if (biome === 'sky-kingdom') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              bottom: '8%',
              width: d.size + 1,
              height: d.size + 1,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className={`absolute rounded-full animate-rr-ember ${
              i % 2 === 0
                ? 'bg-[#F97316]/85 shadow-[0_0_12px_rgba(249,115,22,0.8)]'
                : 'bg-[#FDE047]/90 shadow-[0_0_10px_rgba(253,224,71,0.85)]'
            }`}
          />
        ))}
      </div>
    );
  }

  if (biome === 'garden') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              top: d.top,
              width: d.size + 2,
              height: d.size,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className={`absolute rounded-full rotate-45 animate-rr-float-gentle ${
              i % 2 === 0 ? 'bg-[#F472B6]/55' : 'bg-[#FDE68A]/70'
            }`}
          />
        ))}
      </div>
    );
  }

  if (biome === 'ocean' || biome === 'deep-ocean' || biome === 'lake' || biome === 'river' || biome === 'beach') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              bottom: '4%',
              width: d.size + 4,
              height: d.size + 4,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className="absolute rounded-full border border-[#38BDF8]/65 bg-white/35 animate-rr-bubble-up"
          />
        ))}
      </div>
    );
  }

  if (biome === 'forest' || biome === 'bamboo' || biome === 'eucalyptus' || biome === 'jungle') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              top: d.top,
              width: d.size + 2,
              height: d.size - 2,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className="absolute rounded-full bg-[#20C997]/42 rotate-45 animate-rr-float-gentle"
          />
        ))}
      </div>
    );
  }

  if (biome === 'magical-forest' || biome === 'fantasy' || biome === 'night-forest') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
        {dots.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
            className={`absolute rounded-full animate-rr-bubble ${
              i % 2 === 0
                ? 'bg-[#FDE68A]/80 shadow-[0_0_12px_rgba(253,230,138,0.85)]'
                : 'bg-[#818CF8]/65 shadow-[0_0_12px_rgba(129,140,248,0.8)]'
            }`}
          />
        ))}
      </div>
    );
  }

  // Savanna / Grassland / Mountain / Valley subtle breeze motes
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none rounded-[28px]">
      {dots.map((d, i) => (
        <span
          key={i}
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            animationDelay: d.delay,
            animationDuration: d.dur,
          }}
          className="absolute rounded-full bg-[#FBBF24]/35 animate-rr-float-gentle"
        />
      ))}
    </div>
  );
});

/** Biome-themed obstacle SVG rendered inside blocked maze tiles with a subtle blocked indicator */
export const BiomeObstacle = React.memo(function BiomeObstacle({ biome }: { biome: BiomeId }) {
  switch (biome) {
    case 'forest':
    case 'night-forest':
    case 'eucalyptus':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-sway" aria-hidden="true">
          <rect x="21" y="34" width="6" height="9" rx="2" fill="#92400E" />
          <polygon points="24,6 10,24 38,24" fill={biome === 'eucalyptus' ? '#10B981' : '#16A34A'} />
          <polygon points="24,15 11,34 37,34" fill={biome === 'eucalyptus' ? '#059669' : '#15803D'} />
          <circle cx="24" cy="18" r="1.5" fill="#FDE68A" opacity="0.8" />
        </svg>
      );

    case 'garden':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-sway" aria-hidden="true">
          <ellipse cx="24" cy="30" rx="16" ry="12" fill="#22C55E" />
          <circle cx="15" cy="24" r="7" fill="#16A34A" />
          <circle cx="33" cy="24" r="7" fill="#16A34A" />
          <circle cx="19" cy="23" r="3" fill="#F472B6" />
          <circle cx="31" cy="28" r="3" fill="#FDE047" />
          <circle cx="25" cy="19" r="2.5" fill="#FFFFFF" />
        </svg>
      );

    case 'jungle':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-sway" aria-hidden="true">
          <rect x="21" y="18" width="6" height="24" rx="2.5" fill="#78350F" />
          <path d="M24 22 C10 14, 12 6, 24 14 C36 6, 38 14, 24 22 Z" fill="#16A34A" />
          <path d="M24 26 C8 24, 10 34, 22 29" stroke="#22C55E" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M24 26 C40 24, 38 34, 26 29" stroke="#15803D" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'bamboo':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-sway" aria-hidden="true">
          <rect x="14" y="8" width="6" height="34" rx="2.5" fill="#22C55E" />
          <rect x="28" y="12" width="6" height="30" rx="2.5" fill="#16A34A" />
          <line x1="13" y1="20" x2="21" y2="20" stroke="#DCFCE7" strokeWidth="2" />
          <line x1="13" y1="31" x2="21" y2="31" stroke="#DCFCE7" strokeWidth="2" />
          <line x1="27" y1="26" x2="35" y2="26" stroke="#DCFCE7" strokeWidth="2" />
          <path d="M20 14 Q26 8 28 14 Z" fill="#4ADE80" />
        </svg>
      );

    case 'snow':
    case 'tundra':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9" aria-hidden="true">
          <polygon points="24,7 41,20 35,40 13,40 7,20" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="2" />
          <polygon points="24,7 33,20 24,40 13,40 7,20" fill="#E0F2FE" opacity="0.85" />
          <line x1="24" y1="7" x2="24" y2="40" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.9" />
        </svg>
      );

    case 'ocean':
    case 'deep-ocean':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-sway" aria-hidden="true">
          <path d="M24 41 V18 M24 28 C18 28, 13 24, 13 18 M24 24 C30 24, 35 19, 35 13" stroke={biome === 'deep-ocean' ? '#38BDF8' : '#F43F5E'} strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="13" cy="18" r="3" fill={biome === 'deep-ocean' ? '#7DD3FC' : '#FB7185'} />
          <circle cx="24" cy="16" r="3" fill={biome === 'deep-ocean' ? '#7DD3FC' : '#FB7185'} />
          <circle cx="35" cy="13" r="3" fill={biome === 'deep-ocean' ? '#7DD3FC' : '#FB7185'} />
        </svg>
      );

    case 'river':
    case 'beach':
    case 'lake':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9" aria-hidden="true">
          <ellipse cx="24" cy="30" rx="16" ry="11" fill={biome === 'lake' ? '#4ADE80' : '#64748B'} />
          <ellipse cx="21" cy="26" rx="10" ry="6" fill={biome === 'lake' ? '#86EFAC' : '#94A3B8'} />
          <path d="M10 39 Q24 44 38 39" stroke="#38BDF8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );

    case 'mountain':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9" aria-hidden="true">
          <polygon points="24,8 42,38 6,38" fill="#64748B" />
          <polygon points="24,8 30,19 24,17 18,20" fill="#F8FAFC" />
          <rect x="8" y="34" width="32" height="7" rx="3.5" fill="#92400E" />
        </svg>
      );

    case 'magical-forest':
    case 'fantasy':
    case 'sky-kingdom':
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9 animate-rr-float-gentle" aria-hidden="true">
          <polygon points="24,6 37,24 24,42 11,24" fill={biome === 'sky-kingdom' ? '#FB923C' : '#818CF8'} stroke="#E0E7FF" strokeWidth="2" />
          <polygon points="24,6 24,42 11,24" fill={biome === 'sky-kingdom' ? '#FDE047' : '#A5B4FC'} opacity="0.85" />
          <circle cx="24" cy="24" r="3.5" fill="#FFFFFF" />
        </svg>
      );

    case 'savanna':
    case 'grassland':
    case 'valley':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-7 h-7 sm:w-9 sm:h-9" aria-hidden="true">
          <ellipse cx="24" cy="32" rx="15" ry="9.5" fill="#D97706" opacity="0.85" />
          <ellipse cx="20" cy="29" rx="9" ry="5" fill="#FBBF24" opacity="0.7" />
          <path d="M13 36 Q10 24 16 20 M34 36 Q38 24 31 19" stroke="#16A34A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
});
