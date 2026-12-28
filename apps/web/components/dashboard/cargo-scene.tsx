/** Illustration décorative, sans position ni itinéraire simulé. */
export function CargoScene({ className }: { className?: string }) {
  const containers = ['#eb773e', '#edaf44', '#e6ece7', '#227394', '#c04c31', '#8ba9b2', '#183f58'];
  return (
    <svg aria-hidden viewBox="0 0 520 250" className={className} focusable="false">
      <defs>
        <radialGradient id="cargo-water" cx="72%" cy="40%" r="73%">
          <stop stopColor="#168a93" />
          <stop offset="0.55" stopColor="#0c596e" />
          <stop offset="1" stopColor="#092f49" />
        </radialGradient>
        <pattern id="cargo-grid" width="42" height="42" patternUnits="userSpaceOnUse">
          <path d="M0 42V0H42" fill="none" stroke="#a1f0fc" strokeOpacity=".22" />
          <path d="M0 3V0H3" stroke="#c5f9ff" strokeOpacity=".35" fill="none" />
        </pattern>
        <pattern id="cargo-ribs" width="2" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 0V6" stroke="#092c45" strokeOpacity=".3" strokeWidth=".8" />
        </pattern>
        <linearGradient id="cargo-trail">
          <stop stopColor="#75e2eb" stopOpacity="0" />
          <stop offset=".8" stopColor="#8ee8ed" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff" stopOpacity=".85" />
        </linearGradient>
        <path id="cargo-hull" d="M-125 -20Q-124 -24 -116 -24H75Q114 -23 135 0Q114 23 75 24H-116Q-124 24 -125 20Z" />
      </defs>
      <path fill="url(#cargo-water)" d="M0 0H520V250H0Z" />
      <path fill="url(#cargo-grid)" d="M0 0H520V250H0Z" />
      <g stroke="#96e3eb" fill="none" strokeWidth=".7" opacity=".36">
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} transform={`translate(${i * 8} ${i * 5})`} d="M305 -36Q318 5 274 19T207 61Q195 84 167 73T123 101M532 93Q482 95 475 130T412 171Q351 171 364 214T264 254" />
        ))}
      </g>
      <g transform="translate(352 111) rotate(-31)">
        <path fill="url(#cargo-trail)" d="M-397 -54L-99 -18V18L-397 54Z" />
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(1 ${side})`} fill="none" stroke="url(#cargo-trail)">
            <path d="M-390 120Q-232 46 -40 34Q112 25 135 0" strokeWidth="2" />
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d={`M-394 ${i * 11} Q-97 ${i * 2 + 28} 48 ${i + 24}Q115 ${i + 24} 136 0`} strokeDasharray={`${4 + i * 2} ${i + 2} 2 3`} strokeWidth={i % 3 + 1} opacity=".75" />
            ))}
          </g>
        ))}
        <use href="#cargo-hull" fill="#031e35" opacity=".53" transform="translate(-3 8)" />
        <use href="#cargo-hull" fill="#17374a" stroke="#e3e5d8" strokeWidth="2" />
        <path fill="#c95a36" d="M87 -21Q112 -19 132 0Q112 19 87 21Z" />
        <path d="M95 -14H107L119 0L107 14H95Z" fill="#cfdad3" />
        <path d="M95 -11H105L114 0L105 11H95Z" fill="#173b4e" />
        <circle cx="103" r="3" fill="#f1f0df" />
        <path stroke="#f6e9ca" strokeWidth="2" d="M111 0H131M122 -5V5" />
        <rect x="-122" y="-21" width="21" height="42" rx="2" fill="#cb5c37" />
        <rect x="-116" y="-9" width="10" height="18" fill="#152e3a" stroke="#e8e4c8" strokeWidth="2" />
        <g fill="#eef2ea">
          <path d="M-102 -20H-87V20H-102Z" />
          <path d="M-96 -27H-88V27H-96Z" />
          <rect x="-99" y="-16" width="8" height="32" fill="#98afb2" />
          <path d="M-91 -17V17" stroke="#153b51" strokeWidth="2" strokeDasharray="3 1" />
          <circle cx="-95" r="4" />
        </g>
        {Array.from({ length: 9 }, (_, bay) => (
          <g key={bay} transform={`translate(${bay * 19 - 85} -21)`}>
            {Array.from({ length: 7 }, (_, row) => (
              <rect key={row} y={row * 6} width="17.5" height="5.4" fill={containers[(bay * 5 + row * row + row * bay) % containers.length]} />
            ))}
            <rect width="17.5" height="42" fill="url(#cargo-ribs)" />
          </g>
        ))}
      </g>
    </svg>
  );
}
