/**
 * Bespoke multi-layered SVG fantasy game emblems matching StudyFort 3D's
 * sunlit indie game studio art direction (zero generic outline-only icons).
 */

export function CrestShieldIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      <defs>
        <linearGradient id="crestGold" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0A8" />
          <stop offset="48%" stopColor="#EBB43B" />
          <stop offset="100%" stopColor="#9E6514" />
        </linearGradient>
        <linearGradient id="crestInner" x1="12" y1="8" x2="28" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5C451" />
          <stop offset="100%" stopColor="#C47D1A" />
        </linearGradient>
      </defs>
      <path
        d="M20 3L33 8.5V19.5C33 27.6 27.4 33.8 20 37C12.6 33.8 7 27.6 7 19.5V8.5L20 3Z"
        fill="url(#crestGold)"
        stroke="#5A3608"
        strokeWidth="1.8"
      />
      <path
        d="M20 6.5L29.5 10.6V19.2C29.5 25.4 25.3 30.2 20 32.8C14.7 30.2 10.5 25.4 10.5 19.2V10.6L20 6.5Z"
        fill="url(#crestInner)"
      />
      <path d="M20 6.5V32.8C14.7 30.2 10.5 25.4 10.5 19.2V10.6L20 6.5Z" fill="#FFF3B8" fillOpacity="0.32" />
    </svg>
  );
}

export function ArcherTowerSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      {/* Bowstring */}
      <path d="M13 13L34 34" stroke="#E2E8F0" strokeWidth="1.6" strokeDasharray="2 1" />
      {/* Curved Wooden Recurve Bow */}
      <path
        d="M12 12C22 10 35 23 35 35"
        stroke="#C57B36"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M12 12C22 10 35 23 35 35"
        stroke="#F6C87E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Arrow shaft */}
      <path d="M12 36L35 13" stroke="#9A5B25" strokeWidth="3" strokeLinecap="round" />
      {/* Gold arrowhead */}
      <path d="M37 11L28 13L34 19L37 11Z" fill="#FDE047" stroke="#854D0E" strokeWidth="1.2" />
      {/* Emerald fletching */}
      <path d="M10 38L16 36L12 32L10 38Z" fill="#4ADE80" stroke="#166534" strokeWidth="1" />
      <path d="M14 34L19 33L15 29L14 34Z" fill="#22C55E" />
    </svg>
  );
}

export function FrostTowerSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <defs>
        <linearGradient id="iceGrad" x1="24" y1="6" x2="24" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F7FF" />
          <stop offset="45%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      {/* Glow halo */}
      <circle cx="24" cy="24" r="16" fill="#38BDF8" fillOpacity="0.18" />
      {/* Side shards */}
      <path d="M13 35L11 22L17 18L19 36L13 35Z" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="1.4" />
      <path d="M35 35L37 22L31 18L29 36L35 35Z" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="1.4" />
      {/* Main tall crystal spire */}
      <path d="M24 6L32 18L29 40H19L16 18L24 6Z" fill="url(#iceGrad)" stroke="#0C4A6E" strokeWidth="1.6" />
      <path d="M24 6L24 40H19L16 18L24 6Z" fill="#FFFFFF" fillOpacity="0.34" />
      {/* Sparkles */}
      <circle cx="14" cy="13" r="1.8" fill="#E0F2FE" />
      <circle cx="35" cy="14" r="1.4" fill="#BAE6FD" />
    </svg>
  );
}

export function CannonTowerSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      {/* Barrel */}
      <g transform="rotate(-24 24 24)">
        <rect x="10" y="16" width="26" height="12" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.8" />
        <rect x="12" y="17.5" width="22" height="3.5" rx="1.5" fill="#94A3B8" fillOpacity="0.5" />
        <rect x="33" y="14.5" width="5" height="15" rx="2" fill="#EF5B3B" stroke="#7F1D1D" strokeWidth="1.4" />
      </g>
      {/* Muzzle ember */}
      <circle cx="38" cy="15" r="3.5" fill="#FB923C" />
      <circle cx="38" cy="15" r="1.8" fill="#FEF08A" />
      {/* Wooden wheel & carriage */}
      <path d="M13 33H30L27 26H16L13 33Z" fill="#8B5A2B" stroke="#451A03" strokeWidth="1.5" />
      <circle cx="21" cy="34" r="7" fill="#9A5B25" stroke="#451A03" strokeWidth="1.8" />
      <circle cx="21" cy="34" r="2.6" fill="#F5B731" />
    </svg>
  );
}

