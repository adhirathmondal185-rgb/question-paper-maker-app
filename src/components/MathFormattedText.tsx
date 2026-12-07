import React from 'react';

interface MathFormattedTextProps {
  text: string;
  className?: string;
}

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
  '⁼': '=',
  '⁽': '(',
  '⁾': ')',
  'ⁿ': 'n',
  'ⁱ': 'i',
  'ˣ': 'x',
  'ʸ': 'y',
  'ᵃ': 'a',
  'ᵇ': 'b',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '-',
  '₌': '=',
  '₍': '(',
  '₎': ')',
  'ₐ': 'a',
  'ₑ': 'e',
  'ₒ': 'o',
  'ₓ': 'x',
  'ᵢ': 'i',
  'ⱼ': 'j',
};

const VULGAR_FRACTIONS: Record<string, string> = {
  '½': '(1)/(2)',
  '⅓': '(1)/(3)',
  '⅔': '(2)/(3)',
  '¼': '(1)/(4)',
  '¾': '(3)/(4)',
  '⅕': '(1)/(5)',
  '⅖': '(2)/(5)',
  '⅗': '(3)/(5)',
  '⅘': '(4)/(5)',
  '⅙': '(1)/(6)',
  '⅚': '(5)/(6)',
  '⅛': '(1)/(8)',
  '⅜': '(3)/(8)',
  '⅝': '(5)/(8)',
  '⅞': '(7)/(8)',
};

/**
 * Forward balanced delimiter reader: given openIdx where str[openIdx] === openChar,
 * finds the matching closeChar and returns the inner content and closing index.
 */
function readBalancedGroup(
  str: string,
  openIdx: number,
  openChar: string,
  closeChar: string
): { content: string; endIdx: number } | null {
  if (openIdx < 0 || openIdx >= str.length || str[openIdx] !== openChar) return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === openChar) depth++;
    else if (str[i] === closeChar) {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

/**
 * Backward balanced delimiter reader: given closeIdx where str[closeIdx] === closeChar,
 * finds the matching openChar and returns the inner content and opening index.
 */
function readBalancedGroupBackward(
  str: string,
  closeIdx: number,
  openChar: string,
  closeChar: string
): { content: string; startIdx: number } | null {
  if (closeIdx < 0 || closeIdx >= str.length || str[closeIdx] !== closeChar) return null;
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    if (str[i] === closeChar) depth++;
    else if (str[i] === openChar) {
      depth--;
      if (depth === 0) {
        return { content: str.slice(i + 1, closeIdx), startIdx: i };
      }
    }
  }
  return null;
}

/**
 * Strips redundant outer parentheses around a numerator or denominator if and only if
 * the opening '(' at index 0 matches the closing ')' at the very end of the string.
 * e.g. "(3x + 1)" -> "3x + 1", "(4x^{2})" -> "4x^{2}", "(2^{3} × 3^{9})" -> "2^{3} × 3^{9}"
 * while "(m - 2)^{2}" or "(a + b)(a - b)" keep their parentheses!
 */
function unwrapOuterParens(expr: string): string {
  let current = expr.trim();
  while (current.startsWith('(') && current.endsWith(')')) {
    const matched = readBalancedGroup(current, 0, '(', ')');
    if (matched && matched.endIdx === current.length - 1) {
      current = matched.content.trim();
    } else {
      break;
    }
  }
  return current;
}

/**
 * Converts LaTeX \frac{A}{B} and \sqrt[N]{A} / \sqrt{A} with arbitrary nested braces
 * into canonical inline math notation before fraction/radical AST parsing.
 */
