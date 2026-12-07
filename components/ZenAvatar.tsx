'use client'

type ZenAvatarProps = {
  speaking?: boolean
  compact?: boolean
}

export default function ZenAvatar({ speaking = false, compact = false }: ZenAvatarProps) {
  return (
    <div
      className={`relative shrink-0 ${compact ? 'h-12 w-12' : 'h-24 w-24 sm:h-28 sm:w-28'}`}
      aria-label="Avatar sementara ZEN, asisten virtual PAIIZENN"
      role="img"
    >
      <div className="absolute inset-1 rounded-[38%] bg-cyan-400/20 blur-xl" />
      <svg viewBox="0 0 120 140" className={`relative h-full w-full drop-shadow-[0_10px_22px_rgba(14,165,233,.28)] ${speaking ? 'animate-[zen-float_.9s_ease-in-out_infinite]' : 'animate-[zen-float_3.5s_ease-in-out_infinite]'}`} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="zen-jacket" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#172554" />
            <stop offset=".55" stopColor="#0b1228" />
            <stop offset="1" stopColor="#0891b2" />
          </linearGradient>
          <linearGradient id="zen-hair" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#111827" />
            <stop offset=".65" stopColor="#020617" />
            <stop offset="1" stopColor="#075985" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="132" rx="35" ry="5" fill="#020617" opacity=".45" />
        <path d="M17 130c2-25 15-38 43-40 28 2 41 15 43 40v5H17z" fill="url(#zen-jacket)" stroke="#38bdf8" strokeOpacity=".65" strokeWidth="1.5" />
        <path d="M47 91l13 13 13-13 8 44H39z" fill="#0f172a" />
        <path d="M53 98l7 8 7-8-4 37h-6z" fill="#22d3ee" opacity=".8" />
        <path d="M42 49c0-23 8-34 19-34s21 11 21 34v24c-4 13-13 20-21 20S45 86 42 73z" fill="#f2c7b4" />
        <path d="M39 57c-8-21-2-43 15-49 15-6 31 3 34 20 2 10-1 20-4 28l-6-16c-8 3-19 2-29-3-1 9-5 16-10 20z" fill="url(#zen-hair)" />
        <path d="M43 32c8-3 14-11 17-20 7 10 16 15 28 15-7-2-12-7-15-13 12 7 18 19 14 34l-7-10c-11 4-24 2-34-4-2 9-6 16-12 21-3-9-2-16 0-23z" fill="#050b18" />
        <path d="M43 38c4-3 8-4 13-3" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 35c5-2 10-1 14 2" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M47 49c4-3 8-3 12 0" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M67 49c4-3 8-3 12 0" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="54" cy="52" rx="4" ry="5" fill="#38bdf8" />
        <ellipse cx="73" cy="52" rx="4" ry="5" fill="#38bdf8" />
        <circle cx="55" cy="52" r="1.5" fill="#e0f2fe" />
        <circle cx="74" cy="52" r="1.5" fill="#e0f2fe" />
        <path d={speaking ? 'M57 68q4 7 9 0' : 'M57 68q4 3 9 0'} fill="none" stroke="#9a4f50" strokeWidth="2" strokeLinecap="round" />
        <path d="M36 105l-13 17 12 7 15-20M84 105l13 17-12 7-15-20" fill="#111c38" stroke="#38bdf8" strokeOpacity=".7" />
        <path d="M34 121l8-5M86 121l-8-5" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" />
        <path d="M39 29l-5 18M81 22l9 16" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {speaking && <span className="absolute -right-1 bottom-2 h-3 w-3 rounded-full bg-emerald-400 ring-4 ring-slate-950/80 animate-pulse" />}
    </div>
  )
}
