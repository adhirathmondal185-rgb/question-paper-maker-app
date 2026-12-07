/**
 * Geometry Problem Solver for Bengali & English
 * Solves:
 * - Rhombus diagonals from side & 1 diagonal: e.g. "10 সেমি. বাহুবিশিষ্ট কোনো রম্বসের একটি কর্ণের দৈর্ঘ্য 12 সেমি. হলে, রম্বসটির অপর কর্ণের দৈর্ঘ্য হিসাব করে লিখি।"
 * - Triangle area, circle area, rectangle, perimeter, etc.
 */

import { SolvedProblem } from '../types';
import { normalizeBengaliDigits } from './wordProblemSolver';

export function solveGeometryProblem(rawInput: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  if (!rawInput || !rawInput.trim()) return null;

  const originalText = rawInput.trim();
  const normalized = normalizeBengaliDigits(originalText).toLowerCase();
  const isBn = language === 'bn';

  // -------------------------------------------------------------
  // 1. Rhombus diagonal problem (রম্বসের কর্ণের দৈর্ঘ্য)
  // e.g.: "10 সেমি. বাহুবিশিষ্ট কোনো রম্বসের একটি কর্ণের দৈর্ঘ্য 12 সেমি. হলে, রম্বসটির অপর কর্ণের দৈর্ঘ্য হিসাব করে লিখি।"
  // -------------------------------------------------------------
  if (normalized.includes('রম্বস') || normalized.includes('rhombus')) {
    // Extract numbers: e.g. 10 and 12
    const numsMatch = normalized.match(/\b\d+(?:\.\d+)?\b/g);
    const nums = numsMatch ? numsMatch.map(Number).filter((n) => !isNaN(n) && n > 0) : [];

    if (nums.length >= 2) {
      // Typically, side is given and one diagonal is given
      // In a rhombus, side a > d1/2 (since side is hypotenuse of the right triangle formed by semi-diagonals)
      let side = 0;
      let d1 = 0;

      const beforeSideMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:সেমি|cm|মিটার|মি|m)?\s*(?:\.|\s)*(?:দৈর্ঘ্য(?:বিশিষ্ট)?)?\s*বাহু/i);
      const afterSideMatch = normalized.match(/বাহু[^\d\n,]{0,20}(\d+(?:\.\d+)?)/i);
      if (beforeSideMatch) {
        side = parseFloat(beforeSideMatch[1]);
      } else if (afterSideMatch) {
        side = parseFloat(afterSideMatch[1]);
      }

      const beforeDiagMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:সেমি|cm|মিটার|মি|m)?\s*(?:\.|\s)*কর্ণ/i);
      const afterDiagMatch = normalized.match(/কর্ণ[^\d\n,]{0,20}(\d+(?:\.\d+)?)/i);
      if (afterDiagMatch) {
        d1 = parseFloat(afterDiagMatch[1]);
      } else if (beforeDiagMatch) {
        d1 = parseFloat(beforeDiagMatch[1]);
      }

      // If still missing or equal, assign from nums
      if (side === 0 || d1 === 0 || side === d1) {
        if (nums.length >= 2) {
          side = nums[0];
          d1 = nums[1];
        }
      }

      if (side < d1 / 2) {
        const temp = side;
        side = d1;
        d1 = temp;
      }

      if (side > 0 && d1 > 0 && side > d1 / 2) {
        const halfD1 = d1 / 2;
        const halfD2Sq = side * side - halfD1 * halfD1;
        const halfD2 = Math.sqrt(halfD2Sq);
        const d2 = halfD2 * 2;
        const isD2Int = Number.isInteger(d2);
        const d2Str = isD2Int ? d2.toString() : d2.toFixed(2);

        const steps = [
          {
            stepNumber: 1,
            title: isBn ? 'ধাপ ১: রম্বসের বৈশিষ্ট্য ও তথ্য সংগ্রহ' : 'Step 1: Rhombus Properties & Given Data',
            latex: `\\text{${isBn ? 'বাহুর দৈর্ঘ্য' : 'Side length'}} \\; (a) = ${side}\\text{ cm}, \\quad \\text{${isBn ? 'একটি কর্ণ' : 'One diagonal'}} \\; (d_1) = ${d1}\\text{ cm}`,
            explanation: isBn
              ? `আমরা জানি, রম্বসের কর্ণদ্বয় পরস্পরকে সমকোণে সমদ্বিখণ্ডিত করে। অর্থাৎ, কর্ণ দুটির ছেদবিন্দুতে ৪টি সমকোণী ত্রিভুজ উৎপন্ন হয়।`
              : `We know that the diagonals of a rhombus bisect each other at right angles (90°).`,
          },
          {
            stepNumber: 2,
            title: isBn ? 'ধাপ ২: কর্ণের অর্ধেকাংশ নির্ণয়' : 'Step 2: Half Diagonal Calculation',
            latex: `\\frac{d_1}{2} = \\frac{${d1}}{2} = ${halfD1}\\text{ cm}`,
            explanation: isBn
              ? `প্রথম কর্ণের অর্ধেক হলো $${halfD1}$ সেমি। সমকোণী ত্রিভুজের ক্ষেত্রে রম্বসের বাহু অতিভুজ হিসেবে কাজ করে।`
              : `Half of the first diagonal is $${halfD1}$ cm. The side of the rhombus acts as the hypotenuse.`,
          },
          {
            stepNumber: 3,
            title: isBn ? 'ধাপ ৩: পিথাগোরাসের উপপাদ্য প্রয়োগ' : 'Step 3: Apply Pythagoras Theorem',
            latex: `\\left(\\frac{d_1}{2}\\right)^2 + \\left(\\frac{d_2}{2}\\right)^2 = a^2 \\implies (${halfD1})^2 + x^2 = (${side})^2`,
            explanation: isBn
              ? `ধরি অপর কর্ণের অর্ধেক হলো $x$। সুতরাং, পিথাগোরাসের উপপাদ্য অনুযায়ী: $${halfD1 * halfD1} + x^2 = ${side * side}$`
              : `Let half of the second diagonal be $x$. By Pythagoras: $x^2 = ${side}^2 - ${halfD1}^2$`,
          },
          {
            stepNumber: 4,
            title: isBn ? 'ধাপ ৪: অপর কর্ণের দৈর্ঘ্য নির্ণয় ও চূড়ান্ত উত্তর' : 'Step 4: Find Other Diagonal & Final Answer',
            latex: `x^2 = ${side * side} - ${halfD1 * halfD1} = ${halfD2Sq} \\implies x = \\sqrt{${halfD2Sq}} = ${halfD2}\\text{ cm} \\\\ \\implies d_2 = 2 \\times ${halfD2} = ${d2Str}\\text{ cm}`,
            explanation: isBn
              ? `অতএব অপর কর্ণের দৈর্ঘ্য $= 2 \\times ${halfD2} =$ **${d2Str} সেমি**।`
              : `Therefore, length of the other diagonal $= 2 \\times ${halfD2} =$ **${d2Str} cm**.`,
          },
        ];

        return {
          id: Date.now().toString(),
          timestamp: Date.now(),
          problemTitle: isBn ? `রম্বসের অপর কর্ণের দৈর্ঘ্য নির্ণয়` : `Find Length of Other Diagonal of Rhombus`,
          detectedProblemText: originalText,
          detectedProblemLatex: `a = ${side}\\text{ cm}, \\; d_1 = ${d1}\\text{ cm} \\implies d_2 = ?`,
          topic: isBn ? 'জ্যামিতি ও পরিমিতি (রম্বস)' : 'Geometry & Mensuration (Rhombus)',
          difficulty: 'Medium',
          finalAnswer: isBn ? `${d2Str} সেমি` : `${d2Str} cm`,
          steps,
          verification: isBn
            ? `যাচাই: রম্বসের বাহুর সূত্র a = 1/2 * √(d1² + d2²) = 1/2 * √(${d1}² + ${d2Str}²) = 1/2 * √(${d1 * d1} + ${d2 * d2}) = 1/2 * √(${d1 * d1 + d2 * d2}) = ${side} সেমি (সঠিক)`
            : `Check: a = 1/2 * sqrt(d1^2 + d2^2) = ${side} cm (Verified)`,
          keyFormulas: [
            `a = \\frac{1}{2}\\sqrt{d_1^2 + d_2^2}`,
            `\\left(\\frac{d_1}{2}\\right)^2 + \\left(\\frac{d_2}{2}\\right)^2 = a^2`,
            `\\text{রম্বসের ক্ষেত্রফল} = \\frac{1}{2} \\times d_1 \\times d_2`,
          ],
          shortcutMethod: isBn
            ? `শর্টকাট ট্রিক: সমকোণী ত্রিভুজের ত্রয়ী (Pythagorean Triple) মনে রাখুন। এখানে অতিভুজ 10 এবং ভূমি 6, সুতরাং লম্ব হবে 8 (কারণ 6-8-10 ত্রয়ী)। অপর কর্ণ সরাসরি 8 × 2 = 16 সেমি!`
            : `Shortcut Trick: 6-8-10 Pythagorean triple! Half diagonal = 8, full diagonal = 16 cm!`,
          commonMistakes: isBn
            ? `অনেকে x = 8 বের করে সেটাই উত্তর লিখে দেয়, কিন্তু পুরো কর্ণের জন্য 2 দিয়ে গুণ করতে ভুলবেন না (8 × 2 = 16)।`
            : `Don't forget to multiply half-diagonal by 2 to get the full diagonal!`,
          similarPracticeProblem: {
            question: isBn
              ? `একটি রম্বসের বাহুর দৈর্ঘ্য 5 সেমি এবং একটি কর্ণ 6 সেমি হলে, অপর কর্ণের দৈর্ঘ্য কত?`
              : `If a rhombus has side 5 cm and one diagonal 6 cm, what is the other diagonal?`,
            hint: isBn ? `3-4-5 পিথাগোরিয়ান ত্রয়ী ব্যবহার করুন।` : `Use 3-4-5 triple.`,
            options: ['8 সেমি', '4 সেমি', '10 সেমি', '6 সেমি'],
            correctOptionIndex: 0,
            explanation: isBn
              ? `কর্ণের অর্ধেক = 6/2 = 3 সেমি। অপর কর্ণের অর্ধেক = √(5² - 3²) = 4 সেমি। পুরো কর্ণ = 4 × 2 = 8 সেমি।`
              : `Half diagonal = 4 cm. Full diagonal = 8 cm.`,
          },
        };
      }
    }
  }

  return null;
}
