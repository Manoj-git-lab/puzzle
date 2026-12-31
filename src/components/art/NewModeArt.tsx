import { ConnectIcon } from '../../game/types';

/** Original sleeping or patrolling cat SVG for Sneaky Maze levels */
export function CatGuardIcon({
  kind,
  size = 42,
}: {
  kind: 'sleeping' | 'patrol';
  size?: number;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        kind === 'sleeping' ? 'animate-rr-breathe' : 'animate-rr-walk'
      }`}
      style={{ width: size, height: size }}
      aria-label={kind === 'sleeping' ? 'Sleeping cat' : 'Patrolling cat'}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-sm" aria-hidden="true">
        {/* Tail */}
        <path
          d={kind === 'sleeping' ? 'M14 44 Q6 36 16 28' : 'M15 44 Q4 30 14 20'}
          fill="none"
          stroke={kind === 'sleeping' ? '#475569' : '#1E293B'}
          strokeWidth="5.5"
          strokeLinecap="round"
          className={kind === 'patrol' ? 'animate-rr-tail' : undefined}
        />
        {/* Body */}
        <ellipse
          cx="33"
          cy={kind === 'sleeping' ? 41 : 40}
          rx={kind === 'sleeping' ? 20 : 16}
          ry={kind === 'sleeping' ? 13 : 14}
          fill={kind === 'sleeping' ? '#64748B' : '#334155'}
        />
        {/* Belly patch */}
        <ellipse cx="33" cy="44" rx="9" ry="7" fill="#E2E8F0" opacity="0.85" />
        {/* Head */}
        <circle cx={kind === 'sleeping' ? 40 : 34} cy={kind === 'sleeping' ? 32 : 25} r="13" fill={kind === 'sleeping' ? '#64748B' : '#334155'} />
        {/* Ears */}
        <polygon
          points={kind === 'sleeping' ? '30,24 33,12 40,21' : '22,19 24,7 32,16'}
          fill={kind === 'sleeping' ? '#475569' : '#1E293B'}
        />
        <polygon
          points={kind === 'sleeping' ? '32,22 34,15 38,20' : '24,17 25,11 30,16'}
          fill="#FDA4AF"
        />
        <polygon
          points={kind === 'sleeping' ? '44,22 50,12 52,25' : '37,16 44,7 46,19'}
          fill={kind === 'sleeping' ? '#475569' : '#1E293B'}
        />
        <polygon
          points={kind === 'sleeping' ? '45,21 49,15 50,22' : '38,16 43,11 44,17'}
          fill="#FDA4AF"
        />
        {/* Face */}
        {kind === 'sleeping' ? (
          <g stroke="#0F172A" strokeWidth="2.2" fill="none" strokeLinecap="round">
            <path d="M33 32 Q36 35 39 32" />
            <path d="M43 32 Q46 35 49 32" />
          </g>
        ) : (
          <g>
            <circle cx="29" cy="24" r="3" fill="#FDE047" />
            <circle cx="29" cy="24" r="1.4" fill="#0F172A" />
            <circle cx="39" cy="24" r="3" fill="#FDE047" />
            <circle cx="39" cy="24" r="1.4" fill="#0F172A" />
          </g>
        )}
        {/* Nose */}
        <polygon
          points={kind === 'sleeping' ? '40,36 42,36 41,38' : '32.5,28 35.5,28 34,30.5'}
          fill="#FB7185"
        />
        {/* Whiskers */}
        <g stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round">
          <line x1={kind === 'sleeping' ? 30 : 22} y1={kind === 'sleeping' ? 36 : 28} x2={kind === 'sleeping' ? 23 : 15} y2={kind === 'sleeping' ? 35 : 27} />
          <line x1={kind === 'sleeping' ? 30 : 22} y1={kind === 'sleeping' ? 38 : 30} x2={kind === 'sleeping' ? 23 : 15} y2={kind === 'sleeping' ? 39 : 31} />
          <line x1={kind === 'sleeping' ? 50 : 46} y1={kind === 'sleeping' ? 36 : 28} x2={kind === 'sleeping' ? 57 : 53} y2={kind === 'sleeping' ? 35 : 27} />
          <line x1={kind === 'sleeping' ? 50 : 46} y1={kind === 'sleeping' ? 38 : 30} x2={kind === 'sleeping' ? 57 : 53} y2={kind === 'sleeping' ? 39 : 31} />
        </g>
        {/* Paws */}
        <ellipse cx="26" cy="52" rx="5" ry="3.2" fill="#E2E8F0" />
        <ellipse cx="40" cy="52" rx="5" ry="3.2" fill="#E2E8F0" />
        {/* Floating Zzz for sleeping cat */}
        {kind === 'sleeping' && (
          <g fill="#1769FF" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">
            <text x="48" y="16" fontSize="11" className="animate-rr-float-gentle">z</text>
            <text x="53" y="10" fontSize="8" opacity="0.7">z</text>
          </g>
        )}
      </svg>
    </div>
  );
}

/** Original golden cheese wedge SVG for Sneaky Maze food pickups */
export function CheeseFoodIcon({ size = 34, collected = false }: { size?: number; collected?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`transition-all duration-200 ${collected ? 'scale-50 opacity-30' : 'animate-rr-float-gentle drop-shadow-sm'}`}
      aria-label={collected ? 'Cheese collected' : 'Cheese food'}
    >
      <path d="M6 32 L24 10 L42 26 L42 36 L6 36 Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M6 32 L24 10 L42 26 L6 32 Z" fill="#FEF08A" />
      <circle cx="19" cy="31" r="3" fill="#D97706" opacity="0.55" />
      <circle cx="31" cy="31" r="3.6" fill="#D97706" opacity="0.55" />
      <circle cx="25" cy="23" r="2.2" fill="#D97706" opacity="0.4" />
    </svg>
  );
}

/** Original warm honeycomb hive SVG for Bee Wall Maze destination */
export function HoneycombHiveIcon({ size = 38 }: { size?: number }) {
  return (
    <svg viewBox="0 0 56 56" width={size} height={size} className="drop-shadow-sm" aria-label="Honeycomb hive">
      <ellipse cx="28" cy="18" rx="14" ry="8" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
      <ellipse cx="28" cy="26" rx="18" ry="9" fill="#FBBF24" stroke="#B45309" strokeWidth="1.8" />
      <ellipse cx="28" cy="35" rx="16" ry="8.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
      <ellipse cx="28" cy="43" rx="11" ry="6" fill="#D97706" stroke="#92400E" strokeWidth="1.8" />
      <ellipse cx="28" cy="35" rx="5.5" ry="6.5" fill="#451A03" />
      <path d="M22 14 Q28 10 34 14" stroke="#FEF08A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Original glowing key icon for gated mazes (supports sequence order badges) */
export function KeyBadgeIcon({
  color = '#F59E0B',
  size = 28,
  order,
  locked = false,
}: {
  color?: string;
  size?: number;
  order?: number;
  locked?: boolean;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center transition-opacity ${
        locked ? 'opacity-45 grayscale-[0.35]' : 'animate-rr-float-gentle'
      }`}
      style={{ width: size, height: size }}
      aria-label={order !== undefined ? `Key ${order}${locked ? ' (collect earlier key first)' : ''}` : 'Key'}
    >
      <svg viewBox="0 0 40 40" width={size} height={size} className="drop-shadow-sm" aria-hidden="true">
        <circle cx="13" cy="20" r="8" fill={color} stroke="#FFFFFF" strokeWidth="2.2" />
        <circle cx="13" cy="20" r="3" fill="#FFFFFF" />
        <rect x="20" y="17.5" width="15" height="5" rx="2.5" fill={color} stroke="#FFFFFF" strokeWidth="1.8" />
        <rect x="27" y="21.5" width="3.5" height="6" rx="1.2" fill={color} />
        <rect x="31.5" y="21.5" width="3.5" height="4.5" rx="1.2" fill={color} />
      </svg>
      {order !== undefined && (
        <span
          className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow ring-1 ring-white"
          style={{ backgroundColor: color }}
        >
          {order}
        </span>
      )}
    </div>
  );
}

