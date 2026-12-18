export function HeroTrainingIllustration() {
  return (
    <svg
      viewBox="0 0 460 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-md mx-auto"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="videotrackHeroBg" x1="20" y1="20" x2="440" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="50%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id="videotrackIndigo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id="videotrackEmerald" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      <rect x="12" y="12" width="436" height="336" rx="28" fill="url(#videotrackHeroBg)" stroke="#E2E8F0" strokeWidth="1.5" />

      {/* Subtle geometric grid */}
      <circle cx="385" cy="70" r="42" stroke="#C7D2FE" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="72" cy="292" r="34" stroke="#A7F3D0" strokeWidth="1.5" />

      {/* Main video stage card */}
      <rect x="44" y="48" width="272" height="172" rx="18" fill="#0F172A" />
      <rect x="58" y="62" width="244" height="114" rx="10" fill="#1E293B" />

      {/* Geometric play focal mark */}
      <circle cx="180" cy="119" r="28" fill="url(#videotrackIndigo)" />
      <path d="M173 107L194 119L173 131V107Z" fill="#FFFFFF" />

      {/* Video progress bar */}
      <rect x="58" y="190" width="244" height="8" rx="4" fill="#334155" />
      <rect x="58" y="190" width="198" height="8" rx="4" fill="url(#videotrackEmerald)" />
      <circle cx="256" cy="194" r="6" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />

      {/* Floating 160h Target Ring Card */}
      <rect x="272" y="142" width="144" height="164" rx="20" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="344" cy="208" r="38" stroke="#E2E8F0" strokeWidth="8" />
      <circle
        cx="344"
        cy="208"
        r="38"
        stroke="url(#videotrackIndigo)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="176 239"
        transform="rotate(-90 344 208)"
      />
      <text
        x="344"
        y="206"
        textAnchor="middle"
        fill="#0F172A"
        fontSize="16"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        3x
      </text>
      <text
        x="344"
        y="222"
        textAnchor="middle"
        fill="#64748B"
        fontSize="10"
        fontWeight="600"
        fontFamily="DM Sans, sans-serif"
      >
        160h Goal
      </text>
      <rect x="296" y="264" width="96" height="8" rx="4" fill="#EEF2FF" />
      <rect x="296" y="264" width="68" height="8" rx="4" fill="#4F46E5" />
      <rect x="312" y="280" width="64" height="6" rx="3" fill="#CBD5E1" />

      {/* Spreadsheet ledger strip */}
      <rect x="44" y="240" width="208" height="72" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="60" y="258" width="22" height="22" rx="6" fill="#ECFDF5" />
      <path d="M66 269H76M71 264V274" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
      <rect x="94" y="258" width="108" height="8" rx="4" fill="#0F172A" fillOpacity="0.85" />
      <rect x="94" y="274" width="136" height="6" rx="3" fill="#94A3B8" fillOpacity="0.55" />
      <rect x="94" y="288" width="84" height="6" rx="3" fill="#10B981" fillOpacity="0.7" />
    </svg>
  );
}

export function EmptyStateIllustration() {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-36 h-24 mx-auto"
      aria-hidden="true"
    >
      <rect x="22" y="18" width="136" height="84" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
      <rect x="40" y="34" width="100" height="52" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="90" cy="60" r="14" fill="#EEF2FF" />
      <path d="M86 54L96 60L86 66V54Z" fill="#4F46E5" />
      <circle cx="144" cy="26" r="10" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.5" />
      <path d="M140 26L143 29L148 23" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
