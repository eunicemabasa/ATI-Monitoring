import React from 'react';

interface AtiLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'custom';
  customSizeClass?: string;
  spinning?: boolean;
  withRing?: boolean;
}

export const AtiLogo: React.FC<AtiLogoProps> = ({
  className = '',
  size = 'md',
  customSizeClass = '',
  spinning = false,
  withRing = true,
}) => {
  const sizeMap = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
    '2xl': 'w-24 h-24',
    '3xl': 'w-28 h-28 sm:w-32 sm:h-32',
    custom: customSizeClass,
  };

  const selectedSize = sizeMap[size] || sizeMap.md;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full select-none ${selectedSize} ${
        withRing ? 'p-0.5 bg-gradient-to-b from-[#f5b335] via-[#dfb76c] to-[#9e761c] shadow-md shadow-black/20' : ''
      } ${spinning ? 'animate-spin' : ''} ${className}`}
    >
      {/* Inner circular clipping frame */}
      <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center border border-[#c5a059]/40 relative p-1 sm:p-1.5">
        <img
          src="/ati-logo.jpg"
          alt="Agricultural Training Institute (ATI) - Department of Agriculture Logo"
          className="w-full h-full object-contain object-center"
          referrerPolicy="no-referrer"
          onError={(e) => {
            // Fallback SVG if image fails
            const target = e.currentTarget;
            target.style.display = 'none';
            if (target.nextElementSibling) {
              (target.nextElementSibling as HTMLElement).style.display = 'block';
            }
          }}
        />

        {/* Scalable SVG Vector fallback / high-definition emblem */}
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full hidden"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background */}
          <circle cx="100" cy="100" r="96" fill="#fcfbf7" stroke="#e5a93b" strokeWidth="6" />
          
          {/* Diagonal hatch pattern */}
          <defs>
            <pattern id="hatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#f0ece1" strokeWidth="1" />
            </pattern>
            {/* Curved text path along top arc */}
            <path id="textArc" d="M 28 100 A 72 72 0 0 1 172 100" fill="none" />
          </defs>
          <circle cx="100" cy="100" r="90" fill="url(#hatch)" />

          {/* Arched Text: DEPARTMENT OF AGRICULTURE */}
          <text fontSize="11.5" fontWeight="bold" fontFamily="sans-serif" fill="#111827" letterSpacing="1.2">
            <textPath href="#textArc" startOffset="50%" textAnchor="middle">
              DEPARTMENT OF AGRICULTURE
            </textPath>
          </text>

          {/* Central Sheaf of Rice / Wheat */}
          <g transform="translate(100, 105)">
            {/* Golden grains top */}
            <g fill="#e67e22" stroke="#d35400" strokeWidth="0.8">
              <ellipse cx="-16" cy="-42" rx="4" ry="7" transform="rotate(-25 -16 -42)" />
              <ellipse cx="-8" cy="-48" rx="4" ry="7" transform="rotate(-12 -8 -48)" />
              <ellipse cx="0" cy="-52" rx="4.5" ry="8" />
              <ellipse cx="8" cy="-48" rx="4" ry="7" transform="rotate(12 8 -48)" />
              <ellipse cx="16" cy="-42" rx="4" ry="7" transform="rotate(25 16 -42)" />
              <ellipse cx="-12" cy="-30" rx="4" ry="7" transform="rotate(-15 -12 -30)" />
              <ellipse cx="0" cy="-36" rx="4" ry="7" />
              <ellipse cx="12" cy="-30" rx="4" ry="7" transform="rotate(15 12 -30)" />
            </g>

            {/* Green stalks / leaves */}
            <path
              d="M -30 -10 C -25 -2 0 4 0 12 C 0 4 25 -2 30 -10 C 20 6 5 15 0 20 C -5 15 -20 6 -30 -10 Z"
              fill="#1e824c"
            />
            {/* Green Sheaf fan out */}
            <path
              d="M -35 -14 Q -20 -2 -5 12 L 0 14 L 5 12 Q 20 -2 35 -14 Q 22 5 0 22 Q -22 5 -35 -14 Z"
              fill="#27ae60"
            />

            {/* Tie knot in middle */}
            <rect x="-14" y="8" width="28" height="6" rx="3" fill="#1e824c" stroke="#145a32" strokeWidth="1" />
            <path d="M -6 6 L 6 16 M 6 6 L -6 16" stroke="#145a32" strokeWidth="1.5" />

            {/* Lower stems */}
            <path d="M -8 14 L -12 28 M 0 14 L 0 30 M 8 14 L 12 28" stroke="#e67e22" strokeWidth="3" strokeLinecap="round" />
            <path d="M -5 14 L -7 28 M 5 14 L 7 28" stroke="#1e824c" strokeWidth="2.5" strokeLinecap="round" />

            {/* Year 1898 */}
            <text x="0" y="42" fontSize="11" fontWeight="bold" fontFamily="sans-serif" fill="#111827" textAnchor="middle">
              1898
            </text>
          </g>

          {/* Lower Right ATI Emblem Badge */}
          <g transform="translate(130, 115)">
            {/* Rounded rectangle badge */}
            <rect x="0" y="0" width="44" height="44" rx="8" fill="#0e4e2b" stroke="#78281f" strokeWidth="2.5" />
            
            {/* Flame / Sprout Torch */}
            {/* Top flame / sprout */}
            <path
              d="M 22 6 C 26 10 27 14 24 18 C 21 15 20 12 22 6 Z"
              fill="#f4d03f"
            />
            <circle cx="22" cy="14" r="3" fill="#f4d03f" />

            {/* Torch body (triangular head and handle) */}
            <polygon points="22,21 34,25 22,28 10,25" fill="#f7dc6f" />
            <polygon points="20,28 24,28 23,38 21,38" fill="#f4d03f" />
            <polygon points="17,26 27,26 22,39" fill="#f4d03f" />
          </g>
        </svg>
      </div>
    </div>
  );
};