function replaceLatexConstructs(input: string): string {
  let result = '';
  let i = 0;

  while (i < input.length) {
    // Match \frac{...}{...}, \dfrac{...}{...}, \tfrac{...}{...}
    const fracMatch = input.slice(i).match(/^\\[dt]?frac\s*\{/);
    if (fracMatch) {
      const firstBraceIdx = i + fracMatch[0].length - 1;
      const numGroup = readBalancedGroup(input, firstBraceIdx, '{', '}');
      if (numGroup) {
        let nextIdx = numGroup.endIdx + 1;
        while (nextIdx < input.length && input[nextIdx] === ' ') nextIdx++;
        if (nextIdx < input.length && input[nextIdx] === '{') {
          const denomGroup = readBalancedGroup(input, nextIdx, '{', '}');
          if (denomGroup) {
            const prevChar = result.length > 0 ? result[result.length - 1] : '';
            const needsSpace = /[0-9\u09E6-\u09EF]/.test(prevChar);
            result += `${needsSpace ? ' ' : ''}(${numGroup.content.trim()})/(${denomGroup.content.trim()})`;
            i = denomGroup.endIdx + 1;
            continue;
          }
        }
      }
    }

    // Match \sqrt[n]{...} or \sqrt{...}
    const sqrtIdxMatch = input.slice(i).match(/^\\sqrt\s*\[([^\]]+)\]\s*\{/);
    if (sqrtIdxMatch) {
      const rootIndex = sqrtIdxMatch[1].trim();
      const braceIdx = i + sqrtIdxMatch[0].length - 1;
      const radGroup = readBalancedGroup(input, braceIdx, '{', '}');
      if (radGroup) {
        result += `⟦ROOT:${rootIndex}⟧√(${radGroup.content.trim()})`;
        i = radGroup.endIdx + 1;
        continue;
      }
    }

    const sqrtMatch = input.slice(i).match(/^\\sqrt\s*\{/);
    if (sqrtMatch) {
      const braceIdx = i + sqrtMatch[0].length - 1;
      const radGroup = readBalancedGroup(input, braceIdx, '{', '}');
      if (radGroup) {
        result += `√(${radGroup.content.trim()})`;
        i = radGroup.endIdx + 1;
        continue;
      }
    }

    result += input[i];
    i++;
  }

  return result;
}

/**
 * Normalizes Unicode superscripts, subscripts, vulgar fractions, and LaTeX macros.
 */
function normalizeMathInput(text: string): string {
  if (!text) return '';

  let s = text;

  // 1. Replace paired inline $...$ delimiters if present
  s = s.replace(/\$([^$\n]+)\$/g, '$1');

  // 2. Replace Unicode vulgar fractions (½, ¾, etc.)
  s = s.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (m) => {
    return VULGAR_FRACTIONS[m] || m;
  });

  // 3. Normalize Unicode superscripts into ^{...}
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱˣʸᵃᵇ]+/g, (match) => {
    const mapped = match
      .split('')
      .map((ch) => SUPERSCRIPT_MAP[ch] || ch)
      .join('');
    return `^{${mapped}}`;
  });

  // 4. Normalize Unicode subscripts into _{...}
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓᵢⱼ]+/g, (match) => {
    const mapped = match
      .split('')
      .map((ch) => SUBSCRIPT_MAP[ch] || ch)
      .join('');
    return `_{${mapped}}`;
  });

  // 5. Replace LaTeX math symbol commands
  s = s
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\(?:le|leq)\b/g, '≤')
    .replace(/\\(?:ge|geq)\b/g, '≥')
    .replace(/\\(?:ne|neq)\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\angle\b/g, '∠')
    .replace(/\\triangle\b/g, '△')
    .replace(/\\perp\b/g, '⊥')
    .replace(/\\parallel\b/g, '∥')
    .replace(/\\therefore\b/g, '∴')
    .replace(/\\because\b/g, '∵')
    .replace(/\\(?:degree|circ)\b/g, '°')
    .replace(/\^\{\\circ\}/g, '°')
    .replace(/\^\{°\}/g, '°')
    .replace(/\\left\s*\(/g, '(')
    .replace(/\\right\s*\)/g, ')')
    .replace(/\\left\s*\[/g, '[')
    .replace(/\\right\s*\]/g, ']');

  // 6. Replace balanced \frac{...}{...} and \sqrt{...}
  s = replaceLatexConstructs(s);

  // 7. Convert bare \sqrt (without braces) to √
  s = s.replace(/\\sqrt\b/g, '√');

  // 8. Convert cube root ∛ and fourth root ∜
  s = s.replace(/∛/g, '⟦ROOT:3⟧√').replace(/∜/g, '⟦ROOT:4⟧√');

  // 9. Normalize parenthesized caret exponents like x^(2n+1) into ^{...}
  s = s.replace(/\^\(([^)]+)\)/g, '^{$1}');

  // 10. Normalize bare caret exponents ^2, ^n, ^-2 into ^{...} without consuming following base variables (e.g. 4a^2b^2c^2 -> 4a^{2}b^{2}c^{2})
  s = s.replace(/\^([+-]?[0-9\u09E6-\u09EF]+|[a-zA-Z])/g, '^{$1}');

  // 11. Auto-repair any merged algebraic powers such as 4a^{2b2c2} -> 4a^{2}b^{2}c^{2} or 4x^{2y2} -> 4x^{2}y^{2}
  s = s.replace(/\^\{([0-9\u09E6-\u09EF]+)((?:[a-zA-Z][0-9\u09E6-\u09EF]+)+)\}/g, (_m, firstExp, rest) => {
    const expanded = rest.replace(/([a-zA-Z])([0-9\u09E6-\u09EF]+)/g, '$1^{$2}');
    return `^{${firstExp}}${expanded}`;
  });
  s = s.replace(/\^\{([0-9\u09E6-\u09EF]+)([a-zA-Z])\}\s*(?=\^\{)/g, '^{$1}$2');

  // 12. Normalize single underscore subscripts like x_1, a_n (ignoring fill-in-the-blank ___ lines!)
  s = s.replace(/([0-9a-zA-Z\u09E6-\u09EF\)])_([0-9a-zA-Z\u09E6-\u09EF]+)(?!_)/g, '$1_{$2}');

  return s;
}

