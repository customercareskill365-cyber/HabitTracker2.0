import { useId } from 'react';
import type { HabitIconId } from '../types/habit';

export interface HabitIllustration3DProps {
  icon: HabitIconId;
  completed?: boolean;
  className?: string;
  testId?: string;
}

/**
 * Volumetric 3D clay/glassmorphic SVG habit depiction library (25 distinct archetypes).
 * Uses unique instance-scoped SVG gradient IDs and soft SVG contact shadows with zero CSS box-shadow/blur.
 */
export function HabitIllustration3D({
  icon,
  completed = false,
  className = 'w-14 h-14',
  testId,
}: HabitIllustration3DProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `h3d-${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 80 80"
      data-testid={testId}
      data-habit-icon={icon}
      aria-hidden="true"
      className={`${className} select-none overflow-visible`}
    >
      <defs>
        <radialGradient id={id('floor')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={completed ? '#38BDF8' : '#020917'} stopOpacity={completed ? 0.55 : 0.42} />
          <stop offset="65%" stopColor={completed ? '#0284C7' : '#020917'} stopOpacity={completed ? 0.22 : 0.16} />
          <stop offset="100%" stopColor="#020917" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('gold')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF3B0" />
          <stop offset="45%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={id('gold-edge')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={id('cobalt')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#A5EAFF" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id={id('cobalt-deep')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0C2D59" />
        </linearGradient>
        <linearGradient id={id('cream')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={id('coral')} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#FFC2CE" />
          <stop offset="45%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id={id('emerald')} x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="45%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={id('violet')} x1="15%" y1="5%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="45%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id={id('slate')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="45%" stopColor="#475569" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>

      {/* Volumetric Floor Shadow Pedestal */}
      <ellipse cx="40" cy="70.5" rx="23" ry="5.5" fill={`url(#${id('floor')})`} />
      {completed && (
        <ellipse
          cx="40"
          cy="70"
          rx="25"
          ry="5.2"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.2"
          opacity="0.55"
        />
      )}

      {renderArtwork(icon, id)}
    </svg>
  );
}

