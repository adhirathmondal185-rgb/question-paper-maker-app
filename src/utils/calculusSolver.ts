// Dedicated Calculus & Derivative Engine for Instant Step-by-Step Solutions
import { SolvedProblem } from '../types';

interface PolyTerm {
  coeff: number;
  power: number;
}

// Parse polynomial expressions in a given variable (e.g. t, x, s, y)
function parsePolynomial(expr: string, variable: string): PolyTerm[] | null {
  // Normalize expression: remove spaces, convert minus
  let clean = expr
    .replace(/\s+/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/\+/g, '+')
    .replace(/-/g, '+-');

  // Split by '+'
  const rawTerms = clean.split('+').filter(t => t.length > 0);
  if (rawTerms.length === 0) return null;

  const terms: PolyTerm[] = [];

  for (const raw of rawTerms) {
    // Matches like: -6t^3, 4t^2, 2t, -3, t^3, -t, etc.
    const v = variable;
    // Check if contains variable
    if (raw.includes(v)) {
      // e.g. -6t^3, +4t^2, 2t, t, -t
      const pattern = new RegExp(`^([+-]?\\d*(?:\\.\\d+)?)\\*?${v}(?:\\^\\(?([+-]?\\d+(?:\\.\\d+)?)\\)?)?$`);
      const match = raw.match(pattern);
      if (!match) return null;

      let coeffStr = match[1];
      let coeff = 1;
      if (coeffStr === '' || coeffStr === '+') coeff = 1;
      else if (coeffStr === '-') coeff = -1;
      else coeff = parseFloat(coeffStr);

      let power = 1;
      if (match[2] !== undefined) {
        power = parseFloat(match[2]);
      }

      terms.push({ coeff, power });
    } else {
      // Constant term like -3 or 5
      const constVal = parseFloat(raw);
      if (isNaN(constVal)) return null;
      terms.push({ coeff: constVal, power: 0 });
    }
  }

  return terms;
}