/**
 * Checks if a character is a valid atomic math character (digit, Bengali digit, variable, Greek, etc.)
 */
function isMathAtomChar(ch: string): boolean {
  return /[0-9a-zA-Z\u09E6-\u09EFπθαβγδΔ°]/.test(ch);
}

/**
 * Scans backward from slashIdx to find the complete numerator expression of an inline '/' fraction.
 * Supports:
 * - Simple numbers/variables: 1/x, 3/10, ১/২
 * - Variables with powers: x^{2}/4, a^{2}/b^{2}
 * - Parenthesized algebraic expressions: (3x + 1)/16, (2^{3} × 3^{9}) / (3^{6} × 6^{3}), (x + 1)^{2}/4
 * - Square roots: √3/2, √(x + 1)/2
 */
function scanLeftMathOperand(
  str: string,
  slashIdx: number
): { start: number; end: number; raw: string; hadSpace: boolean } | null {
  let end = slashIdx;
  while (end > 0 && str[end - 1] === ' ') end--;
  const hadSpace = end < slashIdx;
  if (end === 0) return null;

  let i = end;
  while (i > 0) {
    const prev = str[i - 1];

    // 1. Exponent or subscript block: ^{...} or _{...}
    if (prev === '}') {
      const group = readBalancedGroupBackward(str, i - 1, '{', '}');
      if (group && group.startIdx > 0 && (str[group.startIdx - 1] === '^' || str[group.startIdx - 1] === '_')) {
        i = group.startIdx - 1;
        continue;
      }
      break;
    }

    // 2. Parenthesized group: (...)
    if (prev === ')') {
      const group = readBalancedGroupBackward(str, i - 1, '(', ')');
      if (group) {
        i = group.startIdx;
        // If preceded immediately by √ or ⟦ROOT:n⟧√, continue to include the radical
        continue;
      }
      break;
    }

    // 3. Root index token ⟦ROOT:n⟧ before √
    if (prev === '⟧') {
      const openMarker = str.lastIndexOf('⟦ROOT:', i - 1);
      if (openMarker !== -1 && openMarker < i) {
        i = openMarker;
        continue;
      }
      break;
    }

    // 4. Radical sign √
    if (prev === '√') {
      i--;
      continue;
    }

    // 5. Decimal point inside a number (e.g. 32.49)
    if (prev === '.' && i - 2 >= 0 && /[0-9\u09E6-\u09EF]/.test(str[i - 2])) {
      i--;
      continue;
    }

    // 6. Standard math atom (digit, Bengali digit, English variable, Greek symbol)
    if (isMathAtomChar(prev)) {
      i--;
      continue;
    }

    break;
  }

  if (i === end) return null;
  return {
    start: i,
    end,
    raw: str.slice(i, end),
    hadSpace,
  };
}

