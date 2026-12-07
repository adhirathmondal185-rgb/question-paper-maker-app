import React, { useState } from 'react';
import {
  Delete,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Sparkles,
  RotateCcw,
} from 'lucide-react';

export type KeyCategory = 'basic' | 'algebra' | 'trig' | 'calculus';

interface MathKeyboardProps {
  onInsert: (symbol: string, cursorOffset?: number) => void;
  onBackspace: () => void;
  onClear: () => void;
  onMoveCursor?: (direction: 'left' | 'right') => void;
  onSolve?: () => void;
  language: 'bn' | 'en';
}

export const MathKeyboard: React.FC<MathKeyboardProps> = ({
  onInsert,
  onBackspace,
  onClear,
  onMoveCursor,
  language,
}) => {
  const [activeCategory, setActiveCategory] = useState<KeyCategory>('basic');

  const handleKey = (text: string, offset = 0) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
    onInsert(text, offset);
  };

  const handleBs = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {}
    }
    onBackspace();
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-3 sm:p-4 shadow-2xl backdrop-blur-xl transition-all">
      {/* Category Tabs */}
      <div className="flex items-center justify-between gap-1.5 pb-2.5 mb-2.5 border-b border-slate-800/80 overflow-x-auto scrollbar-none">
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => setActiveCategory('basic')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
              activeCategory === 'basic'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800/80 text-slate-400 hover:text-white'
            }`}
          >
            {language === 'bn' ? '123 সাধারণ' : '123 Basic'}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('algebra')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
              activeCategory === 'algebra'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800/80 text-slate-400 hover:text-white'
            }`}
          >
            {language === 'bn' ? 'f(x) বীজগণিত' : 'f(x) Algebra'}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('trig')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
              activeCategory === 'trig'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800/80 text-slate-400 hover:text-white'
            }`}
          >
            {language === 'bn' ? 'sin ত্রিকোণমিতি' : 'sin/cos Trig'}
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('calculus')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
              activeCategory === 'calculus'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800/80 text-slate-400 hover:text-white'
            }`}
          >
            {language === 'bn' ? '∫dx ক্যালকুলাস' : '∫dx Calculus'}
          </button>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white text-xs font-semibold transition active:scale-95 flex items-center space-x-1 shrink-0"
          title={language === 'bn' ? 'সব মুছে ফেলুন' : 'Clear All'}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{language === 'bn' ? 'মুছুন' : 'Clear'}</span>
        </button>
      </div>

      {/* QUICK POWER BAR: direct real superscript without ^ symbol */}
      <div className="grid grid-cols-6 gap-1.5 mb-2">
        <button
          type="button"
          onClick={() => handleKey('²')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-mono"
        >
          x²
        </button>
        <button
          type="button"
          onClick={() => handleKey('³')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-mono"
        >
          x³
        </button>
        <button
          type="button"
          onClick={() => handleKey('ⁿ')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-mono"
        >
          xⁿ
        </button>
        <button
          type="button"
          onClick={() => handleKey('√()', 1)}
          className="h-10 rounded-xl bg-slate-800 hover:bg-purple-600 text-purple-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-serif"
        >
          √x
        </button>
        <button
          type="button"
          onClick={() => handleKey('/', 0)}
          className="h-10 rounded-xl bg-slate-800 hover:bg-emerald-600 text-emerald-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-mono"
        >
          a/b
        </button>
        <button
          type="button"
          onClick={() => handleKey('π')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-amber-600 text-amber-300 hover:text-white font-bold text-sm border border-slate-700/60 shadow-sm transition active:scale-95 flex items-center justify-center font-serif"
        >
          π
        </button>
      </div>

      {/* CATEGORY 1: BASIC KEYPAD */}
      {activeCategory === 'basic' && (
        <div className="grid grid-cols-5 gap-1.5">
          {/* Row 1 */}
          <button type="button" onClick={() => handleKey('7')} className="key-btn">7</button>
          <button type="button" onClick={() => handleKey('8')} className="key-btn">8</button>
          <button type="button" onClick={() => handleKey('9')} className="key-btn">9</button>
          <button type="button" onClick={() => handleKey(' ÷ ')} className="key-op-btn">÷</button>
          <button type="button" onClick={() => handleKey(' ( ) ', 2)} className="key-op-btn">( )</button>

          {/* Row 2 */}
          <button type="button" onClick={() => handleKey('4')} className="key-btn">4</button>
          <button type="button" onClick={() => handleKey('5')} className="key-btn">5</button>
          <button type="button" onClick={() => handleKey('6')} className="key-btn">6</button>
          <button type="button" onClick={() => handleKey(' × ')} className="key-op-btn">×</button>
          <button type="button" onClick={() => handleKey('x')} className="key-var-btn">x</button>

          {/* Row 3 */}
          <button type="button" onClick={() => handleKey('1')} className="key-btn">1</button>
          <button type="button" onClick={() => handleKey('2')} className="key-btn">2</button>
          <button type="button" onClick={() => handleKey('3')} className="key-btn">3</button>
          <button type="button" onClick={() => handleKey(' - ')} className="key-op-btn">−</button>
          <button type="button" onClick={() => handleKey('y')} className="key-var-btn">y</button>

          {/* Row 4 */}
          <button type="button" onClick={() => handleKey('0')} className="key-btn">0</button>
          <button type="button" onClick={() => handleKey('.')} className="key-btn">.</button>
          <button type="button" onClick={() => handleKey(' = ')} className="key-op-btn">=</button>
          <button type="button" onClick={() => handleKey(' + ')} className="key-op-btn">+</button>
          <button type="button" onClick={() => handleKey('%')} className="key-op-btn">%</button>
        </div>
      )}

      {/* CATEGORY 2: ALGEBRA KEYPAD */}
      {activeCategory === 'algebra' && (
        <div className="grid grid-cols-5 gap-1.5">
          <button type="button" onClick={() => handleKey('x')} className="key-var-btn">x</button>
          <button type="button" onClick={() => handleKey('y')} className="key-var-btn">y</button>
          <button type="button" onClick={() => handleKey('z')} className="key-var-btn">z</button>
          <button type="button" onClick={() => handleKey('a')} className="key-var-btn">a</button>
          <button type="button" onClick={() => handleKey('b')} className="key-var-btn">b</button>

          <button type="button" onClick={() => handleKey('m')} className="key-var-btn">m</button>
          <button type="button" onClick={() => handleKey('n')} className="key-var-btn">n</button>
          <button type="button" onClick={() => handleKey(' < ')} className="key-op-btn">&lt;</button>
          <button type="button" onClick={() => handleKey(' > ')} className="key-op-btn">&gt;</button>
          <button type="button" onClick={() => handleKey(' ≠ ')} className="key-op-btn">≠</button>

          <button type="button" onClick={() => handleKey(' ≤ ')} className="key-op-btn">≤</button>
          <button type="button" onClick={() => handleKey(' ≥ ')} className="key-op-btn">≥</button>
          <button type="button" onClick={() => handleKey('|', 0)} className="key-op-btn">|x|</button>
          <button type="button" onClick={() => handleKey('[', 0)} className="key-op-btn">[ ]</button>
          <button type="button" onClick={() => handleKey('±')} className="key-op-btn">±</button>
        </div>
      )}

      {/* CATEGORY 3: TRIGONOMETRY KEYPAD */}
      {activeCategory === 'trig' && (
        <div className="grid grid-cols-4 gap-1.5">
          <button type="button" onClick={() => handleKey('sin ')} className="key-fn-btn">sin</button>
          <button type="button" onClick={() => handleKey('cos ')} className="key-fn-btn">cos</button>
          <button type="button" onClick={() => handleKey('tan ')} className="key-fn-btn">tan</button>
          <button type="button" onClick={() => handleKey('θ')} className="key-var-btn">θ</button>

          <button type="button" onClick={() => handleKey('cot ')} className="key-fn-btn">cot</button>
          <button type="button" onClick={() => handleKey('sec ')} className="key-fn-btn">sec</button>
          <button type="button" onClick={() => handleKey('csc ')} className="key-fn-btn">csc</button>
          <button type="button" onClick={() => handleKey('°')} className="key-op-btn">°</button>

          <button type="button" onClick={() => handleKey('sin⁻¹(')} className="key-fn-btn">sin⁻¹</button>
          <button type="button" onClick={() => handleKey('cos⁻¹(')} className="key-fn-btn">cos⁻¹</button>
          <button type="button" onClick={() => handleKey('tan⁻¹(')} className="key-fn-btn">tan⁻¹</button>
          <button type="button" onClick={() => handleKey(' rad')} className="key-op-btn">rad</button>
        </div>
      )}

      {/* CATEGORY 4: CALCULUS KEYPAD */}
      {activeCategory === 'calculus' && (
        <div className="grid grid-cols-4 gap-1.5">
          <button type="button" onClick={() => handleKey('d/dx ')} className="key-fn-btn">d/dx</button>
          <button type="button" onClick={() => handleKey('∫ ')} className="key-fn-btn">∫ dx</button>
          <button type="button" onClick={() => handleKey('lim ')} className="key-fn-btn">lim</button>
          <button type="button" onClick={() => handleKey('∞')} className="key-var-btn">∞</button>

          <button type="button" onClick={() => handleKey('ln(')} className="key-fn-btn">ln</button>
          <button type="button" onClick={() => handleKey('log(')} className="key-fn-btn">log</button>
          <button type="button" onClick={() => handleKey('e')} className="key-var-btn">e</button>
          <button type="button" onClick={() => handleKey('∑')} className="key-fn-btn">∑</button>
        </div>
      )}

      {/* BOTTOM CONTROLS: Cursor Left, Cursor Right, Backspace */}
      <div className="grid grid-cols-3 gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
        <button
          type="button"
          onClick={() => onMoveCursor && onMoveCursor('left')}
          className="h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
          title="Move Left"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onMoveCursor && onMoveCursor('right')}
          className="h-10 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition active:scale-95"
          title="Move Right"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleBs}
          className="h-10 rounded-xl bg-rose-950/40 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 flex items-center justify-center transition active:scale-95"
          title="Backspace"
        >
          <Delete className="w-4 h-4" />
        </button>
      </div>

      <style>{`
        .key-btn {
          height: 42px;
          border-radius: 12px;
          background: #1e293b;
          color: #f8fafc;
          font-weight: 700;
          font-size: 15px;
          border: 1px solid rgba(51, 65, 85, 0.7);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        }
        .key-btn:active {
          transform: scale(0.94);
          background: #334155;
        }
        .key-op-btn {
          height: 42px;
          border-radius: 12px;
          background: #0f172a;
          color: #818cf8;
          font-weight: 700;
          font-size: 16px;
          border: 1px solid rgba(99, 102, 241, 0.3);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        }
        .key-op-btn:active {
          transform: scale(0.94);
          background: #4f46e5;
          color: #ffffff;
        }
        .key-var-btn {
          height: 42px;
          border-radius: 12px;
          background: #0f172a;
          color: #38bdf8;
          font-family: serif;
          font-style: italic;
          font-weight: 700;
          font-size: 16px;
          border: 1px solid rgba(56, 189, 248, 0.3);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        }
        .key-var-btn:active {
          transform: scale(0.94);
          background: #0284c7;
          color: #ffffff;
        }
        .key-fn-btn {
          height: 42px;
          border-radius: 12px;
          background: #0f172a;
          color: #c084fc;
          font-weight: 700;
          font-size: 13px;
          border: 1px solid rgba(192, 132, 252, 0.3);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        }
        .key-fn-btn:active {
          transform: scale(0.94);
          background: #9333ea;
          color: #ffffff;
        }
      `}</style>
    </div>
  );
};
