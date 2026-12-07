import React, { useState, useEffect } from 'react';

interface MathmateLogoProps {
  className?: string;
  size?: number | string;
  showGlow?: boolean;
}

export const MathmateLogo: React.FC<MathmateLogoProps> = ({
  className = 'w-10 h-10',
  size,
  showGlow = true,
}) => {
  const [logoSrc, setLogoSrc] = useState<string | null>(null);

  useEffect(() => {
    // Check if official /logo.png exists on server
    const img = new Image();
    img.onload = () => {
      setLogoSrc('/logo.png');
    };
    img.onerror = () => {
      // fallback to SVG artwork
      setLogoSrc(null);
    };
    img.src = '/logo.png';
  }, []);

  const style = size ? { width: size, height: size } : undefined;

  return (
    <div
      style={style}
      className={`relative inline-flex items-center justify-center flex-shrink-0 ${className}`}
    >
      {logoSrc ? (
        <img
          src={logoSrc}
          alt="Mathmate Logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain rounded-full shadow-lg border border-cyan-400/40"
        />
      ) : (
        <svg
          viewBox="0 0 512 512"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-xl select-none"
        >
          <defs>
            {/* Outer Ring Gold & Cyan Gradient */}
            <linearGradient id="mmOuterRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00d2ff" />
              <stop offset="30%" stopColor="#0066ff" />
              <stop offset="70%" stopColor="#ff9900" />
              <stop offset="100%" stopColor="#ffdd00" />
            </linearGradient>

            {/* Deep Midnight Blue Badge Background */}
            <radialGradient id="mmBgRadial" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#0b1b3d" />
              <stop offset="65%" stopColor="#040b1e" />
              <stop offset="100%" stopColor="#020612" />
            </radialGradient>

            {/* Big "M" Left Leg Gradient (Vibrant Cyan-Blue) */}
            <linearGradient id="mmMLegLeft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="40%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>

            {/* Big "M" Center Fold Blue */}
            <linearGradient id="mmMCenterLeft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>

            {/* Big "M" Right Leg & Center Fold (Golden-Orange) */}
            <linearGradient id="mmMLegRight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="35%" stopColor="#f59e0b" />
              <stop offset="85%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>

            {/* Graduation Cap Black & Sheen */}
            <linearGradient id="mmCapGrad" x1="160" y1="60" x2="350" y2="120" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="45%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            {/* Gold Tassel & Accents */}
            <linearGradient id="mmGoldAcc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>

            {/* Book Open Pages Radial Glow */}
            <linearGradient id="mmPageGlow" x1="256" y1="230" x2="256" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#7dd3fc" />
            </linearGradient>

            {/* Pencil Yellow Body */}
            <linearGradient id="mmPencilBody" x1="330" y1="120" x2="370" y2="240" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>

            {/* Pencil Eraser Pink */}
            <linearGradient id="mmEraser" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#db2777" />
            </linearGradient>

            {/* Mathmate Title Banner Text Gradients */}
            <linearGradient id="mmTextMath" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="35%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>

            <linearGradient id="mmTextMate" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="35%" stopColor="#fb923c" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>

            {/* Banner 3D Background */}
            <linearGradient id="mmBannerBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="50%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>

          {/* 1. Outer Circular Ring with Dual Tone Cyan-Gold Glow */}
          <circle cx="256" cy="256" r="248" fill="url(#mmOuterRim)" />
          <circle cx="256" cy="256" r="238" fill="#020617" />
          <circle cx="256" cy="256" r="236" fill="url(#mmBgRadial)" />

          <circle
            cx="256"
            cy="256"
            r="234"
            fill="none"
            stroke="url(#mmOuterRim)"
            strokeWidth="3.5"
            opacity="0.8"
          />

          {/* 2. Background Math Symbols */}
          <text
            x="120"
            y="78"
            fill="#38bdf8"
            opacity="0.8"
            fontSize="14"
            fontFamily="ui-monospace, monospace"
            fontWeight="bold"
            transform="rotate(-15 120 78)"
          >
            a² + b² = c²
          </text>
          <text
            x="46"
            y="155"
            fill="#60a5fa"
            opacity="0.75"
            fontSize="13"
            fontFamily="ui-monospace, monospace"
            fontWeight="bold"
            transform="rotate(-10 46 155)"
          >
            (x+y)²
          </text>

          {/* Green + Symbol */}
          <g transform="translate(74, 98)">
            <rect x="10" y="2" width="8" height="24" rx="4" fill="#22c55e" />
            <rect x="2" y="10" width="24" height="8" rx="4" fill="#22c55e" />
          </g>

          {/* Yellow ÷ Symbol */}
          <g transform="translate(100, 140)">
            <rect x="4" y="11" width="22" height="6" rx="3" fill="#facc15" />
            <circle cx="15" cy="5" r="3" fill="#facc15" />
            <circle cx="15" cy="23" r="3" fill="#facc15" />
          </g>

          {/* Orange × Symbol */}
          <g transform="translate(56, 168) rotate(45 15 15)">
            <rect x="11" y="3" width="8" height="24" rx="4" fill="#f97316" />
            <rect x="3" y="11" width="24" height="8" rx="4" fill="#f97316" />
          </g>

          {/* Top-Right: √a */}
          <text
            x="390"
            y="85"
            fill="#93c5fd"
            opacity="0.85"
            fontSize="16"
            fontFamily="ui-monospace, monospace"
            fontWeight="bold"
          >
            √a
          </text>

          {/* Purple Pi (π) */}
          <g transform="translate(390, 105)">
            <path
              d="M 5,8 C 12,4 28,4 35,7 M 12,8 L 11,32 C 11,35 9,37 6,36 M 26,8 L 28,30 C 28,35 32,36 36,34"
              fill="none"
              stroke="#c084fc"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Coordinate Graph with Triangle */}
          <g transform="translate(390, 192)" opacity="0.85">
            <path d="M 5,68 L 5,2 M 5,68 L 72,68" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            <path d="M 2,6 L 5,1 L 8,6 M 68,65 L 73,68 L 68,71" stroke="#94a3b8" strokeWidth="2" />
            <path d="M 25,68 L 65,68 L 25,22 Z" fill="#38bdf8" fillOpacity="0.25" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 2" />
            <rect x="25" y="60" width="7" height="8" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
            <text x="75" y="72" fill="#94a3b8" fontSize="10" fontFamily="sans-serif">X</text>
          </g>

          {/* 3. Stack of Books on Left (MATH, SCIENCE, SUCCESS) */}
          <g id="stackedBooks" transform="translate(38, 200)">
            <g transform="translate(10, 0)">
              <rect x="0" y="0" width="86" height="18" rx="4" fill="#0284c7" stroke="#38bdf8" strokeWidth="1.5" />
              <path d="M 80,4 L 86,4 L 86,14 L 80,14" fill="#ffffff" />
              <text x="40" y="13" fill="#ffffff" fontSize="9" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">MATH</text>
            </g>
            <g transform="translate(5, 19)">
              <rect x="0" y="0" width="94" height="18" rx="4" fill="#15803d" stroke="#4ade80" strokeWidth="1.5" />
              <path d="M 87,4 L 94,4 L 94,14 L 87,14" fill="#ffffff" />
              <text x="44" y="13" fill="#ffffff" fontSize="8.5" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="0.5">SCIENCE</text>
            </g>
            <g transform="translate(0, 38)">
              <rect x="0" y="0" width="102" height="19" rx="4" fill="#c2410c" stroke="#fb923c" strokeWidth="1.5" />
              <path d="M 94,4 L 102,4 L 102,15 L 94,15" fill="#ffffff" />
              <text x="48" y="13.5" fill="#ffffff" fontSize="8.5" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" letterSpacing="0.5">SUCCESS</text>
            </g>
          </g>

          {/* 4. Center Giant Stylized 3D "M" */}
          <g id="letterM">
            <path d="M 155,108 L 215,108 L 215,225 L 155,225 Z" fill="url(#mmMLegLeft)" />
            <path d="M 215,108 L 260,225 L 215,225 Z" fill="url(#mmMCenterLeft)" />
            <path d="M 155,108 L 256,220 L 215,225 L 155,140 Z" fill="#0284c7" opacity="0.9" />
            <path d="M 230,195 L 325,115 L 340,115 L 340,225 L 285,225 L 285,150 Z" fill="url(#mmMLegRight)" />
            <path d="M 230,190 L 325,115 L 280,185 Z" fill="#f59e0b" />
            <path d="M 155,108 L 215,108 M 285,115 L 340,115" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
          </g>

          {/* 5. Graduation Cap */}
          <g id="gradCap">
            <path d="M 204,80 C 204,115 308,115 308,80 Z" fill="#090d16" />
            <polygon points="256,52 376,78 256,105 136,78" fill="url(#mmCapGrad)" stroke="#64748b" strokeWidth="1.5" />
            <polygon points="136,78 256,105 376,78 376,84 256,112 136,84" fill="#0f172a" />
            <ellipse cx="256" cy="80" rx="7" ry="5" fill="url(#mmGoldAcc)" />
            <path d="M 256,80 C 285,76 332,84 348,102 C 352,108 354,124 353,136" fill="none" stroke="url(#mmGoldAcc)" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="353" cy="138" rx="4.5" ry="3.5" fill="url(#mmGoldAcc)" />
            <path d="M 347,140 L 359,140 L 362,165 C 362,167 344,167 344,165 Z" fill="url(#mmGoldAcc)" />
          </g>

          {/* 6. Yellow Pencil */}
          <g id="pencil" transform="translate(340, 120)">
            <rect x="18" y="2" width="20" height="15" rx="5" fill="url(#mmEraser)" />
            <rect x="18" y="16" width="20" height="8" rx="1" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="0.5" />
            <path d="M 18,24 L 38,24 L 30,105 L 14,105 Z" fill="url(#mmPencilBody)" stroke="#a16207" strokeWidth="1" />
            <polygon points="14,105 30,105 20,126" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
            <polygon points="18,120 22,120 20,126" fill="#1e293b" />
          </g>

          {/* 7. Open Radiant Book */}
          <g id="openBook" transform="translate(0, 222)">
            <path d="M 124,56 C 180,26 235,26 256,48 C 277,26 332,26 388,56 C 350,68 285,60 256,76 C 227,60 162,68 124,56 Z" fill="#0369a1" opacity="0.9" />
            <path d="M 256,46 C 228,14 170,16 128,42 C 122,46 124,54 130,55 C 172,32 230,30 256,54 Z" fill="url(#mmPageGlow)" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M 256,54 C 230,26 172,28 134,54 C 130,58 132,64 138,65 C 175,44 230,42 256,62 Z" fill="#ffffff" stroke="#bae6fd" strokeWidth="1" />
            <path d="M 256,46 C 284,14 342,16 384,42 C 390,46 388,54 382,55 C 340,32 282,30 256,54 Z" fill="url(#mmPageGlow)" stroke="#38bdf8" strokeWidth="1.5" />
            <path d="M 256,54 C 282,26 340,28 378,54 C 382,58 380,64 374,65 C 337,44 282,42 256,62 Z" fill="#ffffff" stroke="#bae6fd" strokeWidth="1" />
            <path d="M 256,46 L 256,66" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
          </g>

          {/* 8. Mathmate Title Banner */}
          <g id="mathmateBanner" transform="translate(0, 276)">
            <rect x="28" y="2" width="456" height="96" rx="48" fill="url(#mmBannerBg)" stroke="#38bdf8" strokeWidth="3.5" />
            <rect x="34" y="8" width="444" height="44" rx="22" fill="#38bdf8" fillOpacity="0.12" />
            <text x="84" y="74" fill="url(#mmTextMath)" fontSize="68" fontWeight="900" fontFamily="'Fredoka', 'Montserrat', 'Arial Rounded MT Bold', sans-serif" fontStyle="italic" stroke="#021c40" strokeWidth="5" paintOrder="stroke fill" letterSpacing="-1">Math</text>
            <text x="264" y="74" fill="url(#mmTextMate)" fontSize="68" fontWeight="900" fontFamily="'Fredoka', 'Montserrat', 'Arial Rounded MT Bold', sans-serif" fontStyle="italic" stroke="#3b0f02" strokeWidth="5" paintOrder="stroke fill" letterSpacing="-1">mate</text>
          </g>

          {/* 9. "Learn • Practice • Grow" */}
          <g id="subBanner" transform="translate(0, 386)">
            <path d="M 104,18 C 114,8 126,10 126,20 C 116,24 104,22 104,18 Z" fill="#4ade80" />
            <text x="256" y="17" fill="#ffffff" fontSize="20" fontWeight="bold" fontFamily="sans-serif" fontStyle="italic" textAnchor="middle" letterSpacing="2">Learn • Practice • Grow</text>
            <path d="M 408,18 C 398,8 386,10 386,20 C 396,24 408,22 408,18 Z" fill="#4ade80" />
            <path d="M 70,30 Q 256,42 442,30" fill="none" stroke="url(#mmOuterRim)" strokeWidth="2.5" opacity="0.8" />
          </g>

          {/* 10. Bottom Badges: Book, Bulb, Chart, Cap + Formulas */}
          <g id="bottomBadges" transform="translate(0, 420)">
            <text x="126" y="24" fill="#7dd3fc" fontSize="12.5" fontWeight="bold" fontFamily="ui-monospace, monospace" textAnchor="end" opacity="0.9">π = 3.1416</text>
            <g transform="translate(150, 4)">
              <circle cx="21" cy="21" r="21" fill="#0284c7" stroke="#38bdf8" strokeWidth="2" />
              <path d="M 12,24 C 16,21 21,21 21,27 L 21,17 C 21,13 16,13 12,16 Z M 30,24 C 26,21 21,21 21,27 L 21,17 C 21,13 26,13 30,16 Z" fill="#ffffff" />
            </g>
            <g transform="translate(204, 4)">
              <circle cx="21" cy="21" r="21" fill="#16a34a" stroke="#4ade80" strokeWidth="2" />
              <path d="M 21,11 C 16,11 13,15 13,19 C 13,22 15,24 17,26 L 17,28 L 25,28 L 25,26 C 27,24 29,22 29,19 C 29,15 26,11 21,11 Z" fill="#ffffff" />
              <rect x="18" y="29" width="6" height="2.5" rx="1" fill="#ffffff" />
            </g>
            <g transform="translate(258, 4)">
              <circle cx="21" cy="21" r="21" fill="#ea580c" stroke="#fb923c" strokeWidth="2" />
              <rect x="12" y="24" width="4.5" height="7" rx="1" fill="#ffffff" />
              <rect x="19" y="19" width="4.5" height="12" rx="1" fill="#ffffff" />
              <rect x="26" y="14" width="4.5" height="17" rx="1" fill="#ffffff" />
              <path d="M 13,20 L 22,14 L 30,10 M 27,9 L 31,10 L 30,14" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g transform="translate(312, 4)">
              <circle cx="21" cy="21" r="21" fill="#9333ea" stroke="#c084fc" strokeWidth="2" />
              <polygon points="21,14 31,19 21,24 11,19" fill="#ffffff" />
              <path d="M 15,21 C 15,26 27,26 27,21" fill="#ffffff" />
              <path d="M 28,19 L 29,26" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            <text x="386" y="24" fill="#7dd3fc" fontSize="10" font-weight="bold" fontFamily="ui-monospace, monospace" opacity="0.9">x = -b±√(b²-4ac)/2a</text>
          </g>

          {/* Sparkles */}
          <circle cx="256" cy="488" r="4" fill="#ffffff" />
          <circle cx="395" cy="74" r="3" fill="#ffffff" />
        </svg>
      )}
    </div>
  );
};

export default MathmateLogo;
