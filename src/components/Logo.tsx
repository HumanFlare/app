/** Escudo com pessoa e órbita, recriado do kit de marca. */
export default function Logo({ size = 40, spin = false }: { size?: number; spin?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Humanflare" className={spin ? "logo-spin" : undefined}>
      <defs>
        <linearGradient id="hfg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb000" /><stop offset="1" stopColor="#ff5e00" /></linearGradient>
      </defs>
      <path d="M32 4 55 12v18c0 14-9 25-23 30C18 55 9 44 9 30V12Z" fill="none" stroke="url(#hfg)" strokeWidth="4.5" strokeLinejoin="round" />
      <circle cx="32" cy="24" r="7" fill="#fff" />
      <path d="M19 44c1-8 6-12 13-12s12 4 13 12c-4 4-8 6-13 7-5-1-9-3-13-7Z" fill="#fff" />
      <g className="orbit"><ellipse cx="32" cy="38" rx="29" ry="9" fill="none" stroke="url(#hfg)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="120 40" transform="rotate(-24 32 38)" /></g>
    </svg>
  );
}
