import React from 'react';

interface PaperMakerLogoProps {
  className?: string;
  size?: number | string;
}

export const PaperMakerLogo: React.FC<PaperMakerLogoProps> = ({
  className = 'w-10 h-10',
  size = 40,
}) => {
  const dimension = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      style={{ width: dimension, height: dimension }}
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md select-none"
      >
        <defs>
          {/* Background Badge Gradient */}
          <linearGradient id="qpmBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0F2942" />
            <stop offset="55%" stopColor="#163A5F" />
            <stop offset="100%" stopColor="#1E4E79" />
          </linearGradient>

          {/* Paper Sheet Gradient */}
          <linearGradient id="qpmPaperGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>

          {/* Paper Fold Gradient */}
          <linearGradient id="qpmFoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>

          {/* Gold Accent for Pen & Seal */}
          <linearGradient id="qpmGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* 1. Squircle Badge Container */}
        <rect
          x="6"
          y="6"
          width="108"
          height="108"
          rx="26"
          fill="url(#qpmBgGrad)"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeOpacity="0.45"
        />

        {/* 2. Ambient Light Overlay */}
        <circle cx="34" cy="30" r="38" fill="#ffffff" fillOpacity="0.08" />

        {/* 3. Shadowed Background Document */}
        <rect
          x="38"
          y="22"
          width="50"
          height="66"
          rx="6"
          fill="#091B2D"
          fillOpacity="0.5"
        />

        {/* 4. Main White Exam Question Paper */}
        <g id="mainPaper">
          {/* Paper Body with top-right fold cutout */}
          <path
            d="M 30 26 C 30 22.68 32.68 20 36 20 L 68 20 L 86 38 L 86 90 C 86 93.31 83.31 96 80 96 L 36 96 C 32.68 96 30 93.31 30 90 Z"
            fill="url(#qpmPaperGrad)"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />

          {/* Top-Right Folded Corner */}
          <path
            d="M 68 20 L 68 34 C 68 36.2 69.8 38 72 38 L 86 38 Z"
            fill="url(#qpmFoldGrad)"
          />

          {/* Exam Header Band */}
          <rect x="38" y="30" width="24" height="4" rx="2" fill="#0F2942" />

          {/* Exam Question Lines */}
          {/* Question 1 with check/bullet */}
          <circle cx="41" cy="46" r="2.5" fill="#d97706" />
          <rect x="47" y="44" width="30" height="3" rx="1.5" fill="#475569" />
          <rect x="47" y="50" width="22" height="2.5" rx="1.25" fill="#94a3b8" />

          {/* Question 2 with check/bullet */}
          <circle cx="41" cy="62" r="2.5" fill="#d97706" />
          <rect x="47" y="60" width="28" height="3" rx="1.5" fill="#475569" />
          <rect x="47" y="66" width="18" height="2.5" rx="1.25" fill="#94a3b8" />

          {/* Question 3 with check/bullet */}
          <circle cx="41" cy="78" r="2.5" fill="#d97706" />
          <rect x="47" y="76" width="24" height="3" rx="1.5" fill="#475569" />

          {/* Academic Stamp / Verified Seal */}
          <circle cx="74" cy="80" r="7" fill="url(#qpmGoldGrad)" />
          <circle cx="74" cy="80" r="5" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="1.5 1.5" />
          <path d="M 71 80 L 73 82 L 77 78" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 5. Golden Stylized Exam Pen Writing on Paper */}
        <g id="pen" transform="translate(64, 46) rotate(24)">
          {/* Pen Barrel */}
          <rect x="0" y="0" width="8" height="34" rx="3" fill="url(#qpmGoldGrad)" stroke="#b45309" strokeWidth="0.8" />
          {/* Pen Grip */}
          <rect x="0" y="24" width="8" height="8" fill="#1e293b" />
          {/* Pen Tip Nib */}
          <polygon points="0,32 8,32 4,40" fill="#f8fafc" stroke="#64748b" strokeWidth="0.8" />
          <polygon points="2,38 6,38 4,41" fill="#0f172a" />
        </g>
      </svg>
    </div>
  );
};

export default PaperMakerLogo;