/**
 * Scans forward from slashIdx + 1 to find the complete denominator expression of an inline '/' fraction.
 * Supports:
 * - Simple numbers/variables: 1/x, 3/10
 * - Variables with powers: 1/x^{2}, 1/a^{2}
 * - Parenthesized expressions with or without powers: 1/(4x^{2}), 1/(m - 2), 1/(m - 2)^{2}, (2^{3} × 3^{9}) / (3^{6} × 6^{3})
 * - Square roots: 1/√2, 1/√(x + 1)
 */
function scanRightMathOperand(
  str: string,
  slashIdx: number
): { start: number; end: number; raw: string; hadSpace: boolean } | null {
  let start = slashIdx + 1;
  while (start < str.length && str[start] === ' ') start++;
  const hadSpace = start > slashIdx + 1;
  if (start >= str.length) return null;

  let i = start;
  while (i < str.length) {
    const ch = str[i];

    // 1. Parenthesized group at start of denominator or immediately after √ or function/paren
    if (ch === '(') {
      if (i === start || str[i - 1] === '√' || str[i - 1] === ')') {
        const group = readBalancedGroup(str, i, '(', ')');
        if (group) {
          i = group.endIdx + 1;
          continue;
        }
      }
      break;
    }

    // 2. Exponent or subscript block: ^{...} or _{...}
    if ((ch === '^' || ch === '_') && i + 1 < str.length && str[i + 1] === '{') {
      const group = readBalancedGroup(str, i + 1, '{', '}');
      if (group) {
        i = group.endIdx + 1;
        continue;
      }
      break;
    }

    // 3. Root index marker ⟦ROOT:n⟧√
    if (ch === '⟦' && str.slice(i).startsWith('⟦ROOT:')) {
      const closeMarker = str.indexOf('⟧', i);
      if (closeMarker !== -1) {
        i = closeMarker + 1;
        continue;
      }
      break;
    }

    // 4. Radical sign √ (allow optional space right after √)
    if (ch === '√') {
      i++;
      while (i < str.length && str[i] === ' ') i++;
      continue;
    }

    // 5. Decimal point inside a number (must be followed by a digit, never consume trailing sentence period)
    if (ch === '.' && i + 1 < str.length && /[0-9\u09E6-\u09EF]/.test(str[i + 1])) {
      i++;
      continue;
    }

    // 6. Standard math atom (digit, Bengali digit, English variable, Greek symbol)
    if (isMathAtomChar(ch)) {
      i++;
      continue;
    }

    break;
  }

  if (i === start) return null;
  return {
    start,
    end: i,
    raw: str.slice(start, i),
    hadSpace,
  };
}

/**
 * Checks if a slash at slashIdx is enclosed directly inside a √(...) radical group,
 * so that e.g. √(16/25) first renders the outer radical and then renders 16/25 as a fraction inside it.
 */
