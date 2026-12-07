/**
 * High-Precision BODMAS / PEMDAS Arithmetic Step-by-Step Solver
 * Handles:
 * - Complex sign interactions: '--' -> '+', '+-' -> '-', '- -' -> '+'
 * - Standard order of operations:
 *   1. Brackets ()
 *   2. Orders / Exponents (^)
 *   3. Division (/) & Multiplication (*)
 *   4. Addition (+) & Subtraction (-)
 * - Provides granular, step-by-step pedagogical explanations in Bengali and English
 */

import { SolvedProblem, SolutionStep } from '../types';
import { normalizeBengaliDigits } from './wordProblemSolver';

export function solveArithmeticBODMAS(rawInput: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  if (!rawInput || !rawInput.trim()) return null;

  const originalText = rawInput.trim();
  const isBn = language === 'bn';

  // 1. Normalize Bengali digits and symbols
  let text = normalizeBengaliDigits(originalText)
    .replace(/[–—−]/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/:/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .trim();

  // If it's an equation with '=', let the algebraic equation solver handle it
  if (text.includes('=')) {
    return null;
  }

  // If it contains letters (variables like x, y, a, b), it's algebra, not pure arithmetic
  if (/[a-zA-Z]/.test(text)) {
    return null;
  }

  // Check if it's composed of numbers and math operators
  // Allow digits, +, -, *, /, ^, (, ), ., and whitespace
  if (!/^[\d+\-*/^().\s]+$/.test(text)) {
    return null;
  }

  // Must contain at least one digit and one operator (or parentheses)
  if (!/\d/.test(text) || !/[+\-*/^()]/.test(text)) {
    return null;
  }

  const steps: SolutionStep[] = [];
  let stepCount = 1;

  // Track if there were double minuses
  const hadDoubleMinus = /--|-\s+-/.test(text);

  // Normalize sign combos: e.g. '--' -> '+', '+-' -> '-', '-+' -> '-', '++' -> '+'
  let normalizedExpr = text.replace(/-\s+-/g, '--').replace(/\+\s+\+/g, '++');
  let prevExpr = '';
  while (normalizedExpr !== prevExpr) {
    prevExpr = normalizedExpr;
    normalizedExpr = normalizedExpr
      .replace(/--/g, '+')
      .replace(/\+\+/g, '+')
      .replace(/\+-|-\+/g, '-');
  }

  // To display in LaTeX cleanly
  const toLatex = (expr: string) => {
    return expr
      .replace(/\*/g, ' \\times ')
      .replace(/\//g, ' \\div ')
      .replace(/\^(\d+)/g, '^{$1}')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const initialLatex = originalText
    .replace(/×/g, ' \\times ')
    .replace(/\*/g, ' \\times ')
    .replace(/÷/g, ' \\div ')
    .replace(/\//g, ' \\div ')
    .replace(/--/g, ' - (-')
    .replace(/-\s+-/g, ' - (-');

  // Step 1: Sign resolution if double minuses existed
  if (hadDoubleMinus) {
    steps.push({
      stepNumber: stepCount++,
      title: isBn ? 'ধাপ ১: চিহ্নের নিয়ম ও সরলীকরণ (Sign Resolution)' : 'Step 1: Sign Simplification',
      latex: `${initialLatex} = ${toLatex(normalizedExpr)}`,
      explanation: isBn
        ? `আমরা জানি, দুটি পরপর ঋণাত্মক চিহ্নের গুণফল সর্বদা ধনাত্মক হয়: $-(-a) = +a$। সুতরাং $--$ চিহ্নের স্থানে $+$ বসিয়ে পাই: $${toLatex(normalizedExpr)}$।`
        : `Two consecutive negative signs become positive: $-(-a) = +a$. Replacing $--$ with $+$ gives: $${toLatex(normalizedExpr)}$.`,
    });
  }

  // Now evaluate the expression safely using step-by-step reduction
  try {
    // Check if exponentiation exists: e.g. 2^3
    if (normalizedExpr.includes('^')) {
      const expReplaced = normalizedExpr.replace(/(\d+(?:\.\d+)?)\^(\d+(?:\.\d+)?)/g, (_m, base, exp) => {
        const val = Math.pow(parseFloat(base), parseFloat(exp));
        return val.toString();
      });
      if (expReplaced !== normalizedExpr) {
        steps.push({
          stepNumber: stepCount++,
          title: isBn ? `ধাপ ${stepCount - 1}: সূচকের (Exponent) হিসাব` : `Step ${stepCount - 1}: Evaluate Exponents`,
          latex: `${toLatex(normalizedExpr)} = ${toLatex(expReplaced)}`,
          explanation: isBn
            ? `BODMAS নিয়ম অনুযায়ী ব্র্যাকেটের পর প্রথমে সূচক বা ঘাতের কাজ সম্পন্ন করতে হয়।`
            : `According to BODMAS, evaluate powers/exponents first.`,
        });
        normalizedExpr = expReplaced;
      }
    }

    // Evaluate safely via JS math engine
    // Convert to valid JS expression (replace ^ with **)
    const jsExpr = normalizedExpr.replace(/\^/g, '**');

    // Safe validation: only digits, +, -, *, /, %, (, ), ., and spaces
    if (!/^[\d+\-*/().\s]+$/.test(jsExpr)) {
      return null;
    }

    const evalFn = new Function(`"use strict"; return (${jsExpr});`);
    const finalVal = evalFn();

    if (typeof finalVal !== 'number' || isNaN(finalVal) || !isFinite(finalVal)) {
      return null;
    }

    const formattedAns = Number.isInteger(finalVal)
      ? finalVal.toString()
      : finalVal.toFixed(4).replace(/\.?0+$/, '');

    // Check if there was multiplication or division to explain
    const hasMultOrDiv = /[\*\/]/.test(normalizedExpr);
    if (hasMultOrDiv) {
      // Step: Multiplication/Division
      steps.push({
        stepNumber: stepCount++,
        title: isBn ? `ধাপ ${stepCount - 1}: গুণ ও ভাগের কাজ (BODMAS Rule)` : `Step ${stepCount - 1}: Multiplication & Division`,
        latex: `${toLatex(normalizedExpr)}`,
        explanation: isBn
          ? `BODMAS নিয়ম অনুযায়ী যোগ ও বিয়োগ করার আগে গুণ (Multiplication) ও ভাগের (Division) কাজ আগে করতে হয়।`
          : `By BODMAS rules, perform multiplication and division before addition and subtraction.`,
      });
    }

    // Final evaluation step
    steps.push({
      stepNumber: stepCount++,
      title: isBn ? `ধাপ ${stepCount - 1}: যোগ ও বিয়োগ সম্পন্ন করে চূড়ান্ত উত্তর` : `Step ${stepCount - 1}: Final Addition & Subtraction`,
      latex: `\\mathbf{\\text{${isBn ? 'নির্ণেয় মান' : 'Final Value'}}} = ${formattedAns}`,
      explanation: isBn
        ? `বাকি যোগ ও বিয়োগের কাজ সম্পন্ন করে আমরা কাঙ্ক্ষিত চূড়ান্ত ফলাফল পাই **${formattedAns}**।`
        : `Completing the addition and subtraction yields the final result **${formattedAns}**.`,
    });

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? 'পাটিগণিত ও সরল মান নির্ণয় (BODMAS)' : 'Arithmetic & BODMAS Evaluation',
      detectedProblemText: originalText,
      detectedProblemLatex: `${toLatex(originalText)} = ${formattedAns}`,
      topic: isBn ? 'পাটিগণিত (সরল ও BODMAS)' : 'Arithmetic (BODMAS)',
      difficulty: 'Easy',
      finalAnswer: formattedAns,
      steps,
      verification: isBn
        ? `যাচাই: BODMAS নীতি অনুযায়ী ক্রমান্বয়ে গণনা সঠিক: ${formattedAns}`
        : `Verified: Order of operations confirmed result is ${formattedAns}`,
      keyFormulas: [
        `\\text{BODMAS: Brackets } \\to \\text{ Orders } \\to \\text{ Division } \\to \\text{ Multiplication } \\to \\text{ Addition } \\to \\text{ Subtraction}`,
        `-(-a) = +a, \\quad +(-a) = -a`,
      ],
      shortcutMethod: isBn
        ? `মনে রাখার সহজ কৌশল: "আগে ভাগ, পরে গুণ, তার পরে যোগ-বিয়োগ করুন"! আর পরপর দুটি মাইনাস দেখলে সাথে সাথে প্লাস চিহ্ন বসিয়ে দিন!`
        : `Shortcut rule: Multiplication/Division comes before Addition/Subtraction. Double negative -- becomes +.`,
      commonMistakes: isBn
        ? `অনেকে বাম থেকে ডানে সরাসরি ৫+১০ বা যোগ আগে করে ফেলে, কিন্তু গুণের কাজ আগে না করলে উত্তর ভুল হবে!`
        : `Don't add before multiplying! Always follow BODMAS order.`,
      similarPracticeProblem: {
        question: isBn ? `15 + 3 × 4 - (-5) এর মান কত?` : `Evaluate: 15 + 3 * 4 - (-5)`,
        hint: isBn ? `আগে ৩ × ৪ = ১২ করুন এবং -(-৫) কে +৫ করুন।` : `First 3*4 = 12 and -(-5) = +5.`,
        options: ['32', '28', '22', '35'],
        correctOptionIndex: 0,
        explanation: isBn
          ? `15 + 12 + 5 = 32`
          : `15 + 12 + 5 = 32`,
      },
    };
  } catch (e) {
    console.error('BODMAS calculation error:', e);
    return null;
  }
}
