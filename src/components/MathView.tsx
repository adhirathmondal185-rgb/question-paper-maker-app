import React, { useMemo } from 'react';
import katex from 'katex';

interface MathViewProps {
  content: string;
  block?: boolean;
  className?: string;
}

// Global cache for compiled KaTeX HTML strings to ensure instant 0ms render
const mathCache = new Map<string, string>();

/**
 * Normalizes empty placeholders or common symbols
 */
function cleanMathExpression(expr: string): string {
  return expr
    .replace(/\\sqrt\{\}/g, '\\sqrt{\\Box}')
    .replace(/\\sqrt\[(\d+|n)\]\{\}/g, '\\sqrt[$1]{\\Box}')
    .replace(/\\frac\{\}\{\}/g, '\\frac{\\Box}{\\Box}')
    .replace(/\\frac\{([^}]+)\}\{\}/g, '\\frac{$1}{\\Box}')
    .replace(/\\frac\{\}\{([^}]+)\}/g, '\\frac{\\Box}{$1}')
    .replace(/\^\{\}/g, '^{\\Box}')
    .replace(/\_\{\}/g, '_{\\Box}')
    .replace(/√\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/√([a-zA-Z0-9]+)/g, '\\sqrt{$1}')
    .replace(/√/g, '\\sqrt{\\Box}')
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/·/g, '\\cdot ');
}

export const MathView: React.FC<MathViewProps> = ({ content, block = false, className = '' }) => {
  const renderedContent = useMemo(() => {
    if (!content) return '';

    const cacheKey = `${block ? 'B:' : 'I:'}${content}`;
    const cached = mathCache.get(cacheKey);
    if (cached) return cached;

    // CASE 1: Explicit block request OR pure LaTeX command present (\text{, \frac, \sqrt, \times, \quad, \pm, \sum, \int, etc.)
    const isExplicitLatex =
      block ||
      content.startsWith('\\') ||
      content.includes('\\text{') ||
      content.includes('\\frac') ||
      content.includes('\\sqrt') ||
      content.includes('\\times') ||
      content.includes('\\div') ||
      content.includes('\\quad') ||
      content.includes('\\pm') ||
      content.includes('\\cdot');

    if (isExplicitLatex && !content.includes('$')) {
      try {
        const cleaned = cleanMathExpression(content.trim().replace(/^\$\$|\$\$$/g, ''));
        const html = katex.renderToString(cleaned, {
          displayMode: block,
          throwOnError: false,
          strict: false,
        });
        const wrapped = block
          ? `<div class="katex-display-container overflow-x-auto max-w-full py-1 text-center">${html}</div>`
          : html;
        mathCache.set(cacheKey, wrapped);
        return wrapped;
      } catch {
        // Fallback to next cases
      }
    }

    // CASE 2: Text contains explicit $ or $$ delimiters
    if (content.includes('$')) {
      const displayRegex = /\$\$([\s\S]*?)\$\$/g;
      const inlineRegex = /\$([^\$\n]+?)\$/g;

      let processed = content.replace(displayRegex, (_, math) => {
        try {
          const cleaned = cleanMathExpression(math.trim());
          const html = katex.renderToString(cleaned, {
            displayMode: true,
            throwOnError: false,
            strict: false,
          });
          return `<div class="katex-display-container overflow-x-auto max-w-full py-1 text-center">${html}</div>`;
        } catch {
          return math;
        }
      });

      processed = processed.replace(inlineRegex, (_, math) => {
        try {
          const cleaned = cleanMathExpression(math.trim());
          return katex.renderToString(cleaned, {
            displayMode: false,
            throwOnError: false,
            strict: false,
          });
        } catch {
          return math;
        }
      });

      mathCache.set(cacheKey, processed);
      return processed;
    }

    // CASE 3: Text contains Bengali characters or multiple words with spaces
    // DO NOT pass the entire sentence to KaTeX!
    const hasBengali = /[\u0980-\u09FF]/.test(content);
    const hasMultipleWords = content.trim().split(/\s+/).length > 3;

    if (hasBengali || hasMultipleWords) {
      // If there are inline LaTeX commands like \frac, \sqrt, or equations with equality
      // Wrap math segments in $...$ and parse, keeping words as regular wrapping text
      let prepared = content
        .replace(/(\\(?:frac|sqrt|cdot|times|div|pm|mp|sum|prod|int|sin|cos|tan|log|ln|lim)(?:\{[^}]*\}|\[[^\]]*\])*)/g, '$$$1$$')
        .replace(/(^|[\s,।])([a-zA-Z0-9_+*/^()\-]{1,25}\s*=\s*[a-zA-Z0-9_+*/^()\-\\]{1,25})([\s,।]|$)/g, '$1$$$2$$$3');

      if (prepared.includes('$')) {
        const inlineRegex = /\$([^\$\n]+?)\$/g;
        let processed = prepared.replace(inlineRegex, (_, math) => {
          try {
            const cleaned = cleanMathExpression(math.trim());
            return katex.renderToString(cleaned, {
              displayMode: false,
              throwOnError: false,
            });
          } catch {
            return math;
          }
        });
        mathCache.set(cacheKey, processed);
        return processed;
      }

      // Pure text with no identifiable math expressions
      mathCache.set(cacheKey, content);
      return content;
    }

    // CASE 4: Pure short math expression without Bengali (e.g. "x^2 - 5x + 6 = 0", "10 + 5 * 2")
    const hasMathSymbols = /[\\^_{}=+*/√∫∑∏±×÷<>]/.test(content);

    if (hasMathSymbols) {
      try {
        const cleaned = cleanMathExpression(content);
        const html = katex.renderToString(cleaned, {
          displayMode: false,
          throwOnError: false,
        });
        mathCache.set(cacheKey, html);
        return html;
      } catch {
        // Fallback to raw content
      }
    }

    mathCache.set(cacheKey, content);
    return content;
  }, [content, block]);

  if (renderedContent.includes('<span class="katex') || renderedContent.includes('<div class="katex')) {
    return (
      <span
        className={`math-rendered inline max-w-full break-words whitespace-normal ${className}`}
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />
    );
  }

  return <span className={`inline max-w-full break-words whitespace-normal ${className}`}>{content}</span>;
};