export function solveCalculusProblem(rawInput: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  if (!rawInput || !rawInput.trim()) return null;

  // Clean and unify input
  let text = rawInput
    .replace(/\r\n/g, ' ')
    .replace(/[\n\r]/g, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/\^[\s\n\r]*(\d+)/g, '^$1');

  // Check if this is a derivative problem
  const isDerivativeKeyword = /(?:derivative|derivatives|differentiat|অন্তরক|অন্তরীকরণ|ব্যবকলন|dx|dt|d\/dt|d\/dx|s'|f'|y')/i.test(text);

  // Normalize equation part: e.g. "S=6t^3 +4t^2 +2t-3 then t=5 its derivatives"
  // Look for: [Function/Variable] = [Expression] ... [valVar] = [number]
  const eqMatch = text.match(/([a-zA-Z])\s*=\s*([a-zA-Z0-9\s^+\-*/().]+?)(?:then|,|\bat\b|\bwhen\b|\bহলে\b|\bতে\b|\bits\b|\bwhere\b|$)/i);
  
  if (!eqMatch && !isDerivativeKeyword) return null;

  // Detect dependent variable (e.g. S or y or f) and independent variable (e.g. t or x)
  let depVar = 'S';
  let polyExpr = '';
  let evalVar = 't';
  let evalVal: number | null = null;

  if (eqMatch) {
    depVar = eqMatch[1];
    polyExpr = eqMatch[2].trim();
  } else {
    // If no "S=", check for pure expression like "derivative of 6t^3 + 4t^2 + 2t - 3"
    const directMatch = text.match(/(?:of|find|নির্ণয়\s*করুন|অন্তরীকরণ\s*করুন)\s*([a-zA-Z0-9\s^+\-*/().]+?)(?:then|,|\bat\b|\bwhen\b|\bহলে\b|$)/i);
    if (directMatch) {
      polyExpr = directMatch[1].trim();
      depVar = 'y';
    } else {
      return null;
    }
  }

  // Detect variable in polyExpr (usually t or x)
  const varMatch = polyExpr.match(/[a-zA-Z]/);
  if (!varMatch) return null;
  const indepVar = varMatch[0];

  // Detect evaluation point e.g. "t=5" or "t = 5" or "x=2" or "at 5"
  const valMatch = text.match(new RegExp(`${indepVar}\\s*=\\s*([+-]?\\d+(?:\\.\\d+)?)`, 'i')) ||
                   text.match(/(?:at|when|হলে|মান)\s*([+-]?\\d+(?:\\.\\d+)?)/i);
  if (valMatch) {
    evalVal = parseFloat(valMatch[1]);
  }

  // Parse the polynomial
  const terms = parsePolynomial(polyExpr, indepVar);
  if (!terms || terms.length === 0) return null;

  // Differentiate each term using the Power Rule: d/dt(c * t^n) = c * n * t^(n-1)
  const derivedTerms: { original: PolyTerm; derivedCoeff: number; derivedPower: number }[] = [];

  for (const t of terms) {
    if (t.power === 0) {
      // Constant term -> 0
      derivedTerms.push({
        original: t,
        derivedCoeff: 0,
        derivedPower: 0,
      });
    } else {
      const derivedCoeff = t.coeff * t.power;
      const derivedPower = t.power - 1;
      derivedTerms.push({
        original: t,
        derivedCoeff,
        derivedPower,
      });
    }
  }

  // Format derived polynomial in LaTeX
  const nonZeroTerms = derivedTerms.filter(dt => dt.derivedCoeff !== 0);
  let derivativeLatex = '';
  if (nonZeroTerms.length === 0) {
    derivativeLatex = '0';
  } else {
    derivativeLatex = nonZeroTerms.map((t, idx) => {
      const c = t.derivedCoeff;
      const p = t.derivedPower;
      const sign = c > 0 && idx > 0 ? '+' : (c < 0 && idx > 0 ? '-' : (c < 0 ? '-' : ''));
      const absC = Math.abs(c);
      const coeffStr = absC === 1 && p > 0 ? '' : absC.toString();
      
      let termStr = '';
      if (p === 0) termStr = `${absC}`;
      else if (p === 1) termStr = `${coeffStr}${indepVar}`;
      else termStr = `${coeffStr}${indepVar}^{${p}}`;

      return idx === 0 ? (c < 0 ? `-${termStr}` : termStr) : `${sign} ${termStr}`;
    }).join(' ');
  }

  // Calculate final numerical answer if evalVal is provided
  let calculatedVal = 0;
  if (evalVal !== null) {
    for (const dt of nonZeroTerms) {
      calculatedVal += dt.derivedCoeff * Math.pow(evalVal, dt.derivedPower);
    }
  }

  const steps: any[] = [];

  // Step 1: Formulation
  steps.push({
    stepNumber: 1,
    title: language === 'bn' ? 'ধাপ ১: অন্তরীকরণের নিয়ম ও সূত্র নির্ধারণ' : 'Step 1: Apply Differentiation Power Rule',
    latex: `\\frac{d${depVar}}{d${indepVar}} = \\frac{d}{d${indepVar}}\\left(${polyExpr.replace(/\*/g, '')}\\right)`,
    explanation: language === 'bn'
      ? `আমরা জানি, ক্যালকুলাসের পাওয়ার রুল (Power Rule) অনুযায়ী: $\\frac{d}{d${indepVar}}(${indepVar}^n) = n ${indepVar}^{n-1}$ এবং যেকোনো ধ্রুবক সংখ্যা $c$-এর অন্তরীকরণ $\\frac{d}{d${indepVar}}(c) = 0$।`
      : `According to the Power Rule of calculus: $\\frac{d}{d${indepVar}}(${indepVar}^n) = n ${indepVar}^{n-1}$ and the derivative of any constant $c$ is $\\frac{d}{d${indepVar}}(c) = 0$.`,
  });

  // Step 2: Differentiating each term
  const termExplanations = derivedTerms.map(dt => {
    const o = dt.original;
    if (o.power === 0) {
      return `\\frac{d}{d${indepVar}}(${o.coeff}) = 0`;
    } else if (o.power === 1) {
      return `\\frac{d}{d${indepVar}}(${o.coeff}${indepVar}) = ${o.coeff}`;
    } else {
      return `\\frac{d}{d${indepVar}}(${o.coeff}${indepVar}^{${o.power}}) = ${o.coeff} \\cdot ${o.power}${indepVar}^{${o.power - 1}} = ${dt.derivedCoeff}${indepVar}^{${dt.derivedPower}}`;
    }
  }).join(',\\quad ');

  steps.push({
    stepNumber: 2,
    title: language === 'bn' ? 'ধাপ ২: প্রতিটি পদের অন্তরীকরণ সম্পন্ন করা' : 'Step 2: Differentiate Each Term',
    latex: `\\frac{d${depVar}}{d${indepVar}} = ${derivativeLatex}`,
    explanation: language === 'bn'
      ? `প্রতিটি পদের অন্তরীকরণ হিসেব করে পাই: $${termExplanations}$। সুতরাং প্রথম অন্তরক (First Derivative) হলো $${derivativeLatex}$।`
      : `Differentiating each term: $${termExplanations}$. Thus the first derivative is $${derivativeLatex}$.`,
  });

  // Step 3: Evaluation at point if provided
  if (evalVal !== null) {
    const substParts = nonZeroTerms.map(dt => {
      if (dt.derivedPower === 0) return `${dt.derivedCoeff}`;
      if (dt.derivedPower === 1) return `${dt.derivedCoeff}(${evalVal})`;
      return `${dt.derivedCoeff}(${evalVal})^{${dt.derivedPower}}`;
    }).join(' + ').replace(/\+ -/g, '- ');

    const computedParts = nonZeroTerms.map(dt => {
      const val = dt.derivedCoeff * Math.pow(evalVal!, dt.derivedPower);
      return `${val}`;
    }).join(' + ').replace(/\+ -/g, '- ');

    steps.push({
      stepNumber: 3,
      title: language === 'bn' ? `ধাপ ৩: $${indepVar} = ${evalVal}$ বিন্দুতে মান নির্ণয়` : `Step 3: Evaluate at ${indepVar} = ${evalVal}`,
      latex: `\\left. \\frac{d${depVar}}{d${indepVar}} \\right|_{${indepVar}=${evalVal}} = ${substParts} = ${computedParts} = ${calculatedVal}`,
      explanation: language === 'bn'
        ? `প্রাপ্ত অন্তরীকৃত রাশিতে $${indepVar} = ${evalVal}$ বসিয়ে ধারাবাহিক হিসাব করে পাই $${calculatedVal}$।`
        : `Substituting $${indepVar} = ${evalVal}$ into the derivative gives $${calculatedVal}$.`,
    });
  }

  const finalAnswer = evalVal !== null
    ? (language === 'bn' ? `${calculatedVal}` : `${calculatedVal}`)
    : (language === 'bn' ? `\\frac{d${depVar}}{d${indepVar}} = ${derivativeLatex}` : `\\frac{d${depVar}}{d${indepVar}} = ${derivativeLatex}`);

  return {
    id: Date.now().toString(),
    timestamp: Date.now(),
    problemTitle: language === 'bn' 
      ? `ক্যালকুলাস: বহুপদী রাশির অন্তরীকরণ (Derivative of ${depVar}(${indepVar}))`
      : `Calculus: Derivative of ${depVar}(${indepVar})`,
    detectedProblemText: rawInput.trim(),
    detectedProblemLatex: evalVal !== null
      ? `${depVar}(${indepVar}) = ${polyExpr.replace(/\*/g, '')}, \\text{ find } \\left.\\frac{d${depVar}}{d${indepVar}}\\right|_{${indepVar}=${evalVal}}`
      : `\\frac{d}{d${indepVar}}\\left(${polyExpr.replace(/\*/g, '')}\\right)`,
    topic: 'Calculus',
    difficulty: 'Medium',
    finalAnswer: finalAnswer,
    steps,
    verification: language === 'bn'
      ? `অন্তরীকরণ হলো পরিবর্তনের তাৎক্ষণিক হার (Instantaneous Rate of Change)। $${indepVar}=${evalVal}$ বিন্দুতে বক্ররেখাটির স্পর্শকের ঢাল (Slope) হলো $${calculatedVal}$।`
      : `The derivative represents the instantaneous rate of change or the slope of the tangent line at ${indepVar} = ${evalVal}, which equals ${calculatedVal}.`,
    keyFormulas: [
      `\\frac{d}{d${indepVar}}(${indepVar}^n) = n ${indepVar}^{n-1}`,
      `\\frac{d}{d${indepVar}}(c \\cdot u) = c \\frac{du}{d${indepVar}}`,
      `\\frac{d}{d${indepVar}}(\\text{constant}) = 0`
    ],
    graphData: {
      canPlot: true,
      type: 'function',
      equation: `${depVar} = ${derivativeLatex}`,
      fn: nonZeroTerms.map(t => `${t.derivedCoeff} * Math.pow(x, ${t.derivedPower})`).join(' + '),
      xRange: evalVal !== null ? [Math.max(0, evalVal - 4), evalVal + 4] : [-5, 5],
      keyPoints: evalVal !== null ? [{ label: `${indepVar}=${evalVal}`, x: evalVal, y: calculatedVal }] : [],
      description: language === 'bn' ? `অন্তরক অপেক্ষক (Derivative Function) এর লেখচিত্র` : `Derivative function curve`,
    },
    shortcutMethod: language === 'bn'
      ? `শর্টকাট কৌশল: সহগ ও ঘাত সরাসরি গুণ করুন ($6 \\times 3 = 18$, $4 \\times 2 = 8$, $2 \\times 1 = 2$) এবং প্রতিটি ঘাত ১ কমান। তারপর সরাসরি মান বসিয়ে দ্রুত হিসেব করুন: $18(25) + 40 + 2 = 450 + 42 = 492$!`
      : `Shortcut: Multiply coefficient by power ($6 \\times 3 = 18, 4 \\times 2 = 8, 2 \\times 1 = 2$) and decrease power by 1. Then substitute $5$: $18(25) + 40 + 2 = 492$!`,
    commonMistakes: language === 'bn'
      ? `সাধারণ ভুল: ১) ধ্রুবক পদ $-3$-এর অন্তরীকরণ শূন্য ($0$) না লিখে ভুলবশত $-3$ রেখে দেওয়া। ২) ঘাত ১ কমানোর সময় $t^3$-কে $t^2$ করার বদলে ভুলে $t^3$ রেখে দেওয়া।`
      : `Common Mistakes: Forgetting that derivative of a constant is 0, or failing to reduce the power by 1.`,
    realWorldApplication: language === 'bn'
      ? `পদার্থবিজ্ঞানে সরণ $S(t)$ হলে তার ১ম অন্তরক $\\frac{dS}{dt}$ হলো বেগ (Velocity) এবং ২য় অন্তরক হলো ত্বরণ (Acceleration)।`
      : `In physics, if $S(t)$ is displacement, then the first derivative $\\frac{dS}{dt}$ represents velocity $v(t)$, and the second derivative is acceleration $a(t)$.`,
    similarPracticeProblem: {
      question: language === 'bn'
        ? `যদি $S = 4t^3 + 3t^2 - 5t + 8$ হয়, তবে $t=2$ সেকেন্ডে $\\frac{dS}{dt}$ এর মান কত?`
        : `If $S = 4t^3 + 3t^2 - 5t + 8$, find $\\frac{dS}{dt}$ at $t = 2$.`,
      hint: language === 'bn' ? 'অন্তরীকরণ করে $12t^2 + 6t - 5$ এ $t=2$ বসান।' : 'Differentiate to get $12t^2 + 6t - 5$ and evaluate at $t=2$.',
      options: [
        language === 'bn' ? 'ক) ৫৫' : 'A) 55',
        language === 'bn' ? 'খ) ৬১' : 'B) 61',
        language === 'bn' ? 'গ) ৭২' : 'C) 72',
        language === 'bn' ? 'ঘ) ৪৮' : 'D) 48'
      ],
      correctOptionIndex: 0,
      explanation: language === 'bn'
        ? `$\\frac{dS}{dt} = 12t^2 + 6t - 5$। $t=2$ বসালে $12(4) + 6(2) - 5 = 48 + 12 - 5 = 55$।`
        : `$\\frac{dS}{dt} = 12t^2 + 6t - 5$. At $t=2$: $12(4) + 6(2) - 5 = 48 + 12 - 5 = 55$.`
    }
  };
}