function renderArtwork(icon: HabitIconId, id: (name: string) => string) {
  switch (icon) {
    case 'meditation':
      return (
        <g>
          {/* Stacked 3D Zen Stones Base */}
          <ellipse cx="40" cy="61.5" rx="22" ry="6.8" fill="#1E293B" />
          <ellipse cx="40" cy="59.5" rx="22" ry="6.2" fill={`url(#${id('slate')})`} />
          <ellipse cx="34" cy="57.4" rx="10" ry="2.2" fill="#CBD5E1" opacity="0.45" />

          <ellipse cx="40" cy="52.5" rx="15" ry="5.2" fill="#1E293B" />
          <ellipse cx="40" cy="50.8" rx="15" ry="4.7" fill="#334155" />
          <ellipse cx="36" cy="49" rx="7" ry="1.6" fill="#94A3B8" opacity="0.45" />

          {/* Floating Sculpted 3D Lotus Blossom */}
          {/* Back Violet Petals */}
          <path d="M40 42 C24 38 14 25 18 17 C26 19 34 28 40 42 Z" fill={`url(#${id('violet')})`} />
          <path d="M40 42 C56 38 66 25 62 17 C54 19 46 28 40 42 Z" fill={`url(#${id('violet')})`} />
          {/* Side Rose-Coral Petals */}
          <path d="M40 45 C22 45 11 36 14 28 C23 29 33 35 40 45 Z" fill={`url(#${id('coral')})`} />
          <path d="M40 45 C58 45 69 36 66 28 C57 29 47 35 40 45 Z" fill={`url(#${id('coral')})`} />
          {/* Inner Highlighted Front Left/Right Petals */}
          <path d="M40 45 C28 38 25 22 31 14 C37 21 39 32 40 45 Z" fill="#FDA4AF" />
          <path d="M40 45 C52 38 55 22 49 14 C43 21 41 32 40 45 Z" fill="#FB7185" />
          {/* Central Upright Crown Petal */}
          <path d="M40 45 C31 32 32 16 40 9 C48 16 49 32 40 45 Z" fill="#FFF1F2" />
          <path d="M40 45 C36 33 37 19 40 12 C42 19 43 33 40 45 Z" fill="#F43F5E" opacity="0.28" />
          {/* Glowing Golden Inner Bead & Zen Sparks */}
          <circle cx="40" cy="30" r="4.2" fill={`url(#${id('gold')})`} />
          <circle cx="38.8" cy="28.7" r="1.4" fill="#FFFFFF" opacity="0.85" />
          <circle cx="15" cy="14" r="2.2" fill="#38BDF8" />
          <circle cx="65" cy="15" r="1.8" fill="#00E3FD" />
        </g>
      );

    case 'book':
      return (
        <g>
          {/* Tilted 3D Isometric Back Hardcover */}
          <path
            d="M17 20 L54 12 L65 55 L26 65 Z"
            fill={`url(#${id('cobalt-deep')})`}
            stroke="#082F49"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Extruded 3D Cream Page Block + Spine Curve */}
          <path d="M22 23 L57 15 L63 54 L26 63 Z" fill={`url(#${id('cream')})`} />
          <path d="M26 57 L62 49 L64 55 L26 64 Z" fill="#CBD5E1" />
          <line x1="27" y1="60.5" x2="62.5" y2="52" stroke="#94A3B8" strokeWidth="1" />
          <line x1="57.5" y1="18" x2="62.5" y2="50" stroke="#CBD5E1" strokeWidth="1" />
          {/* Glossy Sapphire 3D Front Cover */}
          <path
            d="M15 16 L51 9 C54 8.5 55 10 55.5 12.5 L60.5 47 C61 49.5 59.5 50.8 57 51.4 L23 59.5 C19.5 60.2 17.5 58 17 55 L13 21 C12.6 18 13.5 16.4 15 16 Z"
            fill={`url(#${id('cobalt')})`}
          />
          {/* Extruded Spine Highlight */}
          <path
            d="M13 20 C13 17 15 16 17.5 15.6 L24 58.8 C20.5 59.5 18 58 17.4 54.5 Z"
            fill="#0284C7"
          />
          <line x1="16.2" y1="18.5" x2="21.2" y2="56" stroke="#E0F2FE" strokeWidth="1.5" opacity="0.65" strokeLinecap="round" />
          {/* Gold Cover Crest */}
          <rect
            x="27"
            y="24"
            width="20"
            height="14"
            rx="2.5"
            transform="rotate(-12 37 31)"
            fill={`url(#${id('gold')})`}
          />
          <rect
            x="30"
            y="27.5"
            width="14"
            height="2.5"
            rx="1"
            transform="rotate(-12 37 31)"
            fill="#78350F"
            opacity="0.45"
          />
          {/* 3D Coral Bookmark Ribbon */}
          <path d="M44 54.5 L49.5 53.2 L52 67 L48.2 63.8 L45 68.2 Z" fill={`url(#${id('coral')})`} />
        </g>
      );

    case 'droplets':
      return (
        <g>
          {/* Water Surface Ripple */}
          <ellipse cx="40" cy="63" rx="20" ry="5" fill="none" stroke="#38BDF8" strokeWidth="2.2" opacity="0.65" />
          <ellipse cx="40" cy="63" rx="11" ry="2.6" fill="none" stroke="#8ED5FF" strokeWidth="1.6" opacity="0.8" />
          {/* Main Volumetric 3D Water Drop */}
          <path
            d="M39 11 C42 18 58 34 58 47 C58 57.5 49.5 64.5 39 64.5 C28.5 64.5 20 57.5 20 47 C20 34 36 18 39 11 Z"
            fill={`url(#${id('cobalt')})`}
          />
          {/* Deep 3D Rim Caustic */}
          <path
            d="M25 51 C28 59 42 63 52 54 C46 62 31 63 25 51 Z"
            fill="#0C4A6E"
            opacity="0.4"
          />
          {/* Glossy Studio Highlight */}
          <ellipse cx="32.5" cy="40" rx="4.6" ry="9" transform="rotate(-18 32.5 40)" fill="#FFFFFF" opacity="0.72" />
          <circle cx="31" cy="30" r="2.2" fill="#FFFFFF" opacity="0.9" />
          {/* Secondary Orbiting Mini 3D Drop */}
          <path
            d="M60 19 C62 23 68 30 68 35 C68 39.2 64.5 42 60 42 C55.5 42 52 39.2 52 35 C52 30 58 23 60 19 Z"
            fill={`url(#${id('cobalt')})`}
          />
          <circle cx="57.8" cy="32.8" r="1.8" fill="#FFFFFF" opacity="0.85" />
        </g>
      );

    case 'dumbbell':
      return (
        <g transform="rotate(-24 40 40)">
          {/* Metallic Center Grip Bar */}
          <rect x="20" y="36" width="40" height="8" rx="3" fill={`url(#${id('slate')})`} />
          <rect x="22" y="37" width="36" height="2" rx="1" fill="#E2E8F0" opacity="0.65" />
          {/* Left Weight Plates (Inner + Outer Isometric Cylinder Discs) */}
          <rect x="19" y="21" width="9" height="38" rx="3.5" fill={`url(#${id('cobalt-deep')})`} />
          <rect x="10" y="16" width="11" height="48" rx="4.5" fill={`url(#${id('cobalt')})`} />
          <rect x="12" y="18" width="2.5" height="44" rx="1.2" fill="#E0F2FE" opacity="0.6" />
          <rect x="6.5" y="34" width="4" height="12" rx="2" fill={`url(#${id('slate')})`} />
          {/* Right Weight Plates */}
          <rect x="52" y="21" width="9" height="38" rx="3.5" fill={`url(#${id('cobalt-deep')})`} />
          <rect x="59" y="16" width="11" height="48" rx="4.5" fill={`url(#${id('cobalt')})`} />
          <rect x="66.5" y="18" width="2.2" height="44" rx="1.1" fill="#0369A1" opacity="0.55" />
          <rect x="61" y="18" width="2.5" height="44" rx="1.2" fill="#E0F2FE" opacity="0.6" />
          <rect x="69.5" y="34" width="4" height="12" rx="2" fill={`url(#${id('slate')})`} />
        </g>
      );

    case 'brain':
      return (
        <g>
          {/* Floating Violet-Cobalt 3D Cerebrum Base */}
          <ellipse cx="40" cy="42" rx="25" ry="20" fill={`url(#${id('violet')})`} />
          {/* Sculpted Coral-Rose Left Hemisphere */}
          <path
            d="M40 20 C24 19 15 28 15 39 C15 51 24 58 39 58 L39 20 Z"
            fill={`url(#${id('coral')})`}
          />
          {/* Glossy Sky-Cobalt Right Hemisphere */}
          <path
            d="M41 20 C56 19 65 28 65 39 C65 51 56 58 41 58 L41 20 Z"
            fill={`url(#${id('cobalt')})`}
          />
          {/* 3D Gyri Folds */}
          <path d="M22 32 C26 27 33 29 34 34" fill="none" stroke="#FFF1F2" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M21 43 C27 40 33 43 34 48" fill="none" stroke="#FFF1F2" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
          <path d="M58 32 C54 27 47 29 46 34" fill="none" stroke="#E0F2FE" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M59 43 C53 40 47 43 46 48" fill="none" stroke="#E0F2FE" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
          {/* Stem & Golden Synapse Orb */}
          <rect x="35.5" y="55" width="9" height="8" rx="4" fill={`url(#${id('gold')})`} />
          <circle cx="59" cy="18" r="5" fill={`url(#${id('gold')})`} />
          <circle cx="57.6" cy="16.5" r="1.6" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'moon':
      return (
        <g>
          {/* Extruded Golden 3D Crescent Rim */}
          <path
            d="M48 13 C31 13 18 26 18 43 C18 59 31 67 48 67 C55 67 61 64 65 59 C52 62 39 53 39 40 C39 27 47 18 56 15 C53 13.7 50.5 13 48 13 Z"
            fill={`url(#${id('gold-edge')})`}
          />
          <path
            d="M46 13 C29 13 16 26 16 42 C16 58 29 66 45 66 C52 66 58 63 62 58 C49 61 36 52 36 39 C36 26 44 17 53 14 C50.5 13.3 48.2 13 46 13 Z"
            fill={`url(#${id('gold')})`}
          />
          {/* Plush Frosted 3D Cloud */}
          <path
            d="M35 64 C28.5 64 24 59.8 24 54.5 C24 50 27.6 46.2 32.5 45.6 C34.5 39.5 40.2 35.5 46.8 35.5 C54.5 35.5 60.8 41.2 61.5 48.2 C65.8 48.8 69 52.4 69 56.8 C69 61 65.5 64 61 64 Z"
            fill={`url(#${id('cream')})`}
          />
          <ellipse cx="46" cy="43" rx="9" ry="4" fill="#FFFFFF" opacity="0.8" />
          {/* 3D Star Accent */}
          <path d="M58 17 L60.2 22.8 L66 25 L60.2 27.2 L58 33 L55.8 27.2 L50 25 L55.8 22.8 Z" fill={`url(#${id('cobalt')})`} />
        </g>
      );

    case 'sparkles':
      return (
        <g>
          {/* 3D Artist Palette Depth & Body */}
          <path
            d="M39 19 C22 19 13 30 13 43 C13 55 23 64 38 64 C47 64 53 60 53 54 C53 49 48 48 48 45 C48 41 55 41 61 37 C66 33 65 25 58 21 C53 18.5 46 19 39 19 Z"
            fill="#94A3B8"
          />
          <path
            d="M39 16 C22 16 13 27 13 40 C13 52 23 61 38 61 C47 61 53 57 53 51 C53 46 48 45 48 42 C48 38 55 38 61 34 C66 30 65 22 58 18 C53 15.5 46 16 39 16 Z"
            fill={`url(#${id('cream')})`}
          />
          {/* Raised 3D Paint Dollops */}
          <circle cx="26" cy="30" r="4.8" fill={`url(#${id('coral')})`} />
          <circle cx="24.8" cy="28.6" r="1.4" fill="#FFFFFF" opacity="0.8" />
          <circle cx="38" cy="25" r="4.8" fill={`url(#${id('gold')})`} />
          <circle cx="36.8" cy="23.6" r="1.4" fill="#FFFFFF" opacity="0.8" />
          <circle cx="26" cy="44" r="4.8" fill={`url(#${id('cobalt')})`} />
          <circle cx="24.8" cy="42.6" r="1.4" fill="#FFFFFF" opacity="0.8" />
          <circle cx="39" cy="51" r="4.2" fill={`url(#${id('violet')})`} />
          {/* Tilted 3D Paintbrush */}
          <g transform="rotate(34 55 41)">
            <rect x="52" y="18" width="6" height="32" rx="3" fill={`url(#${id('gold-edge')})`} />
            <rect x="52" y="15" width="6" height="6" rx="1.5" fill={`url(#${id('slate')})`} />
            <path d="M52 15 C51 9 54 5 55 4 C56 5 59 9 58 15 Z" fill={`url(#${id('cobalt')})`} />
          </g>
        </g>
      );

    case 'footprints':
      return (
        <g>
          {/* Speed Swoosh Lines */}
          <path d="M11 54 L23 54 M15 60 L26 60" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          {/* 3D Left Sneaker / Sole */}
          <g transform="rotate(-18 29 32)">
            <rect x="19" y="19" width="20" height="31" rx="9.5" fill={`url(#${id('cobalt-deep')})`} />
            <rect x="18" y="15" width="20" height="31" rx="9.5" fill={`url(#${id('cobalt')})`} />
            <ellipse cx="28" cy="24" rx="5.5" ry="7" fill="#E0F2FE" opacity="0.85" />
            <ellipse cx="28" cy="39" rx="4.8" ry="4.5" fill="#E0F2FE" opacity="0.85" />
          </g>
          {/* 3D Right Sneaker / Sole */}
          <g transform="rotate(14 52 44)">
            <rect x="42" y="29" width="20" height="32" rx="9.5" fill="#9F1239" />
            <rect x="41" y="25" width="20" height="32" rx="9.5" fill={`url(#${id('coral')})`} />
            <ellipse cx="51" cy="34" rx="5.5" ry="7" fill="#FFF1F2" opacity="0.85" />
            <ellipse cx="51" cy="49" rx="4.8" ry="4.5" fill="#FFF1F2" opacity="0.85" />
          </g>
        </g>
      );

    case 'yoga':
      return (
        <g>
          {/* Matte Cushion Pad Base */}
          <ellipse cx="40" cy="59" rx="24" ry="8" fill="#1E293B" />
          <ellipse cx="40" cy="56.5" rx="24" ry="7.5" fill={`url(#${id('violet')})`} />
          {/* Rolled 3D Teal-Cobalt Yoga Mat Cylinder */}
          <g transform="rotate(-16 40 39)">
            <rect x="14" y="27" width="48" height="24" rx="12" fill={`url(#${id('emerald')})`} />
            <rect x="16" y="30" width="34" height="5" rx="2.5" fill="#A7F3D0" opacity="0.55" />
            {/* Carry Strap */}
            <rect x="33" y="26.5" width="7" height="25" rx="2" fill={`url(#${id('gold')})`} />
            {/* Spiral End-Face */}
            <ellipse cx="56" cy="39" rx="8" ry="12" fill="#064E3B" />
            <ellipse cx="56" cy="39" rx="6" ry="9.2" fill="none" stroke="#6EE7B7" strokeWidth="2.2" />
            <ellipse cx="56" cy="39" rx="3" ry="4.5" fill="#34D399" />
          </g>
        </g>
      );

    case 'journal':
      return (
        <g>
          {/* 3D Amber/Indigo Leather Journal Spine & Pages */}
          <rect x="18" y="17" width="38" height="48" rx="5" fill="#78350F" />
          <rect x="20" y="15" width="37" height="47" rx="4.5" fill={`url(#${id('cream')})`} />
          <rect x="16" y="13" width="36" height="47" rx="5" fill={`url(#${id('violet')})`} />
          {/* Elastic Strap */}
          <rect x="43" y="13" width="5" height="47" rx="1" fill={`url(#${id('gold')})`} />
          {/* Gloss Spine Highlight */}
          <line x1="20" y1="17" x2="20" y2="56" stroke="#DDD6FE" strokeWidth="2" opacity="0.65" strokeLinecap="round" />
          {/* White Embossed Lines Box */}
          <rect x="24" y="24" width="14" height="9" rx="2" fill="#EDE9FE" opacity="0.9" />
          {/* Angled 3D Golden Pen */}
          <g transform="rotate(26 60 39)">
            <rect x="56" y="16" width="8" height="36" rx="3.5" fill={`url(#${id('cobalt')})`} />
            <rect x="56" y="16" width="8" height="8" rx="2" fill={`url(#${id('gold')})`} />
            <path d="M56 52 L60 61 L64 52 Z" fill={`url(#${id('gold')})`} />
          </g>
        </g>
      );

    case 'nutrition':
      return (
        <g>
          {/* Sculpted 3D Stem */}
          <path d="M39 24 C39 17 42 13 46 11" fill="none" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          {/* Emerald 3D Mint Leaf */}
          <path d="M41 21 C47 12 60 12 62 20 C56 26 46 26 41 21 Z" fill={`url(#${id('emerald')})`} />
          <path d="M44 20 Q52 17 58 19" fill="none" stroke="#ECFDF5" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          {/* Plump 3D Glossy Honeycrisp Apple */}
          <path
            d="M40 24 C32 20 17 24 16 39 C15 53 25 65 34 65 C37.5 65 39 63 40 63 C41 63 42.5 65 46 65 C55 65 65 53 64 39 C63 24 48 20 40 24 Z"
            fill={`url(#${id('coral')})`}
          />
          <ellipse cx="28" cy="36" rx="5.5" ry="10" transform="rotate(-18 28 36)" fill="#FFFFFF" opacity="0.62" />
          <circle cx="26" cy="27.5" r="2.2" fill="#FFFFFF" opacity="0.85" />
          {/* Secondary Green Blueberry / Grape Accent */}
          <circle cx="57" cy="57" r="7.5" fill={`url(#${id('emerald')})`} />
          <circle cx="54.8" cy="54.6" r="2.1" fill="#FFFFFF" opacity="0.8" />
        </g>
      );

    case 'code':
      return (
        <g>
          {/* Extruded Aluminum Deck */}
          <path d="M10 55 L70 55 L64 63 L16 63 Z" fill={`url(#${id('slate')})`} />
          {/* Tilted 3D Monitor Chassis & Screen */}
          <rect x="14" y="16" width="52" height="39" rx="5" fill="#1E293B" />
          <rect x="14" y="14" width="52" height="39" rx="5" fill={`url(#${id('slate')})`} />
          <rect x="17" y="17" width="46" height="33" rx="3" fill="#040E1E" />
          {/* Glowing 3D Neon Code Brackets */}
          <path
            d="M32 26 L24 33.5 L32 41"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M48 26 L56 33.5 L48 41"
            fill="none"
            stroke="#00E3FD"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="43" y1="24.5" x2="37" y2="42.5" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
          {/* Trackpad Accent */}
          <rect x="33" y="57" width="14" height="3" rx="1.5" fill="#38BDF8" opacity="0.8" />
        </g>
      );

    case 'music':
      return (
        <g>
          {/* 3D Titanium-Cobalt Headband */}
          <path
            d="M18 46 C18 24 27 14 40 14 C53 14 62 24 62 46"
            fill="none"
            stroke={`url(#${id('slate')})`}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M23 30 C28 19 52 19 57 30"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Left & Right Plush 3D Ear Cups */}
          <rect x="10" y="39" width="12" height="22" rx="6" fill={`url(#${id('cobalt')})`} />
          <rect x="17" y="42" width="6" height="16" rx="3" fill="#1E293B" />
          <rect x="58" y="39" width="12" height="22" rx="6" fill={`url(#${id('cobalt')})`} />
          <rect x="57" y="42" width="6" height="16" rx="3" fill="#1E293B" />
          {/* Sculpted 3D Eighth Music Note */}
          <path
            d="M42 29 L42 52 M42 29 L52 25 L52 32 L42 36"
            fill={`url(#${id('gold')})`}
            stroke={`url(#${id('gold')})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="37" cy="53" rx="7" ry="5.2" transform="rotate(-18 37 53)" fill={`url(#${id('coral')})`} />
          <circle cx="35.2" cy="51.4" r="1.8" fill="#FFFFFF" opacity="0.8" />
        </g>
      );

    case 'coffee':
      return (
        <g>
          {/* Rising 3D Steam Swirls */}
          <path d="M31 20 C27 15 35 12 31 7" fill="none" stroke="#E0F2FE" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M43 18 C39 13 47 10 43 5" fill="none" stroke="#8ED5FF" strokeWidth="3.2" strokeLinecap="round" />
          {/* Cup 3D Handle */}
          <path
            d="M52 33 C62 33 65 40 64 47 C63 53 56 56 50 55"
            fill="none"
            stroke={`url(#${id('cream')})`}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {/* 3D Ceramic Glazed Mug Cylinder */}
          <path d="M18 28 L54 28 L51 57 C50 63 44 65 36 65 C28 65 22 63 21 57 Z" fill={`url(#${id('cobalt')})`} />
          <ellipse cx="36" cy="28" rx="18" ry="6.2" fill={`url(#${id('cream')})`} />
          {/* Rich Coffee Surface & Specular Gloss */}
          <ellipse cx="36" cy="28.5" rx="14.5" ry="4.2" fill="#451A03" />
          <ellipse cx="33" cy="27.8" rx="6" ry="1.8" fill="#D97706" opacity="0.7" />
          <rect x="23" y="36" width="4" height="20" rx="2" fill="#FFFFFF" opacity="0.45" />
        </g>
      );

    case 'sun':
      return (
        <g>
          {/* 8 Sculpted 3D Pill Sunbeams */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect
              key={deg}
              x="37.5"
              y="7"
              width="5"
              height="10"
              rx="2.5"
              transform={`rotate(${deg} 40 40)`}
              fill={`url(#${id('gold')})`}
            />
          ))}
          {/* Outer Halo Ring */}
          <circle cx="40" cy="40" r="20" fill={`url(#${id('gold-edge')})`} />
          {/* 3D Clay Golden Sun Sphere */}
          <circle cx="40" cy="39" r="18.5" fill={`url(#${id('gold')})`} />
          <ellipse cx="33" cy="31" rx="6.5" ry="4" transform="rotate(-25 33 31)" fill="#FFFFFF" opacity="0.75" />
          <circle cx="30" cy="27" r="2" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'heart':
      return (
        <g>
          {/* 3D Puffy Crimson/Coral Heart */}
          <path
            d="M40 65 C38 65 13 48 13 30 C13 20 21 14 29 14 C35 14 38.5 17 40 20 C41.5 17 45 14 51 14 C59 14 67 20 67 30 C67 48 42 65 40 65 Z"
            fill={`url(#${id('coral')})`}
          />
          {/* Deep 3D Rim Curve */}
          <path
            d="M64 34 C60 49 44 61 40 64 C50 56 62 45 64 34 Z"
            fill="#881337"
            opacity="0.35"
          />
          {/* Studio Specular Shine */}
          <ellipse cx="26" cy="26" rx="5.5" ry="3.5" transform="rotate(-30 26 26)" fill="#FFFFFF" opacity="0.72" />
          {/* Raised Luminous Neon Pulse Wave */}
          <path
            d="M17 40 L28 40 L33 31 L39 48 L45 34 L49 40 L63 40"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'flame':
      return (
        <g>
          {/* Outer Sculpted 3D Fire Teardrop */}
          <path
            d="M41 10 C49 20 63 32 61 48 C59.5 59 50 66 40 66 C29 66 19 58 19 45 C19 34 27 25 31 20 C31 25 34 28 36 29 C35 21 38 15 41 10 Z"
            fill={`url(#${id('coral')})`}
          />
          {/* Mid Warm Golden-Amber Fire Layer */}
          <path
            d="M41 24 C47 32 54 40 53 50 C52 58 46 63 40 63 C33 63 26 57 27 47 C27.5 39 34 32 37 28 C37.5 33 40 35 41 35 C40 30 40.5 27 41 24 Z"
            fill={`url(#${id('gold')})`}
          />
          {/* Inner Bright Core */}
          <path
            d="M40 42 C44 47 47 52 46 57 C45.2 61 42.8 63 40 63 C37 63 34.5 60.5 34.5 56 C34.5 51 37.5 46 40 42 Z"
            fill="#FEF9C3"
          />
        </g>
      );

    case 'leaf':
      return (
        <g>
          {/* 3D Terracotta Plant Pot */}
          <path d="M27 45 L53 45 L49 65 C48.5 66.5 31.5 66.5 31 65 Z" fill={`url(#${id('coral')})`} />
          <rect x="24" y="40" width="32" height="7" rx="3" fill="#FB7185" />
          <rect x="26" y="41.5" width="12" height="2" rx="1" fill="#FFE4E6" opacity="0.7" />
          {/* Botanical Stem & 3D Glossy Emerald Leaves */}
          <path d="M40 40 L40 24" stroke="#065F46" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 32 C28 30 18 21 20 13 C31 13 38 22 40 32 Z" fill={`url(#${id('emerald')})`} />
          <path d="M40 29 C52 27 62 18 60 10 C49 10 42 19 40 29 Z" fill={`url(#${id('emerald')})`} />
          <path d="M24 17 Q32 23 38 29" fill="none" stroke="#ECFDF5" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
          <path d="M56 14 Q48 20 42 26" fill="none" stroke="#ECFDF5" strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
        </g>
      );

    case 'target':
      return (
        <g>
          {/* Thick Extruded 3D Disc Rim */}
          <ellipse cx="42" cy="43" rx="26" ry="25" fill="#9F1239" />
          {/* Target Outer Coral, Cream, Inner Coral, Golden Bullseye */}
          <circle cx="38" cy="40" r="24.5" fill={`url(#${id('coral')})`} />
          <circle cx="38" cy="40" r="17.5" fill={`url(#${id('cream')})`} />
          <circle cx="38" cy="40" r="10.5" fill={`url(#${id('coral')})`} />
          <circle cx="38" cy="40" r="4.5" fill={`url(#${id('gold')})`} />
          {/* 3D Feathered Cyber Cobalt Arrow */}
          <line x1="38" y1="40" x2="64" y2="14" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="38" y1="40" x2="64" y2="14" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M56 15 L63 8 L63 16 Z" fill={`url(#${id('cobalt')})`} />
          <path d="M63 15 L71 15 L63 22 Z" fill="#0284C7" />
        </g>
      );

    case 'zap':
      return (
        <g>
          {/* Extruded 3D Side Shadow Layer */}
          <path d="M47 11 L24 41 L39 41 L34 67 L60 35 L44 35 Z" fill={`url(#${id('gold-edge')})`} />
          {/* Bright Beveled 3D Lightning Face */}
          <path d="M44 10 L21 40 L36 40 L31 66 L57 34 L41 34 Z" fill={`url(#${id('gold')})`} />
          <path d="M42 14 L25 38 L33 38 L40 16 Z" fill="#FFFFFF" opacity="0.65" />
          {/* Energy Spark Spheres */}
          <circle cx="20" cy="22" r="3.5" fill={`url(#${id('cobalt')})`} />
          <circle cx="59" cy="55" r="4" fill={`url(#${id('cobalt')})`} />
        </g>
      );

    case 'vitamins':
      return (
        <g>
          {/* Upright Emerald Glass Bottle Behind */}
          <rect x="40" y="21" width="24" height="39" rx="6" fill={`url(#${id('emerald')})`} />
          <rect x="44" y="14" width="16" height="8" rx="2.5" fill={`url(#${id('cream')})`} />
          <rect x="44" y="34" width="16" height="14" rx="2.5" fill="#FFFFFF" opacity="0.88" />
          <path d="M52 37.5 L52 44.5 M48.5 41 L55.5 41" stroke="#059669" strokeWidth="2.6" strokeLinecap="round" />
          {/* Tilted Foreground 3D Two-Tone Softgel Capsule */}
          <g transform="rotate(-32 28 45)">
            <rect x="17" y="25" width="22" height="39" rx="11" fill={`url(#${id('cream')})`} />
            <path d="M17 36 C17 30 22 25 28 25 C34 25 39 30 39 36 L39 45 L17 45 Z" fill={`url(#${id('coral')})`} />
            <rect x="21" y="29" width="4" height="26" rx="2" fill="#FFFFFF" opacity="0.65" />
          </g>
        </g>
      );

    case 'language':
      return (
        <g>
          {/* Background 3D Indigo Chat Bubble */}
          <path
            d="M32 16 H62 C65.5 16 68 18.5 68 22 V41 C68 44.5 65.5 47 62 47 H55 L59 55 L48 47 H32 C28.5 47 26 44.5 26 41 V22 C26 18.5 28.5 16 32 16 Z"
            fill={`url(#${id('violet')})`}
          />
          <circle cx="48" cy="31" r="3" fill="#EDE9FE" />
          <circle cx="57" cy="31" r="3" fill="#DDD6FE" />
          {/* Foreground 3D Cyan Glossy Bubble */}
          <path
            d="M16 27 H46 C49.5 27 52 29.5 52 33 V51 C52 54.5 49.5 57 46 57 H29 L18 65 L22 57 H16 C12.5 57 10 54.5 10 51 V33 C10 29.5 12.5 27 16 27 Z"
            fill={`url(#${id('cobalt')})`}
          />
          <text
            x="31"
            y="47"
            textAnchor="middle"
            fontSize="16"
            fontWeight="800"
            fill="#FFFFFF"
            fontFamily="system-ui, sans-serif"
          >
            Aa
          </text>
        </g>
      );

    case 'finance':
      return (
        <g>
          {/* Stack of 4 Milled 3D Gold Coins */}
          {[56, 48, 40, 32].map((y) => (
            <g key={y}>
              <ellipse cx="30" cy={y + 4.5} rx="17" ry="6" fill={`url(#${id('gold-edge')})`} />
              <ellipse cx="30" cy={y} rx="17" ry="5.8" fill={`url(#${id('gold')})`} />
              <ellipse cx="30" cy={y} rx="11.5" ry="3.4" fill="none" stroke="#FEF9C3" strokeWidth="1" opacity="0.7" />
            </g>
          ))}
          {/* Standing Front Emerald/Gold Dollar Coin */}
          <ellipse cx="53" cy="46" rx="15" ry="18" fill={`url(#${id('gold-edge')})`} />
          <ellipse cx="50.5" cy="45" rx="15" ry="18" fill={`url(#${id('gold')})`} />
          <ellipse cx="50.5" cy="45" rx="11" ry="13.5" fill="none" stroke="#FFFBEB" strokeWidth="1.4" opacity="0.65" />
          <text
            x="50.5"
            y="51"
            textAnchor="middle"
            fontSize="17"
            fontWeight="800"
            fill="#78350F"
            fontFamily="system-ui, sans-serif"
          >
            $
          </text>
        </g>
      );

    case 'cleaning':
      return (
        <g>
          {/* 3D Trigger Nozzle & Bottle */}
          <path d="M29 24 L48 24 L53 31 L46 31 L42 28 L33 28 Z" fill={`url(#${id('coral')})`} />
          <rect x="33" y="19" width="11" height="6" rx="2" fill={`url(#${id('cream')})`} />
          <path
            d="M27 32 C27 29 31 28 38.5 28 C46 28 50 29 50 32 L54 57 C54.8 61.5 50 65 38.5 65 C27 65 22.2 61.5 23 57 Z"
            fill={`url(#${id('cobalt')})`}
          />
          <rect x="28" y="38" width="4.5" height="20" rx="2.2" fill="#FFFFFF" opacity="0.6" />
          {/* Iridescent Floating 3D Soap Bubbles */}
          <circle cx="59" cy="44" r="8" fill={`url(#${id('cobalt')})`} opacity="0.88" />
          <circle cx="56.5" cy="41.5" r="2.2" fill="#FFFFFF" opacity="0.9" />
          <circle cx="21" cy="24" r="5" fill={`url(#${id('violet')})`} opacity="0.85" />
          <circle cx="19.5" cy="22.5" r="1.4" fill="#FFFFFF" opacity="0.9" />
          <path d="M58 17 L59.8 21.2 L64 23 L59.8 24.8 L58 29 L56.2 24.8 L52 23 L56.2 21.2 Z" fill={`url(#${id('gold')})`} />
        </g>
      );

    case 'cycling':
      return (
        <g>
          {/* Chronometer Crown & Action Button */}
          <rect x="35" y="9" width="10" height="7" rx="2" fill={`url(#${id('slate')})`} />
          <rect x="57" y="17" width="6" height="8" rx="2" transform="rotate(38 60 21)" fill={`url(#${id('emerald')})`} />
          {/* Thick Beveled 3D Case Rim */}
          <circle cx="40" cy="42" r="24" fill={`url(#${id('slate')})`} />
          <circle cx="40" cy="40" r="23" fill={`url(#${id('cobalt')})`} />
          <circle cx="40" cy="40" r="18" fill="#091424" />
          {/* Progress Pie Wedge & Glossy Hand */}
          <path d="M40 40 L40 25 A 15 15 0 0 1 54 46 Z" fill="#10B981" opacity="0.72" />
          <line x1="40" y1="40" x2="40" y2="27" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="40" x2="50" y2="45" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="40" cy="40" r="3.4" fill={`url(#${id('gold')})`} />
          {/* Curved Glass Highlight */}
          <path d="M27 28 A 16 16 0 0 1 48 25" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        </g>
      );
  }
}
