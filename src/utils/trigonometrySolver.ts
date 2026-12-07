/**
 * Trigonometry Problem Solver Engine for Bengali & English
 * Solves problems like:
 * "যদি tan A = 4/3 হয়, তবে (sin A + cos A) / (sin A - cos A) এর মান কত?"
 * "If tan A = 4/3, find the value of (sin A + cos A) / (sin A - cos A)"
 * and other standard trigonometric ratios and Pythagorean identities.
 */

import { SolvedProblem } from '../types';

export function solveTrigonometryProblem(input: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  const text = input.trim();
  const isBn = language === 'bn';

  // Check for tan A = a/b style questions
  // e.g., tan A = 4/3 or tan theta = 4/3 or tanA=4/3
  const tanMatch = text.match(/tan\s*([A-Za-zθ])/i);
  if (!tanMatch) return null;

  const angle = tanMatch[1];

  // Look for fraction a/b: e.g. 4/3
  const fracMatch = text.match(/=\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (!fracMatch) return null;

  const opp = parseFloat(fracMatch[1]);
  const adj = parseFloat(fracMatch[2]);
  if (isNaN(opp) || isNaN(adj) || opp <= 0 || adj <= 0) return null;

  // Hypotenuse using Pythagoras: hyp = sqrt(opp^2 + adj^2)
  const hypSq = opp * opp + adj * adj;
  const hyp = Math.sqrt(hypSq);
  const isHypInteger = Number.isInteger(hyp);
  const hypStr = isHypInteger ? hyp.toString() : `\\sqrt{${hypSq}}`;

  // sin = opp / hyp, cos = adj / hyp
  // Check if expression is (sin A + cos A) / (sin A - cos A) or (sin A - cos A) / (sin A + cos A)
  const isSumOverDiff = text.includes('sin') && text.includes('cos') && (text.includes('+') || text.includes('-'));

  if (isSumOverDiff) {
    // Value of (sin A + cos A) / (sin A - cos A)
    // Quick algebraic identity:
    // (sin A + cos A)/(sin A - cos A) = (tan A + 1)/(tan A - 1)
    // = (opp/adj + 1)/(opp/adj - 1) = (opp + adj)/(opp - adj)
    const numVal = opp + adj;
    const denVal = opp - adj;
    let finalAnswer = '';
    if (denVal === 1) {
      finalAnswer = numVal.toString();
    } else if (denVal === -1) {
      finalAnswer = (-numVal).toString();
    } else {
      finalAnswer = `${numVal}/${denVal}`;
    }

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? `ধাপ ১: দেওয়া আছে এবং ত্রিকোণমিতিক অনুপাত` : `Step 1: Given Information & Trigonometric Ratios`,
        latex: `\\tan ${angle} = \\frac{${opp}}{${adj}} = \\frac{\\text{${isBn ? 'বিপরীত বাহু (লম্ব)' : 'Opposite (Perpendicular)'}}}{\\text{${isBn ? 'সন্নিহিত বাহু (ভূমি)' : 'Adjacent (Base)'}}}`,
        explanation: isBn
          ? `দেওয়া আছে $\\tan ${angle} = \\frac{${opp}}{${adj}}$। পিথাগোরাসের উপপাদ্য প্রয়োগ করে আমরা অতিভুজ নির্ণয় করতে পারি:`
          : `Given $\\tan ${angle} = \\frac{${opp}}{${adj}}$. By Pythagoras' theorem, hypotenuse is:`,
      },
      {
        stepNumber: 2,
        title: isBn ? `ধাপ ২: পিথাগোরাসের উপপাদ্যে অতিভুজ নির্ণয়` : `Step 2: Calculate Hypotenuse via Pythagoras`,
        latex: `\\text{${isBn ? 'অতিভুজ' : 'Hypotenuse'}}^2 = ${opp}^2 + ${adj}^2 = ${opp * opp} + ${adj * adj} = ${hypSq} \\implies \\text{${isBn ? 'অতিভুজ' : 'Hypotenuse'}} = ${hypStr}`,
        explanation: isBn
          ? `অতএব, $\\sin ${angle} = \\frac{${opp}}{${hypStr}}$ এবং $\\cos ${angle} = \\frac{${adj}}{${hypStr}}$।`
          : `Therefore, $\\sin ${angle} = \\frac{${opp}}{${hypStr}}$ and $\\cos ${angle} = \\frac{${adj}}{${hypStr}}$.`,
      },
      {
        stepNumber: 3,
        title: isBn ? `ধাপ ৩: প্রদত্ত রাশিতে মান বসানো` : `Step 3: Substitute Values into the Expression`,
        latex: `\\frac{\\sin ${angle} + \\cos ${angle}}{\\sin ${angle} - \\cos ${angle}} = \\frac{\\frac{${opp}}{${hypStr}} + \\frac{${adj}}{${hypStr}}}{\\frac{${opp}}{${hypStr}} - \\frac{${adj}}{${hypStr}}} = \\frac{\\frac{${opp} + ${adj}}{${hypStr}}}{\\frac{${opp} - ${adj}}{${hypStr}}}`,
        explanation: isBn
          ? `লব ও হর উভয় স্থান থেকে সাধারণ হর $(${hypStr})$ বাদ দিলে পাই:`
          : `Cancelling out the common denominator $(${hypStr})$ from numerator and denominator:`,
      },
      {
        stepNumber: 4,
        title: isBn ? `ধাপ ৪: চূড়ান্ত সরলীকরণ ও উত্তর` : `Step 4: Simplification & Final Answer`,
        latex: `\\frac{${opp} + ${adj}}{${opp} - ${adj}} = \\frac{${numVal}}{${denVal}} = ${finalAnswer}`,
        explanation: isBn
          ? `সুতরাং প্রদত্ত রাশিটির নির্ণেয় মান হলো $${finalAnswer}$।`
          : `Thus, the evaluated answer is $${finalAnswer}$.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `ত্রিকোণমিতিক মান নির্ণয় (tan ${angle} = ${opp}/${adj})` : `Trigonometric Evaluation (tan ${angle} = ${opp}/${adj})`,
      detectedProblemText: text,
      detectedProblemLatex: `\\text{যদি } \\tan ${angle} = \\frac{${opp}}{${adj}} \\text{ হয়, তবে } \\frac{\\sin ${angle} + \\cos ${angle}}{\\sin ${angle} - \\cos ${angle}} = ?`,
      topic: isBn ? 'ত্রিকোণমিতি (Trigonometry)' : 'Trigonometry',
      difficulty: 'Medium',
      finalAnswer,
      steps,
      verification: isBn
        ? `বিকল্প শর্টকাট পদ্ধতি: লব ও হরকে cos ${angle} দিয়ে ভাগ করলে পাই (tan ${angle} + 1) / (tan ${angle} - 1) = (${opp}/${adj} + 1) / (${opp}/${adj} - 1) = ${numVal}/${denVal} = ${finalAnswer}`
        : `Shortcut check: Divide numerator and denominator by cos ${angle} to get (tan ${angle} + 1)/(tan ${angle} - 1) = ${finalAnswer}`,
      keyFormulas: [
        `\\tan \\theta = \\frac{\\sin \\theta}{\\cos \\theta}`,
        `\\text{অতিভুজ}^2 = \\text{লম্ব}^2 + \\text{ভূমি}^2`,
        `\\frac{\\sin \\theta + \\cos \\theta}{\\sin \\theta - \\cos \\theta} = \\frac{\\tan \\theta + 1}{\\tan \\theta - 1}`,
      ],
      graphData: {
        canPlot: true,
        type: 'function',
        equation: `y = \\tan(x)`,
        fn: `Math.tan(x)`,
        xRange: [-3.14, 3.14],
        keyPoints: [
          { label: `tan(${angle}) = ${opp}/${adj}`, x: Math.atan(opp / adj), y: opp / adj },
        ],
        description: isBn ? `ট্যানজেন্ট ফাংশন y = tan(x)` : `Tangent function y = tan(x)`,
      },
      shortcutMethod: isBn
        ? `শর্টকাট কৌশল: রাশিটিকে cos ${angle} দিয়ে ভাগ করলে সরাসরি (tan ${angle} + 1)/(tan ${angle} - 1) = (${opp}/${adj} + 1)/(${opp}/${adj} - 1) = ${numVal}/${denVal} = ${finalAnswer} পাওয়া যায়। অতিভুজ বের করারও প্রয়োজন হয় না!`
        : `Shortcut trick: Divide numerator and denominator by cos ${angle} to directly get (tan ${angle} + 1)/(tan ${angle} - 1) = ${finalAnswer} in 2 seconds!`,
      commonMistakes: isBn
        ? `হর ও লবের চিহ্নে (+ এবং -) সাবধান থাকুন। ${opp} - ${adj} = ${denVal} নির্ণয়ে ভুল হতে পারে।`
        : `Pay attention to signs in numerator and denominator.`,
      similarPracticeProblem: {
        question: isBn
          ? `যদি $\\tan A = \\frac{3}{4}$ হয়, তবে $\\frac{\\sin A + \\cos A}{\\sin A - \\cos A}$ এর মান কত?`
          : `If $\\tan A = \\frac{3}{4}$, what is the value of $\\frac{\\sin A + \\cos A}{\\sin A - \\cos A}$?`,
        hint: isBn ? `(3 + 4)/(3 - 4) শর্টকাট সূত্র ব্যবহার করুন।` : `Use the shortcut formula (3 + 4)/(3 - 4).`,
        options: ['-7', '7', '-1/7', '1/7'],
        correctOptionIndex: 0,
        explanation: isBn
          ? `(3 + 4)/(3 - 4) = 7/(-1) = -7`
          : `(3 + 4)/(3 - 4) = 7/(-1) = -7`,
      },
    };
  }

  // Default trigonometric ratio solve (find sin, cos, sec, cot)
  const sinVal = (opp / hyp).toFixed(4);
  const cosVal = (adj / hyp).toFixed(4);

  return {
    id: Date.now().toString(),
    timestamp: Date.now(),
    problemTitle: isBn ? `ত্রিকোণমিতিক অনুপাত নির্ণয় (tan ${angle} = ${opp}/${adj})` : `Trigonometric Ratios for tan ${angle} = ${opp}/${adj}`,
    detectedProblemText: text,
    detectedProblemLatex: `\\tan ${angle} = \\frac{${opp}}{${adj}}`,
    topic: isBn ? 'ত্রিকোণমিতি (Trigonometry)' : 'Trigonometry',
    difficulty: 'Easy',
    finalAnswer: `\\sin ${angle} = \\frac{${opp}}{${hypStr}}, \\; \\cos ${angle} = \\frac{${adj}}{${hypStr}}`,
    steps: [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: বাহুর সম্পর্ক' : 'Step 1: Side Relations',
        latex: `\\tan ${angle} = \\frac{\\text{লম্ব}}{\\text{ভূমি}} = \\frac{${opp}}{${adj}}`,
        explanation: isBn ? `লম্ব = ${opp}, ভূমি = ${adj}` : `Opposite = ${opp}, Adjacent = ${adj}`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: অতিভুজ নির্ণয়' : 'Step 2: Hypotenuse Calculation',
        latex: `\\text{অতিভুজ} = \\sqrt{${opp}^2 + ${adj}^2} = ${hypStr}`,
        explanation: isBn ? `পিথাগোরাসের উপপাদ্য অনুযায়ী অতিভুজ = ${hypStr}` : `Using Pythagoras, hypotenuse = ${hypStr}`,
      },
    ],
    keyFormulas: [`\\sin^2\\theta + \\cos^2\\theta = 1`, `\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}`],
    similarPracticeProblem: {
      question: isBn ? `যদি $\\sin A = \\frac{3}{5}$ হয়, তবে $\\tan A$ এর মান কত?` : `If $\\sin A = \\frac{3}{5}$, what is $\\tan A$?`,
      hint: isBn ? `ভূমি = $\\sqrt{5^2 - 3^2} = 4$` : `Base = $\\sqrt{5^2 - 3^2} = 4$`,
      options: ['4/3', '3/4', '5/3', '3/5'],
      correctOptionIndex: 1,
      explanation: isBn ? `\\tan A = \\frac{\\text{লম্ব}}{\\text{ভূমি}} = \\frac{3}{4}` : `\\tan A = 3/4`,
    },
  };
}
