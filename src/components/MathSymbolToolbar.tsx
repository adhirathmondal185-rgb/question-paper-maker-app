import React, { useState } from 'react';

export const MATH_SYMBOL_CATEGORIES = [
  {
    label: 'Basic',
    symbols: ['×', '÷', '±', '−', '√()', '√', '∛', '(a)/(b)', '∞', '%', '≠', '≈'],
  },
  {
    label: 'Power',
    symbols: ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', 'ⁿ', '₀', '₁', '₂', '₃', 'ₓ'],
  },
  {
    label: 'Compare',
    symbols: ['=', '<', '>', '≤', '≥', '≡', '∝', '≪', '≫'],
  },
  {
    label: 'Fraction',
    symbols: ['(a)/(b)', '1/x', '½', '⅓', '⅔', '¼', '¾', '⅕', '⅛', '⅜', '⅝', '⅞'],
  },
  {
    label: 'Greek',
    symbols: ['π', 'θ', 'α', 'β', 'γ', 'δ', 'Δ', 'Σ', 'Ω', 'λ', 'μ', 'ρ', 'σ', 'φ'],
  },
  {
    label: 'Geometry',
    symbols: ['°', '∠', '⊥', '∥', '△', '□', '○', '⊙', '≅', '~'],
  },
  {
    label: 'Sets',
    symbols: ['∈', '∉', '⊂', '⊃', '∪', '∩', '∅', '∀', '∃'],
  },
  {
    label: 'Arrows',
    symbols: ['→', '←', '↑', '↓', '↔', '⇒', '⇐', '⇔', '∴', '∵'],
  },
];

interface MathSymbolToolbarProps {
  onInsert: (symbol: string) => void;
}

export const MathSymbolToolbar: React.FC<MathSymbolToolbarProps> = ({ onInsert }) => {
  const [activeCategory, setActiveCategory] = useState('Basic');

  const currentCategory =
    MATH_SYMBOL_CATEGORIES.find((c) => c.label === activeCategory) ||
    MATH_SYMBOL_CATEGORIES[0];

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500">
          Symbols Toolbar — Tap to insert into question
        </span>
        <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 scrollbar-none">
          {MATH_SYMBOL_CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => setActiveCategory(cat.label)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                activeCategory === cat.label
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Symbol chips */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {currentCategory.symbols.map((sym, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onInsert(sym)}
            className="min-w-8 px-2 h-8 rounded-lg bg-white hover:bg-blue-50 hover:border-blue-400 border border-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center transition active:scale-95 shadow-2xs"
            title={`Insert ${sym}`}
          >
            {sym}
          </button>
        ))}
      </div>
    </div>
  );
};