function isSlashInsideRadicalParens(str: string, slashIdx: number): boolean {
  let depth = 0;
  for (let i = slashIdx - 1; i >= 0; i--) {
    if (str[i] === ')') depth++;
    else if (str[i] === '(') {
      if (depth > 0) {
        depth--;
      } else {
        // Found an enclosing unmatched '(' at index i
        let k = i - 1;
        while (k >= 0 && str[k] === ' ') k--;
        if (k >= 0 && str[k] === '√') {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Validates that a candidate (left / right) around '/' is a genuine mathematical fraction
 * and not a date (12/05/2026), URL (https://), page number (পাতা ১ / ৪), or English prose slash (True/False).
 */
function isValidMathFraction(
  str: string,
  slashIdx: number,
  left: { start: number; end: number; raw: string; hadSpace: boolean },
  right: { start: number; end: number; raw: string; hadSpace: boolean }
): boolean {
  // 1. Reject double slashes '//' or ':/' orchained date slashes '12/05/2026'
  if (left.start > 0 && (str[left.start - 1] === '/' || str[left.start - 1] === ':')) {
    return false;
  }
  if (right.end < str.length && str[right.end] === '/') {
    return false;
  }

  // 2. Reject page number indicators like "পাতা ১ / ৪" or "Page 1 / 4"
  const prefixBeforeLeft = str.slice(Math.max(0, left.start - 12), left.start);
  if (/(?:পাতা|পেজ|page)\s*$/i.test(prefixBeforeLeft)) {
    return false;
  }

  const cleanNum = unwrapOuterParens(left.raw);
  const cleanDenom = unwrapOuterParens(right.raw);
  if (!cleanNum || !cleanDenom) return false;

  // 3. Reject single Bengali letter labels like (ক)/(খ)
  if (/^[\u0980-\u09DF]$/.test(cleanNum) || /^[\u0980-\u09DF]$/.test(cleanDenom)) {
    return false;
  }

  // 4. Reject English prose word pairs like "True/False", "and/or", "yes/no" (3+ pure letters on both sides)
  if (/^[a-zA-Z]{3,}$/.test(cleanNum) && /^[a-zA-Z]{3,}$/.test(cleanDenom)) {
    return false;
  }

  // 5. If there were spaces around '/', ensure at least one side is parenthesized or contains numbers/powers/roots/operators
  if (left.hadSpace || right.hadSpace) {
    const hasMathStructure =
      left.raw.startsWith('(') ||
      right.raw.startsWith('(') ||
      /[0-9\u09E6-\u09EF^_√×÷+\-]/.test(left.raw) ||
      /[0-9\u09E6-\u09EF^_√×÷+\-]/.test(right.raw);
    if (!hasMathStructure) return false;
  }

  return true;
}

/**
 * Render a mathematically centered vertical stacked fraction (লব উপরে, হর নিচে).
 * Recursively formats powers, roots, and sub-expressions inside both numerator and denominator.
 */
function renderFraction(num: string, denom: string, key: string, depth: number): React.ReactNode {
  const numHasSup = /\^/.test(num);
  const denomHasSup = /\^/.test(denom);

  return (
    <span
      key={key}
      className="inline-fraction"
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        textAlign: 'center',
        lineHeight: 1,
        padding: '0 2px',
        margin: '0 2px',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        className={`fraction-num${numHasSup ? ' fraction-num-sup' : ''}`}
        style={{
          display: 'block',
          fontSize: '0.84em',
          lineHeight: numHasSup ? 1.25 : 1.15,
          borderBottom: '1.3px solid currentColor',
          padding: numHasSup ? '4px 3px 2.5px 3px' : '1px 3px 2px 3px',
          textAlign: 'center',
          fontWeight: 'inherit',
        }}
      >
        {renderMathExpression(num, depth + 1, `${key}-n`)}
      </span>
      <span
        className={`fraction-denom${denomHasSup ? ' fraction-denom-sup' : ''}`}
        style={{
          display: 'block',
          fontSize: '0.84em',
          lineHeight: denomHasSup ? 1.3 : 1.15,
          padding: denomHasSup ? '6px 3px 1.5px 3px' : '2.5px 3px 1px 3px',
          textAlign: 'center',
          fontWeight: 'inherit',
        }}
      >
        {renderMathExpression(denom, depth + 1, `${key}-d`)}
      </span>
    </span>
  );
}

/**
 * Render a textbook-grade mathematical radical (√) with a full-height vector radical hook
 * and a continuous horizontal top bar (vinculum) extending over the entire radicand.
 */
function renderRadical(
  radicand: string,
  rootIndex: string | undefined,
  key: string,
  depth: number
): React.ReactNode {
  const radHasSup = /\^/.test(radicand);
  return (
    <span
      key={key}
      className="math-radical"
      style={{
        display: 'inline-flex',
        alignItems: 'stretch',
        verticalAlign: 'middle',
        lineHeight: 1.15,
        margin: '0 2px',
        paddingTop: '1px',
        paddingBottom: '1px',
        whiteSpace: 'nowrap',
      }}
    >
      {rootIndex ? (
        <sup
          className="math-root-index"
          style={{
            fontSize: '0.65em',
            fontWeight: 700,
            lineHeight: 1,
            marginRight: '-2px',
            marginTop: '1px',
            alignSelf: 'flex-start',
          }}
        >
          {rootIndex}
        </sup>
      ) : null}
      <svg
        className="math-radical-symbol"
        width="11"
        height="19"
        viewBox="0 0 11 20"
        preserveAspectRatio="none"
        style={{
          width: '0.64em',
          minWidth: '8px',
          minHeight: '1.18em',
          height: 'auto',
          display: 'block',
          overflow: 'visible',
          flexShrink: 0,
          marginRight: '-0.6px',
        }}
      >
        <path
          d="M 0.6 11.8 L 3.1 9.6 L 6.0 18.4 L 10.3 0.75 L 11 0.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span
        className="math-radicand"
        style={{
          display: 'inline-block',
          borderTop: '1.45px solid currentColor',
          padding: radHasSup ? '4.5px 3px 0 2px' : '2px 3px 0 2px',
          lineHeight: radHasSup ? 1.25 : 1.15,
        }}
      >
        {renderMathExpression(radicand, depth + 1, `${key}-r`)}
      </span>
    </span>
  );
}

/**
 * Renders radicals (√), superscripts (^{...}), and subscripts (_{...}) in a segment
 * after top-level fractions have been partitioned.
 */
function renderRadicalsAndScripts(str: string, depth: number, keyPrefix: string): React.ReactNode[] {
  if (!str) return [];
  const nodes: React.ReactNode[] = [];
  let buffer = '';
  let i = 0;

  const flushBuffer = (idx: number) => {
    if (buffer) {
      nodes.push(buffer);
      buffer = '';
    }
  };

  while (i < str.length) {
    // 1. Check for optional root index ⟦ROOT:n⟧ followed by √, or standalone √
    let rootIndex: string | undefined;
    let sqrtPos = -1;

    if (str[i] === '⟦' && str.slice(i).startsWith('⟦ROOT:')) {
      const closeMarker = str.indexOf('⟧', i);
      if (closeMarker !== -1 && closeMarker + 1 < str.length && str[closeMarker + 1] === '√') {
        rootIndex = str.slice(i + 6, closeMarker);
        sqrtPos = closeMarker + 1;
      }
    } else if (str[i] === '√') {
      sqrtPos = i;
    }

    if (sqrtPos !== -1) {
      let rStart = sqrtPos + 1;
      while (rStart < str.length && str[rStart] === ' ') rStart++;

      if (rStart < str.length && str[rStart] === '(') {
        const group = readBalancedGroup(str, rStart, '(', ')');
        if (group && group.content.trim().length > 0) {
          flushBuffer(i);
          nodes.push(renderRadical(group.content.trim(), rootIndex, `${keyPrefix}-sqrt-${i}`, depth));
          i = group.endIdx + 1;
          continue;
        }
      } else if (rStart < str.length) {
        // Scan contiguous math expression after √ (e.g. √32.49, √169, √2x^{2}, √১২.২৫)
        let rEnd = rStart;
        while (rEnd < str.length) {
          const ch = str[rEnd];
          if ((ch === '^' || ch === '_') && rEnd + 1 < str.length && str[rEnd + 1] === '{') {
            const grp = readBalancedGroup(str, rEnd + 1, '{', '}');
            if (grp) {
              rEnd = grp.endIdx + 1;
              continue;
            }
            break;
          }
          if (ch === '.' && rEnd + 1 < str.length && /[0-9\u09E6-\u09EF]/.test(str[rEnd + 1])) {
            rEnd++;
            continue;
          }
          if (isMathAtomChar(ch)) {
            rEnd++;
            continue;
          }
          break;
        }

        if (rEnd > rStart) {
          const radicand = str.slice(rStart, rEnd);
          flushBuffer(i);
          nodes.push(renderRadical(radicand, rootIndex, `${keyPrefix}-sqrt-${i}`, depth));
          i = rEnd;
          continue;
        }
      }
    }

    // 2. Check for superscript ^{...}
    if (str[i] === '^' && i + 1 < str.length && str[i + 1] === '{') {
      const group = readBalancedGroup(str, i + 1, '{', '}');
      if (group) {
        flushBuffer(i);
        nodes.push(
          <sup
            key={`${keyPrefix}-sup-${i}`}
            className="math-sup inline-block print:font-bold"
            style={{
              fontSize: depth > 0 ? '0.70em' : '0.74em',
              fontWeight: 700,
              verticalAlign: depth > 0 ? '0.24em' : '0.32em',
              marginLeft: '0.6px',
              lineHeight: 1,
            }}
          >
            {renderMathExpression(group.content, depth + 1, `${keyPrefix}-supc-${i}`)}
          </sup>
        );
        i = group.endIdx + 1;
        continue;
      }
    }

    // 3. Check for subscript _{...}
    if (str[i] === '_' && i + 1 < str.length && str[i + 1] === '{') {
      const group = readBalancedGroup(str, i + 1, '{', '}');
      if (group) {
        flushBuffer(i);
        nodes.push(
          <sub
            key={`${keyPrefix}-sub-${i}`}
            className="inline-block"
            style={{
              fontSize: '0.74em',
              fontWeight: 600,
              verticalAlign: '-0.22em',
              marginLeft: '0.5px',
              lineHeight: 1,
            }}
          >
            {renderMathExpression(group.content, depth + 1, `${keyPrefix}-subc-${i}`)}
          </sub>
        );
        i = group.endIdx + 1;
        continue;
      }
    }

    buffer += str[i];
    i++;
  }

  flushBuffer(i);
  return nodes;
}

/**
 * Recursive mathematical expression parser & renderer.
 * 1. Finds all inline '/' fractions (outside of √(...)) and converts them into vertical stacked fractions.
 * 2. Renders all radicals (√), superscripts (^{...}), and subscripts (_{...}) in each segment.
 */
function renderMathExpression(str: string, depth: number = 0, keyPrefix: string = 'm'): React.ReactNode[] {
  if (!str) return [];
  if (depth > 8) return [str];

  const elements: React.ReactNode[] = [];
  let cursor = 0;
  let searchIdx = 0;

  while (searchIdx < str.length) {
    const slashIdx = str.indexOf('/', searchIdx);
    if (slashIdx === -1) break;

    // Do not split on '/' if it is inside a √(...) radical group; let renderRadical handle the outer root first
    if (isSlashInsideRadicalParens(str, slashIdx)) {
      searchIdx = slashIdx + 1;
      continue;
    }

    const left = scanLeftMathOperand(str, slashIdx);
    const right = scanRightMathOperand(str, slashIdx);

    if (left && right && left.start >= cursor && isValidMathFraction(str, slashIdx, left, right)) {
      // Render any preceding text before the numerator
      if (left.start > cursor) {
        const beforeText = str.slice(cursor, left.start);
        elements.push(...renderRadicalsAndScripts(beforeText, depth, `${keyPrefix}-pre-${slashIdx}`));
      }

      const cleanNum = unwrapOuterParens(left.raw);
      const cleanDenom = unwrapOuterParens(right.raw);

      elements.push(renderFraction(cleanNum, cleanDenom, `${keyPrefix}-frac-${slashIdx}`, depth));

      cursor = right.end;
      searchIdx = right.end;
    } else {
      searchIdx = slashIdx + 1;
    }
  }

  if (cursor < str.length) {
    elements.push(...renderRadicalsAndScripts(str.slice(cursor), depth, `${keyPrefix}-tail-${cursor}`));
  }

  return elements;
}

/**
 * Format math fractions, square roots, and exponents in a text span
 */
function renderMathSpan(text: string): React.ReactNode[] {
  if (!text) return [];
  const normalized = normalizeMathInput(text);
  return renderMathExpression(normalized, 0, 'root');
}

/**
 * High-Fidelity Academic Math & Table Text Formatter
 * Supports:
 * 1. Markdown tables & match-the-column grids (| কলাম ১ | কলাম ২ |)
 * 2. Mathematical fractions (both simple 1/x and algebraic (3x + 1)/16, 1/(4x²), (2³ × 3⁹)/(3⁶ × 6³))
 * 3. Full-height square roots with vinculum top bar (√32.49, √(x² + y²))
 * 4. Multi-line sub-questions & academic typography
 */
export const MathFormattedText: React.FC<MathFormattedTextProps> = ({
  text,
  className = '',
}) => {
  if (!text) return null;

  // Check if text contains a Markdown table
  if (text.includes('|') && text.includes('\n')) {
    const lines = text.split('\n');
    const tableBlocks: { type: 'text' | 'table'; content: string | string[] }[] = [];
    let currentTableLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        currentTableLines.push(trimmed);
      } else {
        if (currentTableLines.length > 0) {
          tableBlocks.push({ type: 'table', content: currentTableLines });
          currentTableLines = [];
        }
        tableBlocks.push({ type: 'text', content: line });
      }
    }
    if (currentTableLines.length > 0) {
      tableBlocks.push({ type: 'table', content: currentTableLines });
    }

    // If tables were detected, render with table layout
    if (tableBlocks.some((b) => b.type === 'table')) {
      return (
        <div className={`space-y-1 ${className}`}>
          {tableBlocks.map((block, bIdx) => {
            if (block.type === 'text') {
              const str = block.content as string;
              if (!str.trim()) return null;
              return <div key={bIdx}>{renderMathSpan(str)}</div>;
            }

            const tLines = block.content as string[];
            if (tLines.length < 2) {
              return <div key={bIdx}>{tLines.map((l) => renderMathSpan(l))}</div>;
            }

            // Parse header and rows
            const parseRow = (rStr: string) =>
              rStr
                .replace(/^\|/, '')
                .replace(/\|$/, '')
                .split('|')
                .map((c) => c.trim());

            const headerRow = parseRow(tLines[0]);
            const isSeparator = (rStr: string) => /^\|[\s\-:]+(\|[\s\-:]+)+\|$/.test(rStr);
            const dataLines = tLines.slice(1).filter((l) => !isSeparator(l));
            const dataRows = dataLines.map(parseRow);

            return (
              <div key={bIdx} className="my-2.5 overflow-x-auto flex justify-center py-1">
                <table className="border-collapse border border-slate-900 text-[11px] sm:text-xs text-center min-w-[280px] max-w-full my-1 bg-white shadow-2xs">
                  <thead>
                    <tr className="bg-slate-100/90 font-bold border-b border-slate-900">
                      {headerRow.map((cell, cIdx) => (
                        <th key={cIdx} className="border border-slate-900 px-3 py-1 font-bold text-slate-900">
                          {renderMathSpan(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dataRows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="border border-slate-900 px-3 py-1 text-slate-800">
                            {renderMathSpan(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      );
    }
  }

  // Standard paragraph math formatting
  return <span className={className}>{renderMathSpan(text)}</span>;
};