export function StormTowerSvg({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <circle cx="24" cy="24" r="17" fill="#38BDF8" fillOpacity="0.16" />
      {/* Storm cloud */}
      <path
        d="M15 24H34C37.3 24 40 21.5 40 18.2C40 15.2 37.8 12.8 34.8 12.4C33.6 9.3 30.6 7 27 7C22.6 7 19 10.2 18.5 14.4C15.4 14.8 13 17.3 13 20.4C13 22.4 13.9 24 15 24Z"
        fill="#64748B"
        stroke="#1E293B"
        strokeWidth="1.6"
      />
      {/* Twin electric bolts */}
      <path
        d="M25 18L18 29H24L21 41L32 26H26L29 18H25Z"
        fill="#FDE047"
        stroke="#B45309"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M14 27L11 33H14.5L13 38L18 31H14.5L16 27H14Z" fill="#38BDF8" />
    </svg>
  );
}

export function MeteorEmblemSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      {/* Flame tail */}
      <path
        d="M34 6C28 8 22 12 17 17L23 23C28 18 32 12 34 6Z"
        fill="#FB923C"
      />
      <path
        d="M31 9C26 11 22 14 19 18L22 21C26 18 29 14 31 9Z"
        fill="#FEF08A"
      />
      {/* Molten rock sphere */}
      <circle cx="15" cy="25" r="9" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.6" />
      <circle cx="13" cy="23" r="5" fill="#FDE047" fillOpacity="0.85" />
      <circle cx="17.5" cy="27.5" r="2.2" fill="#9A3412" />
      <circle cx="11.5" cy="27" r="1.4" fill="#9A3412" />
    </svg>
  );
}

export function DashSkillSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      <path d="M6 16H14M4 22H13M7 28H15" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="26" cy="11" r="4" fill="#FDE047" />
      <path
        d="M24 17L19 23L25 26L23 34M24 17L31 19L34 15M24 17L17 17"
        stroke="#FDE047"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RelicSkillSvg({
  variant,
  className = 'w-8 h-8',
}: {
  variant: 'fire' | 'frost' | 'storm';
  className?: string;
}) {
  if (variant === 'fire') {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none">
        <rect width="40" height="40" rx="8" fill="#431407" />
        <path
          d="M21 6C26 13 31 17 31 24C31 30.2 26.1 35 20 35C13.9 35 9 30.2 9 24C9 19 12 14.5 16 11.5C15.5 15 17 17 19 18C18.2 13.5 19.2 9.5 21 6Z"
          fill="#F97316"
        />
        <path
          d="M20.5 16C23.5 19.5 26 22 26 26C26 29.5 23.3 32 20 32C16.7 32 14 29.5 14 26C14 23 16 20 20.5 16Z"
          fill="#FEF08A"
        />
      </svg>
    );
  }
  if (variant === 'frost') {
    return (
      <svg viewBox="0 0 40 40" className={className} fill="none">
        <rect width="40" height="40" rx="8" fill="#082F49" />
        <path d="M8 32L32 8L27 21L34 20L14 35L17 24L8 32Z" fill="#38BDF8" />
        <path d="M13 28L30 11L25 21L13 28Z" fill="#E0F2FE" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none">
      <rect width="40" height="40" rx="8" fill="#172554" />
      <path
        d="M9 14C15 11 26 11 31 14C26 18 14 18 12 22C17 20 25 20 28 23C23 26 16 26 15 29C19 28 23 28 25 31C21 33 17 33 15 35"
        stroke="#60A5FA"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 14C18 12.5 24 12.5 27 14" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