/** Original shimmering crystal portal ring for Crystal Labyrinth & Grand Finale */
export function PortalBadgeIcon({
  color = '#14B8A6',
  label = 'A',
  size = 38,
}: {
  color?: string;
  label?: string;
  size?: number;
}) {
  return (
    <div
      className="relative inline-flex items-center justify-center pointer-events-none"
      style={{ width: size, height: size }}
      aria-label={`Portal ${label}`}
    >
      <svg viewBox="0 0 48 48" width={size} height={size} className="drop-shadow-sm" aria-hidden="true">
        <circle cx="24" cy="24" r="19" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="2.5" strokeDasharray="6 3" className="animate-spin" style={{ transformOrigin: '24px 24px', animationDuration: '9s' }} />
        <circle cx="24" cy="24" r="12" fill={color} fillOpacity="0.30" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="24" cy="24" r="6" fill={color} />
      </svg>
      <span className="absolute text-[10px] font-black text-white drop-shadow">{label}</span>
    </div>
  );
}

/** Original carved snow igloo SVG for Frozen Kingdom destination */
export function IglooIcon({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 56 56" width={size} height={size} className="drop-shadow-sm" aria-label="Igloo sanctuary">
      <path d="M8 42 A20 20 0 0 1 48 42 Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
      <path d="M13 33 L43 33 M18 25 L38 25" stroke="#7DD3FC" strokeWidth="1.6" />
      <path d="M22 42 L22 33 A6 6 0 0 1 34 33 L34 42 Z" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="1.6" />
      <ellipse cx="28" cy="43" rx="22" ry="3.5" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}

/** Original stone castle keep SVG for Ring Fortress center */
export function FortressKeepIcon({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 56 56" width={size} height={size} className="drop-shadow-sm" aria-label="Fortress keep">
      <rect x="14" y="20" width="28" height="24" rx="2" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
      <rect x="12" y="13" width="7" height="9" fill="#94A3B8" stroke="#334155" strokeWidth="1.8" />
      <rect x="24.5" y="11" width="7" height="11" fill="#94A3B8" stroke="#334155" strokeWidth="1.8" />
      <rect x="37" y="13" width="7" height="9" fill="#94A3B8" stroke="#334155" strokeWidth="1.8" />
      <path d="M22 44 L22 34 A6 6 0 0 1 34 34 L34 44 Z" fill="#1E293B" />
      <polygon points="28,3 37,8 28,11" fill="#10B981" />
    </svg>
  );
}

/** Original animal emblem glyphs for Colour Connect (colorblind-friendly!) */
export function ConnectPairIcon({ icon, size = 22 }: { icon: ConnectIcon; size?: number }) {
  switch (icon) {
    case 'fox':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon points="7,15 10,5 16,12" fill="#FFFFFF" />
          <polygon points="25,15 22,5 16,12" fill="#FFFFFF" />
          <polygon points="7,15 16,27 25,15 16,11" fill="#FFFFFF" />
          <circle cx="13" cy="17" r="1.7" fill="#102447" />
          <circle cx="19" cy="17" r="1.7" fill="#102447" />
          <circle cx="16" cy="22.5" r="2" fill="#102447" />
        </svg>
      );
    case 'turtle':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <circle cx="16" cy="9" r="3.6" fill="#FFFFFF" />
          <ellipse cx="16" cy="18.5" rx="9" ry="7.5" fill="#FFFFFF" />
          <circle cx="8" cy="15" r="2.3" fill="#FFFFFF" />
          <circle cx="24" cy="15" r="2.3" fill="#FFFFFF" />
          <circle cx="9.5" cy="24" r="2.2" fill="#FFFFFF" />
          <circle cx="22.5" cy="24" r="2.2" fill="#FFFFFF" />
          <path d="M11 18.5 L21 18.5 M16 12.5 L16 24.5" stroke="#0D6E52" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <circle cx="16" cy="17" r="8" fill="#FFFFFF" />
          <polygon points="23,15 29,17 23,19.5" fill="#FDE047" />
          <circle cx="18.5" cy="15" r="1.8" fill="#102447" />
          <path d="M10 18 Q13 13 17 18 Q13 22 10 18 Z" fill="#DCEBFF" />
        </svg>
      );
    case 'bee':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <ellipse cx="12" cy="10" rx="4.5" ry="3.2" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="20" cy="10" rx="4.5" ry="3.2" fill="#FFFFFF" opacity="0.9" />
          <ellipse cx="16" cy="18.5" rx="9" ry="6.5" fill="#FFFFFF" />
          <rect x="12" y="13" width="2.8" height="11" rx="1.2" fill="#102447" />
          <rect x="17" y="13" width="2.8" height="11" rx="1.2" fill="#102447" />
        </svg>
      );
    case 'bunny':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <ellipse cx="12" cy="9.5" rx="2.6" ry="6.5" fill="#FFFFFF" />
          <ellipse cx="20" cy="9.5" rx="2.6" ry="6.5" fill="#FFFFFF" />
          <circle cx="16" cy="19.5" r="7.5" fill="#FFFFFF" />
          <circle cx="13.5" cy="18.5" r="1.5" fill="#102447" />
          <circle cx="18.5" cy="18.5" r="1.5" fill="#102447" />
        </svg>
      );
    case 'bear':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <circle cx="9.5" cy="9.5" r="3.6" fill="#FFFFFF" />
          <circle cx="22.5" cy="9.5" r="3.6" fill="#FFFFFF" />
          <circle cx="16" cy="17.5" r="8.5" fill="#FFFFFF" />
          <circle cx="13" cy="16" r="1.4" fill="#102447" />
          <circle cx="19" cy="16" r="1.4" fill="#102447" />
          <ellipse cx="16" cy="21" rx="3" ry="2" fill="#102447" opacity="0.2" />
          <circle cx="16" cy="20" r="1.5" fill="#102447" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon points="8,11 10,5 15,10" fill="#FFFFFF" />
          <polygon points="24,11 22,5 17,10" fill="#FFFFFF" />
          <ellipse cx="16" cy="18" rx="8.5" ry="9" fill="#FFFFFF" />
          <circle cx="12.5" cy="16" r="2.7" fill="#312E81" />
          <circle cx="19.5" cy="16" r="2.7" fill="#312E81" />
          <circle cx="12.5" cy="16" r="1.2" fill="#FFFFFF" />
          <circle cx="19.5" cy="16" r="1.2" fill="#FFFFFF" />
          <polygon points="14.5,19 17.5,19 16,22" fill="#FDE047" />
        </svg>
      );
    case 'panda':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <circle cx="9.5" cy="9.5" r="3.4" fill="#1E293B" />
          <circle cx="22.5" cy="9.5" r="3.4" fill="#1E293B" />
          <circle cx="16" cy="17.5" r="8.2" fill="#FFFFFF" />
          <ellipse cx="12.4" cy="16.5" rx="2.6" ry="2.2" fill="#1E293B" />
          <ellipse cx="19.6" cy="16.5" rx="2.6" ry="2.2" fill="#1E293B" />
          <circle cx="12.4" cy="16.5" r="0.9" fill="#FFFFFF" />
          <circle cx="19.6" cy="16.5" r="0.9" fill="#FFFFFF" />
          <circle cx="16" cy="20.5" r="1.4" fill="#1E293B" />
        </svg>
      );
    case 'whale':
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <path d="M5 17 Q5 9 16 9 Q26 9 27 18 Q26 24 16 24 Q8 24 5 17 Z" fill="#FFFFFF" />
          <polygon points="24,18 30,13 30,23" fill="#FFFFFF" />
          <circle cx="11" cy="16.5" r="1.5" fill="#102447" />
          <path d="M13 6 Q15 3 16 6 Q17 3 19 6" fill="none" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'fish':
    default:
      return (
        <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
          <polygon points="7,16 1,10 1,22" fill="#FFFFFF" />
          <ellipse cx="17" cy="16" rx="10" ry="6.5" fill="#FFFFFF" />
          <circle cx="22" cy="14.5" r="1.6" fill="#102447" />
        </svg>
      );
  }
}
