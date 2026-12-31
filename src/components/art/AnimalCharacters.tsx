import React from 'react';
import { AnimalSpecies } from '../../game/animalStories';

export type AnimalAnimState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'waddling'
  | 'sliding'
  | 'swimming'
  | 'flying'
  | 'hopping'
  | 'climbing'
  | 'swinging'
  | 'waving'
  | 'jumping'
  | 'rolling'
  | 'celebrating';

interface AnimalCharacterProps {
  species: AnimalSpecies;
  role?: 'parent' | 'baby';
  state?: AnimalAnimState;
  facing?: 'right' | 'left';
  size?: number | string;
  className?: string;
}

function getMotionClass(state: AnimalAnimState): string {
  switch (state) {
    case 'walking':
    case 'running':
      return 'animate-rr-walk';
    case 'waddling':
      return 'animate-rr-waddle';
    case 'sliding':
    case 'swimming':
      return 'animate-rr-swim';
    case 'flying':
      return 'animate-rr-fly';
    case 'hopping':
      return 'animate-rr-hop';
    case 'climbing':
      return 'animate-rr-climb';
    case 'swinging':
      return 'animate-rr-swing';
    case 'jumping':
    case 'celebrating':
      return 'animate-rr-jump';
    case 'rolling':
      return 'animate-rr-roll';
    default:
      return 'animate-rr-breathe';
  }
}

export const AnimalCharacter = React.memo(function AnimalCharacter({
  species,
  role = 'parent',
  state = 'idle',
  facing = 'right',
  size = 56,
  className = '',
}: AnimalCharacterProps) {
  const isBaby = role === 'baby';
  const motionCls = getMotionClass(state);
  const tailSpeed = state === 'celebrating' || state === 'waving' ? '0.48s' : '1.2s';
  const scaleFlip = facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)';
  const showWaveHeart = state === 'waving' || state === 'celebrating';

  const Eyes = ({
    lx = 35,
    rx = 45,
    y = 28,
    r = 2.4,
    happy = false,
  }: {
    lx?: number;
    rx?: number;
    y?: number;
    r?: number;
    happy?: boolean;
  }) =>
    happy ? (
      <g stroke="#102447" strokeWidth="2.1" fill="none" strokeLinecap="round">
        <path d={`M${lx - r} ${y + 1} Q${lx} ${y - 3} ${lx + r} ${y + 1}`} />
        <path d={`M${rx - r} ${y + 1} Q${rx} ${y - 3} ${rx + r} ${y + 1}`} />
      </g>
    ) : (
      <g className="animate-rr-blink">
        <circle cx={lx} cy={y} r={r} fill="#102447" />
        <circle cx={lx - 0.7} cy={y - 0.8} r={r * 0.35} fill="#FFFFFF" />
        <circle cx={rx} cy={y} r={r} fill="#102447" />
        <circle cx={rx - 0.7} cy={y - 0.8} r={r * 0.35} fill="#FFFFFF" />
      </g>
    );

  const isHappy = state === 'celebrating';

  const renderSpecies = (): React.ReactNode => {
    switch (species) {
      case 'fox':
        return (
          <g>
            {/* Fluffy animated tail */}
            <g className="animate-rr-tail" style={{ transformOrigin: '20px 44px', animationDuration: tailSpeed }}>
              <path d="M22 44 C8 44, 6 29, 15 26 C21 29, 25 38, 24 44 Z" fill="#F97316" />
              <path d="M10 31 C11 26, 15 25, 17 28 C14 31, 13 33, 10 31 Z" fill="#FFFFFF" />
            </g>
            {/* Body */}
            <ellipse cx="34" cy="44" rx="14" ry="12" fill="#F97316" />
            <ellipse cx="36" cy="47" rx="8" ry="8" fill="#FFF4E6" />
            {/* Legs */}
            <rect x="26" y="51" width="5" height="9" rx="2.5" fill="#7C2D12" />
            <rect x="38" y="51" width="5" height="9" rx="2.5" fill="#7C2D12" />
            {/* Waving front paw when approaching/reunited */}
            {showWaveHeart && (
              <rect x="44" y="38" width="5.5" height="11" rx="2.8" fill="#EA580C" className="animate-rr-wave" />
            )}
            {/* Head */}
            <circle cx="38" cy="28" r="13.5" fill="#FB923C" />
            <path d="M26 24 L24 9 L36 17 Z" fill="#EA580C" />
            <path d="M27.5 21 L26.5 13 L33 17.5 Z" fill="#FDE68A" />
            <path d="M40 16 L51 9 L49 24 Z" fill="#EA580C" />
            <path d="M42.5 17.5 L48.5 13 L47.5 21 Z" fill="#FDE68A" />
            {/* White cheeks */}
            <path d="M26 29 Q38 38 50 29 Q47 41 38 41 Q29 41 26 29 Z" fill="#FFFFFF" />
            <Eyes lx={33} rx={43} y={27} r={isBaby ? 2.6 : 2.2} happy={isHappy} />
            <circle cx="38" cy="32" r="2.2" fill="#102447" />
          </g>
        );

      case 'elephant':
        return (
          <g>
            {/* Little tail */}
            <path d="M18 42 Q12 45 14 52" stroke="#64748B" strokeWidth="3" fill="none" strokeLinecap="round" className="animate-rr-tail" style={{ transformOrigin: '18px 42px' }} />
            {/* Body */}
            <ellipse cx="32" cy="43" rx="16" ry="13" fill="#8FA3BF" />
            {/* Legs */}
            <rect x="20" y="50" width="7" height="11" rx="3" fill="#7388A6" />
            <rect x="34" y="50" width="7" height="11" rx="3" fill="#7388A6" />
            {/* Back ear */}
            <ellipse cx="42" cy="28" rx="9" ry="11" fill="#7A90AD" className="animate-rr-wing" style={{ transformOrigin: '38px 28px', animationDuration: '1.8s' }} />
            {/* Head */}
            <circle cx="40" cy="29" r="12.5" fill="#9BB0CC" />
            {/* Front ear flapping */}
            <ellipse cx="30" cy="30" rx="8.5" ry="10.5" fill="#B2C4DC" className="animate-rr-wing" style={{ transformOrigin: '34px 30px', animationDuration: '1.6s' }} />
            <ellipse cx="30" cy="30" rx="5" ry="6.5" fill="#FBCFE8" opacity="0.65" />
            {/* Curved animated trunk */}
            <path
              d="M49 32 Q59 33 56 44 Q54 49 50 47"
              stroke="#9BB0CC"
              strokeWidth="6.5"
              strokeLinecap="round"
              fill="none"
              className="animate-rr-tail"
              style={{ transformOrigin: '48px 32px', animationDuration: '1.9s' }}
            />
            <Eyes lx={37} rx={45} y={27} r={isBaby ? 2.4 : 2.1} happy={isHappy} />
            {!isBaby && <path d="M47 36 Q52 38 51 41" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" />}
          </g>
        );

      case 'penguin':
        return (
          <g>
            {/* Orange feet */}
            <ellipse cx="28" cy="56" rx="6" ry="3" fill="#F97316" />
            <ellipse cx="40" cy="56" rx="6" ry="3" fill="#F97316" />
            {/* Flippers */}
            <ellipse cx="19" cy="40" rx="4.5" ry="10" transform="rotate(18 19 40)" fill="#1E293B" className={showWaveHeart ? 'animate-rr-wave' : ''} />
            <ellipse cx="49" cy="40" rx="4.5" ry="10" transform="rotate(-18 49 40)" fill="#1E293B" className="animate-rr-wave" style={{ animationDuration: showWaveHeart ? '0.6s' : '2.2s' }} />
            {/* Body */}
            <ellipse cx="34" cy="39" rx="14.5" ry="18" fill={isBaby ? '#334155' : '#0F172A'} />
            {/* White belly */}
            <ellipse cx="34" cy="43" rx="10" ry="13" fill="#FFFFFF" />
            {/* Face & beak */}
            <circle cx="29" cy="27" r="5" fill="#FFFFFF" />
            <circle cx="39" cy="27" r="5" fill="#FFFFFF" />
            <Eyes lx={29.5} rx={38.5} y={26.5} r={isBaby ? 2.3 : 2} happy={isHappy} />
            <polygon points="30,30 38,30 34,35.5" fill="#FB923C" />
            {/* Cute scarf */}
            {!isBaby && <path d="M23 34 Q34 39 45 34" stroke="#398BFF" strokeWidth="3.8" fill="none" strokeLinecap="round" />}
            {isBaby && <circle cx="34" cy="20" r="3" fill="#BAE6FD" />}
          </g>
        );

      case 'deer':
        return (
          <g>
            {/* Tail */}
            <ellipse cx="20" cy="42" rx="4.5" ry="3.5" fill="#FFFFFF" className="animate-rr-tail" style={{ transformOrigin: '24px 42px' }} />
            {/* Antlers (parent only) */}
            {!isBaby && (
              <g stroke="#7C4D27" strokeWidth="2.6" fill="none" strokeLinecap="round">
                <path d="M32 16 L28 6 M30 11 L24 9" />
                <path d="M44 16 L48 6 M46 11 L52 9" />
              </g>
            )}
            {/* Body */}
            <ellipse cx="33" cy="44" rx="13.5" ry="10.5" fill="#C68642" />
            <ellipse cx="33" cy="44" rx="4" ry="2.2" fill="#FFF3D6" opacity="0.85" />
            <circle cx="26" cy="41" r="2" fill="#FFF3D6" opacity="0.85" />
            <circle cx="38" cy="40" r="1.8" fill="#FFF3D6" opacity="0.85" />
            {/* Slender legs */}
            <rect x="25" y="51" width="3.8" height="10" rx="1.9" fill="#8D5524" />
            <rect x="37" y="51" width="3.8" height="10" rx="1.9" fill="#8D5524" />
            {/* Neck & head */}
            <rect x="34" y="29" width="8" height="12" rx="4" fill="#C68642" />
            <ellipse cx="39" cy="26" rx="11" ry="9.5" fill="#D59A5B" />
            {/* Ears */}
            <ellipse cx="29" cy="19" rx="4" ry="6.5" transform="rotate(-24 29 19)" fill="#C68642" />
            <ellipse cx="47" cy="19" rx="4" ry="6.5" transform="rotate(24 47 19)" fill="#C68642" />
            <Eyes lx={35} rx={43} y={25.5} r={isBaby ? 2.5 : 2.1} happy={isHappy} />
            <ellipse cx="46" cy="29" rx="2.3" ry="1.8" fill="#3B200B" />
          </g>
        );

      case 'lion':
        return (
          <g>
            {/* Tufted tail */}
            <path d="M20 46 Q10 42 12 31" stroke="#D97706" strokeWidth="3.2" fill="none" strokeLinecap="round" className="animate-rr-tail" style={{ transformOrigin: '20px 46px', animationDuration: tailSpeed }} />
            <circle cx="12" cy="30" r="3.6" fill="#92400E" />
            {/* Body */}
            <ellipse cx="33" cy="44" rx="14.5" ry="11.5" fill="#F59E0B" />
            <ellipse cx="35" cy="48" rx="8" ry="6.5" fill="#FEF3C7" />
            <rect x="24" y="51" width="5.5" height="9.5" rx="2.7" fill="#D97706" />
            <rect x="37" y="51" width="5.5" height="9.5" rx="2.7" fill="#D97706" />
            {showWaveHeart && (
              <rect x="44" y="38" width="5" height="10" rx="2.5" fill="#F59E0B" className="animate-rr-wave" />
            )}
            {/* Head */}
            <circle cx="39" cy="28" r="13" fill="#FBBF24" />
            <circle cx="29" cy="17" r="4.5" fill="#D97706" />
            <circle cx="29" cy="17" r="2.2" fill="#FDE68A" />
            <circle cx="48" cy="17" r="4.5" fill="#D97706" />
            <circle cx="48" cy="17" r="2.2" fill="#FDE68A" />
            {/* Muzzle */}
            <ellipse cx="40" cy="33" rx="6.5" ry="4.8" fill="#FEF3C7" />
            <Eyes lx={34.5} rx={43.5} y={26.5} r={isBaby ? 2.5 : 2.1} happy={isHappy} />
            <polygon points="37.5,30.5 42.5,30.5 40,33.5" fill="#92400E" />
          </g>
        );

      case 'turtle':
        return (
          <g transform="translate(32 36) scale(1.14) translate(-34 -37)">
            {/* Flippers */}
            <ellipse cx="22" cy="46" rx="6" ry="3.5" fill="#22C55E" className="animate-rr-wave" style={{ animationDuration: '2s' }} />
            <ellipse cx="44" cy="46" rx="6.5" ry="3.8" fill="#22C55E" className="animate-rr-wave" style={{ animationDuration: '1.8s' }} />
            {/* Patterned dome shell */}
            <path d="M16 44 C16 26, 48 26, 48 44 Z" fill="#0F766E" />
            <path d="M22 41 C22 31, 42 31, 42 41 Z" fill="#14B8A6" />
            <line x1="32" y1="29" x2="32" y2="43" stroke="#CCFBF1" strokeWidth="1.8" opacity="0.65" />
            <line x1="21" y1="36" x2="43" y2="36" stroke="#CCFBF1" strokeWidth="1.8" opacity="0.65" />
            <rect x="14" y="42" width="36" height="5" rx="2.5" fill="#FDE68A" />
            {/* Head */}
            <circle cx="51" cy="39" r={isBaby ? 8 : 7.2} fill="#4ADE80" />
            <Eyes lx={49} rx={54} y={37.5} r={1.8} happy={isHappy} />
            <path d="M51 42 Q53 43.5 55 42" stroke="#065F46" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'panda':
        return (
          <g>
            {/* Legs */}
            <rect x="23" y="49" width="7" height="10" rx="3.5" fill="#1E293B" />
            <rect x="38" y="49" width="7" height="10" rx="3.5" fill="#1E293B" />
            {/* Round body */}
            <ellipse cx="34" cy="43" rx="15" ry="13" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            <path d="M21 38 Q34 45 47 38 L46 47 Q34 52 22 47 Z" fill="#1E293B" />
            {/* Ears */}
            <circle cx="23" cy="17" r="5" fill="#1E293B" />
            <circle cx="45" cy="17" r="5" fill="#1E293B" />
            {/* Head */}
            <ellipse cx="34" cy="27" rx="14" ry="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
            {/* Eye patches */}
            <ellipse cx="28" cy="27" rx="4.6" ry="5.5" transform="rotate(-14 28 27)" fill="#1E293B" />
            <ellipse cx="40" cy="27" rx="4.6" ry="5.5" transform="rotate(14 40 27)" fill="#1E293B" />
            <circle cx="28.5" cy="26.5" r="1.8" fill="#FFFFFF" />
            <circle cx="39.5" cy="26.5" r="1.8" fill="#FFFFFF" />
            <circle cx="28.5" cy="26.5" r="0.9" fill="#0F172A" />
            <circle cx="39.5" cy="26.5" r="0.9" fill="#0F172A" />
            <ellipse cx="34" cy="31.5" rx="2.6" ry="1.8" fill="#0F172A" />
            <path d="M31.5 34 Q34 36.2 36.5 34" stroke="#0F172A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {showWaveHeart && (
              <ellipse cx="49" cy="40" rx="4" ry="7" transform="rotate(-35 49 40)" fill="#1E293B" className="animate-rr-wave" />
            )}
          </g>
        );

      case 'giraffe':
        return (
          <g>
            {/* Body */}
            <ellipse cx="28" cy="46" rx="12" ry="9" fill="#FBBF24" />
            <circle cx="24" cy="45" r="2.6" fill="#B45309" />
            <circle cx="31" cy="48" r="2.2" fill="#B45309" />
            {/* Tall legs */}
            <rect x="20" y="51" width="3.5" height="10" rx="1.7" fill="#D97706" />
            <rect x="31" y="51" width="3.5" height="10" rx="1.7" fill="#D97706" />
            {/* Graceful long neck */}
            <g className="animate-rr-sway" style={{ transformOrigin: '34px 43px' }}>
              <path d="M32 43 L37 15 L44 16 L39 44 Z" fill="#FBBF24" />
              <circle cx="38" cy="26" r="2.1" fill="#B45309" />
              <circle cx="36" cy="34" r="1.9" fill="#B45309" />
              {/* Ossicones */}
              <line x1="38" y1="12" x2="36" y2="5" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="36" cy="5" r="2" fill="#78350F" />
              <line x1="43" y1="12" x2="45" y2="5" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="45" cy="5" r="2" fill="#78350F" />
              {/* Head */}
              <ellipse cx="43" cy="15" rx="8.5" ry="6.2" fill="#FCD34D" />
              <Eyes lx={40} rx={45.5} y={14} r={1.8} happy={isHappy} />
              <ellipse cx="49" cy="16.5" rx="2" ry="1.5" fill="#92400E" />
            </g>
          </g>
        );

      case 'dolphin':
        return (
          <g>
            {/* Tail fluke */}
            <path d="M16 37 L6 30 L10 38 L6 46 Z" fill="#0284C7" className="animate-rr-tail" style={{ transformOrigin: '16px 37px', animationDuration: tailSpeed }} />
            {/* Dorsal fin */}
            <path d="M31 24 Q33 13 40 23 Z" fill="#0284C7" />
            {/* Sleek body */}
            <path d="M14 38 C16 24, 46 21, 55 34 C58 37, 57 41, 52 41 C45 41, 44 45, 34 45 C22 45, 16 42, 14 38 Z" fill="#38BDF8" />
            {/* Belly highlight */}
            <path d="M20 40 C28 45, 44 44, 52 39 C44 41, 28 41, 20 40 Z" fill="#E0F2FE" />
            {/* Side flipper */}
            <path d="M34 39 Q29 49 39 46 Z" fill="#0369A1" className="animate-rr-wave" />
            {/* Eye & smile */}
            {isHappy ? (
              <path d="M44 31 Q46 28.5 48 31" stroke="#0C4A6E" strokeWidth="2" fill="none" strokeLinecap="round" />
            ) : (
              <g className="animate-rr-blink">
                <circle cx="46" cy="31" r="2.2" fill="#0C4A6E" />
                <circle cx="45.3" cy="30.3" r="0.8" fill="#FFFFFF" />
              </g>
            )}
            <path d="M47 36.5 Q52 38 55 35.5" stroke="#0369A1" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'dragon':
        return (
          <g>
            {/* Glowing wings */}
            <g className="animate-rr-wing" style={{ transformOrigin: '28px 33px' }}>
              <path d="M29 33 C14 14, 12 24, 16 32 C19 29, 23 30, 25 36 Z" fill="#818CF8" stroke="#E0E7FF" strokeWidth="1.2" />
            </g>
            <g className="animate-rr-wing" style={{ transformOrigin: '36px 33px', animationDelay: '0.15s' }}>
              <path d="M36 33 C46 12, 54 18, 48 29 C44 26, 40 28, 38 35 Z" fill="#6366F1" stroke="#E0E7FF" strokeWidth="1.2" />
            </g>
            {/* Tail */}
            <path d="M20 46 Q8 48 11 38" stroke="#4F46E5" strokeWidth="4.2" fill="none" strokeLinecap="round" className="animate-rr-tail" style={{ transformOrigin: '20px 46px' }} />
            <polygon points="10,33 15,39 8,40" fill="#38BDF8" />
            {/* Body */}
            <ellipse cx="33" cy="43" rx="13" ry="12" fill="#4F46E5" />
            <ellipse cx="35" cy="46" rx="7.5" ry="8" fill="#BAE6FD" />
            {/* Head */}
            <circle cx="38" cy="27" r="12" fill="#6366F1" />
            {/* Golden horns */}
            <path d="M31 17 L28 8 L35 15 Z" fill="#FCD34D" />
            <path d="M43 17 L48 8 L46 17 Z" fill="#FCD34D" />
            <Eyes lx={34.5} rx={43} y={26} r={isBaby ? 2.5 : 2.1} happy={isHappy} />
            <circle cx="43" cy="31" r="1.2" fill="#FDE68A" />
            <circle cx="38" cy="31" r="1.2" fill="#FDE68A" />
          </g>
        );

      case 'owl':
        return (
          <g>
            {/* Little feet */}
            <ellipse cx="29" cy="56" rx="4.5" ry="2.5" fill="#F59E0B" />
            <ellipse cx="39" cy="56" rx="4.5" ry="2.5" fill="#F59E0B" />
            {/* Wings */}
            <ellipse cx="20" cy="40" rx="5.5" ry="11" transform="rotate(14 20 40)" fill="#334155" className="animate-rr-wing" style={{ transformOrigin: '23px 34px' }} />
            <ellipse cx="48" cy="40" rx="5.5" ry="11" transform="rotate(-14 48 40)" fill="#334155" className="animate-rr-wing" style={{ transformOrigin: '45px 34px' }} />
            {/* Body */}
            <ellipse cx="34" cy="39" rx="14" ry="17" fill="#475569" />
            <ellipse cx="34" cy="44" rx="9.5" ry="11" fill="#F1F5F9" />
            {/* Ear tufts */}
            <polygon points="22,22 25,12 31,20" fill="#334155" />
            <polygon points="46,22 43,12 37,20" fill="#334155" />
            {/* Eye discs */}
            <circle cx="28" cy="28" r="6" fill="#FFFFFF" />
            <circle cx="40" cy="28" r="6" fill="#FFFFFF" />
            <Eyes lx={28} rx={40} y={28} r={isBaby ? 2.6 : 2.3} happy={isHappy} />
            <polygon points="31.5,31.5 36.5,31.5 34,36" fill="#F59E0B" />
          </g>
        );

      case 'wolf':
        return (
          <g>
            {/* Fluffy tail */}
            <path d="M21 44 C10 42, 8 28, 17 25 C22 29, 25 38, 24 44 Z" fill="#CBD5E1" className="animate-rr-tail" style={{ transformOrigin: '21px 44px', animationDuration: tailSpeed }} />
            {/* Body */}
            <ellipse cx="34" cy="44" rx="14" ry="11.5" fill="#94A3B8" />
            <ellipse cx="36" cy="47" rx="8.5" ry="7.5" fill="#F8FAFC" />
            <rect x="25" y="51" width="5" height="9" rx="2.5" fill="#64748B" />
            <rect x="38" y="51" width="5" height="9" rx="2.5" fill="#64748B" />
            {/* Head */}
            <circle cx="38" cy="28" r="13" fill="#CBD5E1" />
            <polygon points="25,22 25,9 35,17" fill="#64748B" />
            <polygon points="27,20 27,13 33,17.5" fill="#F8FAFC" />
            <polygon points="41,16 50,9 49,23" fill="#64748B" />
            <polygon points="43,17.5 48,13 47,20.5" fill="#F8FAFC" />
            <ellipse cx="39" cy="33" rx="7.5" ry="5.5" fill="#FFFFFF" />
            <Eyes lx={33.5} rx={43.5} y={26.5} r={isBaby ? 2.5 : 2.1} happy={isHappy} />
            <circle cx="39" cy="31.5" r="2.2" fill="#0F172A" />
          </g>
        );

      case 'rabbit':
        return (
          <g>
            {/* Fluffy cotton tail */}
            <circle cx="19" cy="46" r="6" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" className="animate-rr-tail" style={{ transformOrigin: '22px 46px', animationDuration: tailSpeed }} />
            {/* Long animated bunny ears */}
            <ellipse cx="29" cy="14" rx="4.5" ry="12" transform="rotate(-14 29 14)" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" className="animate-rr-wing" style={{ transformOrigin: '30px 23px', animationDuration: '2.1s' }} />
            <ellipse cx="29" cy="14" rx="2.2" ry="7.8" transform="rotate(-14 29 14)" fill="#FBCFE8" />
            <ellipse cx="42" cy="13" rx="4.5" ry="12" transform="rotate(10 42 13)" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" className="animate-rr-wing" style={{ transformOrigin: '41px 23px', animationDuration: '1.9s' }} />
            <ellipse cx="42" cy="13" rx="2.2" ry="7.8" transform="rotate(10 42 13)" fill="#FBCFE8" />
            {/* Body & paws */}
            <ellipse cx="34" cy="44" rx="13.5" ry="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <ellipse cx="29" cy="55" rx="6" ry="3.4" fill="#F1F5F9" />
            <ellipse cx="41" cy="55" rx="5.5" ry="3.2" fill="#F1F5F9" />
            {showWaveHeart && (
              <rect x="44" y="38" width="5" height="9" rx="2.5" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" className="animate-rr-wave" />
            )}
            {/* Head */}
            <circle cx="37" cy="29" r="12.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
            <circle cx="29" cy="32" r="2.8" fill="#FBCFE8" opacity="0.7" />
            <circle cx="45" cy="32" r="2.8" fill="#FBCFE8" opacity="0.7" />
            <Eyes lx={32.5} rx={41.5} y={27.5} r={isBaby ? 2.5 : 2.2} happy={isHappy} />
            <circle cx="37" cy="31.5" r="2.1" fill="#F472B6" />
          </g>
        );

      case 'bear':
        return (
          <g>
            {/* Round ears */}
            <circle cx="24" cy="18" r="5" fill="#78350F" />
            <circle cx="24" cy="18" r="2.5" fill="#FDE68A" />
            <circle cx="46" cy="18" r="5" fill="#78350F" />
            <circle cx="46" cy="18" r="2.5" fill="#FDE68A" />
            {/* Cozy round body */}
            <ellipse cx="33" cy="44" rx="15" ry="13" fill="#92400E" />
            <ellipse cx="35" cy="46" rx="9" ry="8" fill="#D97706" opacity="0.45" />
            <rect x="23" y="51" width="6.5" height="9" rx="3.2" fill="#78350F" />
            <rect x="38" y="51" width="6.5" height="9" rx="3.2" fill="#78350F" />
            {showWaveHeart && (
              <rect x="44" y="38" width="5.5" height="10" rx="2.7" fill="#78350F" className="animate-rr-wave" />
            )}
            {/* Head */}
            <circle cx="35" cy="28" r="13.5" fill="#A16207" />
            <ellipse cx="36" cy="33" rx="6.8" ry="5" fill="#FEF3C7" />
            <Eyes lx={30} rx={40} y={26.5} r={isBaby ? 2.4 : 2.1} happy={isHappy} />
            <ellipse cx="36" cy="31.5" rx="2.6" ry="2" fill="#451A03" />
          </g>
        );

      case 'koala':
        return (
          <g>
            {/* Big fluffy ears */}
            <circle cx="19" cy="24" r="8" fill="#94A3B8" />
            <circle cx="19" cy="24" r="4.8" fill="#F1F5F9" />
            <circle cx="49" cy="24" r="8" fill="#94A3B8" />
            <circle cx="49" cy="24" r="4.8" fill="#F1F5F9" />
            {/* Body */}
            <ellipse cx="34" cy="45" rx="13.5" ry="11.5" fill="#94A3B8" />
            <ellipse cx="34" cy="47" rx="8" ry="7.5" fill="#F1F5F9" />
            <rect x="25" y="52" width="5.5" height="8" rx="2.7" fill="#64748B" />
            <rect x="37" y="52" width="5.5" height="8" rx="2.7" fill="#64748B" />
            {/* Head */}
            <ellipse cx="34" cy="29" rx="13" ry="11.5" fill="#CBD5E1" />
            <Eyes lx={28} rx={40} y={27} r={isBaby ? 2.3 : 2} happy={isHappy} />
            <ellipse cx="34" cy="32" rx="4.2" ry="5" fill="#334155" />
            {/* Eucalyptus sprig */}
            {!isBaby && <circle cx="46" cy="43" r="3.2" fill="#10B981" className="animate-rr-sway" />}
          </g>
        );

      case 'swan':
        return (
          <g>
            {/* Graceful water ripple underneath */}
            <ellipse cx="34" cy="54" rx="19" ry="4" fill="#BAE6FD" opacity="0.65" />
            {/* Wing flapping gently */}
            <ellipse cx="29" cy="41" rx="12" ry="7" transform="rotate(-12 29 41)" fill="#E2E8F0" className="animate-rr-wing" style={{ transformOrigin: '34px 43px', animationDuration: '2s' }} />
            {/* White feathered body */}
            <ellipse cx="32" cy="45" rx="15" ry="9.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            {/* Tail feathers */}
            <polygon points="18,41 11,34 22,38" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            {/* Curved neck */}
            <path d="M41 42 C46 32, 39 18, 47 16" stroke="#FFFFFF" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M41 42 C46 32, 39 18, 47 16" stroke="#CBD5E1" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.6" />
            {/* Head & orange beak */}
            <circle cx="48" cy="17" r={isBaby ? 5.6 : 6} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <polygon points="53,16 61,18.5 53,20.5" fill="#F97316" />
            <circle cx="49" cy="16.2" r="1.4" fill="#0F172A" />
            {/* Extra tiny cygnet following mother */}
            {isBaby && (
              <g transform="translate(-20 8) scale(0.55)">
                <ellipse cx="32" cy="45" rx="13" ry="8.5" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
                <circle cx="42" cy="34" r="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
                <polygon points="47,33 53,35 47,37" fill="#FB923C" />
              </g>
            )}
          </g>
        );

      case 'kangaroo':
        return (
          <g>
            {/* Long sturdy tail */}
            <path d="M22 46 Q9 49 7 58" stroke="#B45309" strokeWidth="5.2" fill="none" strokeLinecap="round" className="animate-rr-tail" style={{ transformOrigin: '22px 46px' }} />
            {/* Big hopping feet */}
            <ellipse cx="34" cy="56" rx="11" ry="3.8" fill="#92400E" />
            {/* Body */}
            <ellipse cx="32" cy="43" rx="12" ry="13.5" transform="rotate(-10 32 43)" fill="#D97706" />
            <ellipse cx="36" cy="45" rx="6.5" ry="9" fill="#FEF3C7" />
            {/* Baby joey peeking from pouch on parent */}
            {!isBaby && <circle cx="38" cy="43" r="4" fill="#B45309" />}
            {/* Ears */}
            <ellipse cx="34" cy="13" rx="3.4" ry="8.5" transform="rotate(-18 34 13)" fill="#D97706" />
            <ellipse cx="44" cy="13" rx="3.4" ry="8.5" transform="rotate(14 44 13)" fill="#D97706" />
            {/* Head */}
            <ellipse cx="41" cy="24" rx="10.5" ry="8.5" fill="#F59E0B" />
            <Eyes lx={37.5} rx={44.5} y={23} r={isBaby ? 2.2 : 1.9} happy={isHappy} />
            <circle cx="50" cy="25.5" r="2" fill="#451A03" />
          </g>
        );

      case 'monkey':
        return (
          <g>
            {/* Curled playful tail */}
            <path d="M20 45 C8 43, 8 24, 17 24 C21 24, 21 29, 17 29" stroke="#78350F" strokeWidth="3.8" fill="none" strokeLinecap="round" className="animate-rr-tail" style={{ transformOrigin: '20px 45px' }} />
            {/* Ears */}
            <circle cx="21" cy="26" r="5.5" fill="#92400E" />
            <circle cx="21" cy="26" r="3" fill="#FDE68A" />
            <circle cx="47" cy="26" r="5.5" fill="#92400E" />
            <circle cx="47" cy="26" r="3" fill="#FDE68A" />
            {/* Body */}
            <ellipse cx="34" cy="45" rx="12.5" ry="11.5" fill="#92400E" />
            <ellipse cx="34" cy="46" rx="7.5" ry="7.5" fill="#FDE68A" />
            <rect x="26" y="52" width="5" height="8" rx="2.5" fill="#78350F" />
            <rect x="37" y="52" width="5" height="8" rx="2.5" fill="#78350F" />
            {showWaveHeart && (
              <rect x="44" y="34" width="5" height="12" rx="2.5" fill="#78350F" className="animate-rr-wave" />
            )}
            {/* Head */}
            <circle cx="34" cy="27" r="12.5" fill="#92400E" />
            <path d="M24 27 Q34 19 44 27 Q44 37 34 37 Q24 37 24 27 Z" fill="#FEF3C7" />
            <Eyes lx={29.5} rx={38.5} y={26.5} r={isBaby ? 2.4 : 2.1} happy={isHappy} />
            <path d="M31 32 Q34 35 37 32" stroke="#78350F" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'whale':
        return (
          <g>
            {/* Water spout droplets */}
            <g className="animate-rr-bubble-up" style={{ animationDuration: '2s' }}>
              <circle cx="36" cy="14" r="2.2" fill="#BAE6FD" />
              <circle cx="41" cy="11" r="1.8" fill="#FFFFFF" />
            </g>
            {/* Tail fluke */}
            <path d="M16 38 L5 29 L9 38 L5 47 Z" fill="#1D4ED8" className="animate-rr-tail" style={{ transformOrigin: '16px 38px', animationDuration: tailSpeed }} />
            {/* Majestic whale body */}
            <path d="M14 39 C16 20, 49 18, 57 35 C58 43, 52 49, 34 49 C22 49, 15 45, 14 39 Z" fill="#2563EB" />
            {/* Cream ribbed belly */}
            <path d="M20 42 C28 49, 49 48, 55 40 C48 42, 30 43, 20 42 Z" fill="#DBEAFE" />
            {/* Flipper */}
            <ellipse cx="38" cy="45" rx="7" ry="3.5" transform="rotate(24 38 45)" fill="#1E40AF" className="animate-rr-wave" />
            <Eyes lx={45} rx={51} y={33} r={2} happy={isHappy} />
          </g>
        );

      case 'phoenix':
        return (
          <g>
            {/* Radiant golden flame tail plumes */}
            <g className="animate-rr-tail" style={{ transformOrigin: '24px 44px', animationDuration: '0.8s' }}>
              <path d="M26 42 C10 42, 6 28, 16 22 C17 30, 22 36, 28 38 Z" fill="#F97316" />
              <path d="M24 46 C10 52, 8 42, 16 36 Z" fill="#FCD34D" />
            </g>
            {/* Glowing wings */}
            <g className="animate-rr-wing" style={{ transformOrigin: '29px 32px', animationDuration: '0.6s' }}>
              <path d="M30 33 C11 12, 10 22, 17 33 Z" fill="#FB923C" stroke="#FDE68A" strokeWidth="1.2" />
            </g>
            <g className="animate-rr-wing" style={{ transformOrigin: '38px 32px', animationDuration: '0.6s', animationDelay: '0.1s' }}>
              <path d="M37 33 C51 10, 58 20, 48 34 Z" fill="#F97316" stroke="#FDE68A" strokeWidth="1.2" />
            </g>
            {/* Body */}
            <ellipse cx="34" cy="41" rx="11.5" ry="13.5" fill="#EA580C" />
            <ellipse cx="35" cy="43" rx="7" ry="9" fill="#FDE047" />
            {/* Crown crest */}
            <path d="M30 16 L28 6 L34 14 L38 4 L40 14 L46 8 L42 18 Z" fill="#FACC15" />
            {/* Head */}
            <circle cx="36" cy="25" r="10.5" fill="#F97316" />
            <polygon points="43,25 51,28 43,30" fill="#FCD34D" />
            <Eyes lx={32.5} rx={40} y={24} r={isBaby ? 2.3 : 2} happy={isHappy} />
          </g>
        );

      case 'bee':
        return (
          <g>
            {/* Fluttering glass wings */}
            <g className="animate-rr-wing" style={{ transformOrigin: '28px 25px', animationDuration: '0.42s' }}>
              <ellipse cx="22" cy="20" rx="11" ry="6.5" transform="rotate(-24 22 20)" fill="#E0F2FE" opacity="0.88" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
            <g className="animate-rr-wing" style={{ transformOrigin: '36px 25px', animationDuration: '0.42s', animationDelay: '0.08s' }}>
              <ellipse cx="42" cy="19" rx="10" ry="6" transform="rotate(24 42 19)" fill="#BAE6FD" opacity="0.86" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
            {/* Plump honey body */}
            <ellipse cx="32" cy="36" rx="17" ry="13.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
            {/* Stripes */}
            <rect x="20" y="25" width="5" height="22" rx="2.5" fill="#1E293B" />
            <rect x="29" y="23" width="5.5" height="26" rx="2.7" fill="#1E293B" />
            {/* Tiny stinger */}
            <polygon points="15,36 9,34 15,40" fill="#1E293B" />
            {/* Antennae */}
            <path d="M40 24 Q44 13 49 14" stroke="#1E293B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <circle cx="49" cy="14" r="2.6" fill="#F59E0B" />
            <path d="M44 25 Q50 15 54 19" stroke="#1E293B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <circle cx="54" cy="19" r="2.4" fill="#F59E0B" />
            {/* Blush & happy face */}
            <circle cx="43" cy="39" r="2.6" fill="#FB7185" opacity="0.5" />
            <Eyes lx={39} rx={46} y={33} r={isBaby ? 2.4 : 2.1} happy={isHappy} />
            <path d="M40 39 Q43 42 46 39" stroke="#1E293B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'hedgehog':
        return (
          <g>
            {/* Soft spiky quill crown */}
            <path d="M12 42 L10 30 L17 28 L18 19 L26 22 L31 15 L37 22 L44 20 L46 30 L50 42 Z" fill="#78350F" />
            <path d="M15 41 L14 32 L22 28 L29 22 L37 26 L44 31 L46 41 Z" fill="#92400E" />
            {/* Cream body & snout */}
            <ellipse cx="35" cy="40" rx="16" ry="12" fill="#FDE68A" />
            <ellipse cx="48" cy="40" rx="8" ry="6" fill="#FEF3C7" />
            {/* Tiny paws */}
            <ellipse cx="26" cy="51" rx="4.5" ry="2.8" fill="#B45309" />
            <ellipse cx="40" cy="51" rx="4.5" ry="2.8" fill="#B45309" />
            {/* Round ears */}
            <circle cx="38" cy="29" r="4" fill="#D97706" />
            <circle cx="38" cy="29" r="2" fill="#FDE68A" />
            {/* Nose & blush */}
            <circle cx="55" cy="39" r="2.6" fill="#1E293B" />
            <circle cx="44" cy="42" r="2.5" fill="#FB7185" opacity="0.45" />
            <Eyes lx={40} rx={47} y={36} r={isBaby ? 2.3 : 2} happy={isHappy} />
          </g>
        );

      case 'mouse':
        return (
          <g>
            {/* Curly pink tail */}
            <path d="M18 45 Q6 44 10 33 Q14 25 20 29" fill="none" stroke="#FDA4AF" strokeWidth="3" strokeLinecap="round" className="animate-rr-tail" />
            {/* Round ears */}
            <circle cx="31" cy="22" r="9" fill="#94A3B8" />
            <circle cx="31" cy="22" r="5.5" fill="#FECDD3" />
            <circle cx="45" cy="22" r="8.5" fill="#94A3B8" />
            <circle cx="45" cy="22" r="5" fill="#FECDD3" />
            {/* Plump soft grey body */}
            <ellipse cx="32" cy="42" rx="15" ry="11.5" fill="#CBD5E1" />
            <ellipse cx="34" cy="45" rx="9" ry="7" fill="#F8FAFC" />
            {/* Head */}
            <ellipse cx="40" cy="33" rx="12" ry="10.5" fill="#CBD5E1" />
            {/* Pink nose & whiskers */}
            <circle cx="51" cy="34" r="2.8" fill="#FB7185" />
            <line x1="50" y1="36" x2="58" y2="35" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="50" y1="38" x2="58" y2="40" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
            {/* Paws */}
            <ellipse cx="26" cy="52" rx="4.2" ry="2.5" fill="#FDA4AF" />
            <ellipse cx="40" cy="52" rx="4.2" ry="2.5" fill="#FDA4AF" />
            <Eyes lx={37} rx={45} y={31} r={isBaby ? 2.3 : 2} happy={isHappy} />
          </g>
        );
    }
  };

  return (
    <span
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        transform: isBaby ? 'scale(0.84)' : 'scale(1)',
      }}
    >
      {showWaveHeart && (
        <span
          aria-hidden="true"
          className="absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none animate-rr-heart z-10"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#F05265">
            <path d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 3.7 1.2 5.5 3.1C13.8 6.2 15.3 5 17.5 5 21.5 5 23.5 9 21.5 12.5 19 16.5 12 21 12 21z" />
          </svg>
        </span>
      )}
      <svg
        viewBox="0 0 64 64"
        className={`w-full h-full overflow-visible drop-shadow-[0_4px_8px_rgba(16,36,71,0.18)] ${motionCls}`}
        style={{ transform: scaleFlip }}
        aria-hidden="true"
      >
        {renderSpecies()}
      </svg>
    </span>
  );
});
