/**
 * Curated Quiz Curriculum & Bank for Mathmate
 * Guarantees instantaneous, zero-fail quiz generation across all math domains
 */

import { QuizData, QuizQuestion } from '../types';

export const OFFLINE_QUIZ_BANK: Record<string, { bn: QuizQuestion[]; en: QuizQuestion[] }> = {
  Algebra: {
    bn: [
      {
        id: 'alg_bn_1',
        question: 'যদি $x + \\frac{1}{x} = 4$ হয়, তবে $x^2 + \\frac{1}{x^2}$ এর মান কত?',
        options: ['14', '16', '18', '12'],
        correctIndex: 0,
        hint: 'সূত্র: $a^2 + b^2 = (a + b)^2 - 2ab$',
        explanation: '$x^2 + \\frac{1}{x^2} = (x + \\frac{1}{x})^2 - 2 \\times x \\times \\frac{1}{x} = 4^2 - 2 = 16 - 2 = 14$',
      },
      {
        id: 'alg_bn_2',
        question: 'সমীকরণ $2x^2 - 8x + 6 = 0$ এর মূলদ্বয় (roots) কত?',
        options: ['x = 1 অথবা x = 3', 'x = 2 অথবা x = 4', 'x = -1 অথবা x = -3', 'x = 3 অথবা x = 6'],
        correctIndex: 0,
        hint: 'উভয় পক্ষকে 2 দিয়ে ভাগ করে মিডল-টার্ম ফ্যাক্টর করুন: $x^2 - 4x + 3 = 0$',
        explanation: '$x^2 - 4x + 3 = 0 \\implies (x - 3)(x - 1) = 0 \\implies x = 3, 1$',
      },
      {
        id: 'alg_bn_3',
        question: '$(a + b) = 7$ এবং $ab = 10$ হলে, $a^2 + b^2$ এর মান কত?',
        options: ['29', '39', '49', '19'],
        correctIndex: 0,
        hint: '$a^2 + b^2 = (a+b)^2 - 2ab$',
        explanation: '$7^2 - 2(10) = 49 - 20 = 29$',
      },
      {
        id: 'alg_bn_4',
        question: 'যদি $3^{x+1} = 81$ হয়, তবে $x$ এর মান কত?',
        options: ['3', '4', '2', '5'],
        correctIndex: 0,
        hint: '$81 = 3^4$, সূচকের নিয়ম অনুযায়ী ভিত্তি সমান হলে ঘাত সমান হয়।',
        explanation: '$3^{x+1} = 3^4 \\implies x + 1 = 4 \\implies x = 3$',
      },
    ],
    en: [
      {
        id: 'alg_en_1',
        question: 'If $x + \\frac{1}{x} = 4$, what is the value of $x^2 + \\frac{1}{x^2}$?',
        options: ['14', '16', '18', '12'],
        correctIndex: 0,
        hint: 'Use formula: $a^2 + b^2 = (a + b)^2 - 2ab$',
        explanation: '$(4)^2 - 2 = 16 - 2 = 14$',
      },
      {
        id: 'alg_en_2',
        question: 'Find the roots of $2x^2 - 8x + 6 = 0$.',
        options: ['x = 1 or x = 3', 'x = 2 or x = 4', 'x = -1 or x = -3', 'x = 3 or x = 6'],
        correctIndex: 0,
        hint: 'Divide by 2 to get $x^2 - 4x + 3 = 0$.',
        explanation: '$(x - 3)(x - 1) = 0 \\implies x = 1, 3$',
      },
    ],
  },

  Trigonometry: {
    bn: [
      {
        id: 'trig_bn_1',
        question: 'যদি $\\tan A = \\frac{4}{3}$ হয়, তবে $\\sin A$ এর মান কত?',
        options: ['4/5', '3/5', '5/4', '3/4'],
        correctIndex: 0,
        hint: 'পিথাগোরাস: অতিভুজ = $\\sqrt{4^2 + 3^2} = 5$',
        explanation: '$\\sin A = \\frac{\\text{লম্ব}}{\\text{অতিভুজ}} = \\frac{4}{5}$',
      },
      {
        id: 'trig_bn_2',
        question: 'মান নির্ণয় করো: $\\sin^2 30^\\circ + \\cos^2 30^\\circ = ?$',
        options: ['1', '0', '1/2', '2'],
        correctIndex: 0,
        hint: 'মৌলিক সূত্র: যেকোনো কোণের জন্য $\\sin^2\\theta + \\cos^2\\theta = 1$',
        explanation: '$(1/2)^2 + (\\sqrt{3}/2)^2 = 1/4 + 3/4 = 1$',
      },
      {
        id: 'trig_bn_3',
        question: 'যদি $\\tan \\theta = 1$ হয় ($0^\\circ < \\theta < 90^\\circ$), তবে $\\theta$ এর মান কত?',
        options: ['45°', '30°', '60°', '90°'],
        correctIndex: 0,
        hint: 'আমরা জানি $\\tan 45^\\circ = 1$',
        explanation: '$\\tan \\theta = \\tan 45^\\circ \\implies \\theta = 45^\\circ$',
      },
      {
        id: 'trig_bn_4',
        question: '$\\sec^2 \\theta - \\tan^2 \\theta$ এর মান কত?',
        options: ['1', '-1', '0', '2'],
        correctIndex: 0,
        hint: 'ত্রিকোণমিতিক অভেদ: $1 + \\tan^2\\theta = \\sec^2\\theta$',
        explanation: '$\\sec^2\\theta - \\tan^2\\theta = 1$',
      },
    ],
    en: [
      {
        id: 'trig_en_1',
        question: 'If $\\tan A = \\frac{4}{3}$, what is the value of $\\sin A$?',
        options: ['4/5', '3/5', '5/4', '3/4'],
        correctIndex: 0,
        hint: 'Hypotenuse = $\\sqrt{4^2 + 3^2} = 5$',
        explanation: '$\\sin A = \\text{opposite}/\\text{hypotenuse} = 4/5$',
      },
      {
        id: 'trig_en_2',
        question: 'What is the value of $\\sin^2 45^\\circ + \\cos^2 45^\\circ$?',
        options: ['1', '0', '1/2', '2'],
        correctIndex: 0,
        hint: 'Identity $\\sin^2\\theta + \\cos^2\\theta = 1$',
        explanation: 'Always equals 1 for any angle.',
      },
    ],
  },

  Geometry: {
    bn: [
      {
        id: 'geom_bn_1',
        question: 'একটি সমকোণী ত্রিভুজের লম্ব 6 সেমি ও ভূমি 8 সেমি হলে, অতিভুজের দৈর্ঘ্য কত?',
        options: ['10 সেমি', '12 সেমি', '14 সেমি', '9 সেমি'],
        correctIndex: 0,
        hint: 'পিথাগোরাস: $c = \\sqrt{a^2 + b^2}$',
        explanation: '$\\text{অতিভুজ} = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = \\sqrt{100} = 10\\text{ সেমি}$',
      },
      {
        id: 'geom_bn_2',
        question: 'একটি বৃত্তের ব্যাসার্ধ 7 সেমি হলে, এর ক্ষেত্রফল কত? ($\\pi = \\frac{22}{7}$)',
        options: ['154 বর্গ সেমি', '44 বর্গ সেমি', '88 বর্গ সেমি', '176 বর্গ সেমি'],
        correctIndex: 0,
        hint: 'ক্ষেত্রফল = $\\pi r^2$',
        explanation: '$\\text{ক্ষেত্রফল} = \\frac{22}{7} \\times 7^2 = 22 \\times 7 = 154\\text{ বর্গ সেমি}$',
      },
      {
        id: 'geom_bn_3',
        question: 'একটি ত্রিভুজের তিন কোণের অনুপাত 1 : 2 : 3 হলে, বৃহত্তম কোণটির মান কত?',
        options: ['90°', '60°', '120°', '75°'],
        correctIndex: 0,
        hint: 'ত্রিভুজের তিন কোণের সমষ্টি = 180°',
        explanation: '$x + 2x + 3x = 180^\\circ \\implies 6x = 180^\\circ \\implies x = 30^\\circ$। বৃহত্তম কোণ = $3 \\times 30^\\circ = 90^\\circ$',
      },
    ],
    en: [
      {
        id: 'geom_en_1',
        question: 'In a right triangle, perpendicular is 6 cm and base is 8 cm. What is the hypotenuse?',
        options: ['10 cm', '12 cm', '14 cm', '9 cm'],
        correctIndex: 0,
        hint: 'Pythagoras theorem: $c = \\sqrt{6^2 + 8^2}$',
        explanation: '$\\sqrt{36 + 64} = \\sqrt{100} = 10\\text{ cm}$',
      },
    ],
  },

  Calculus: {
    bn: [
      {
        id: 'calc_bn_1',
        question: '$\\frac{d}{dx}(5x^3 - 4x + 7)$ এর অন্তরক (derivative) কত?',
        options: ['15x^2 - 4', '15x^2 + 4', '5x^2 - 4', '15x^3 - 4'],
        correctIndex: 0,
        hint: 'পাওয়ার রুল: $\\frac{d}{dx}(x^n) = n x^{n-1}$',
        explanation: '$5(3x^2) - 4(1) + 0 = 15x^2 - 4$',
      },
      {
        id: 'calc_bn_2',
        question: 'মান নির্ণয় করো: $\\int (3x^2 + 2x) dx$',
        options: ['x^3 + x^2 + C', '3x^3 + 2x^2 + C', '6x + 2 + C', 'x^3 + 2x^2 + C'],
        correctIndex: 0,
        hint: 'ইন্টিগ্রেশন সূত্র: $\\int x^n dx = \\frac{x^{n+1}}{n+1} + C$',
        explanation: '$3\\frac{x^3}{3} + 2\\frac{x^2}{2} + C = x^3 + x^2 + C$',
      },
    ],
    en: [
      {
        id: 'calc_en_1',
        question: 'Find $\\frac{d}{dx}(5x^3 - 4x + 7)$',
        options: ['15x^2 - 4', '15x^2 + 4', '5x^2 - 4', '15x^3 - 4'],
        correctIndex: 0,
        hint: 'Power rule: $\\frac{d}{dx}(x^n) = n x^{n-1}$',
        explanation: '$15x^2 - 4$',
      },
    ],
  },

  Arithmetic: {
    bn: [
      {
        id: 'arith_bn_1',
        question: 'একটি দ্রব্য 500 টাকায় কিনে 600 টাকায় বিক্রয় করলে শতকরা কত লাভ হবে?',
        options: ['20%', '25%', '10%', '15%'],
        correctIndex: 0,
        hint: 'শতকরা লাভ = (মোট লাভ / ক্রয়মূল্য) × 100',
        explanation: 'লাভ = $600 - 500 = 100$ টাকা। লাভ% = $\\frac{100}{500} \\times 100 = 20\\%$',
      },
      {
        id: 'arith_bn_2',
        question: '12, 18 এবং 24 এর গ.সা.গু. (H.C.F.) কত?',
        options: ['6', '3', '12', '72'],
        correctIndex: 0,
        hint: 'সবচেয়ে বড় যে সংখ্যাটি দিয়ে 12, 18, 24 নিঃশেষে বিভাজ্য।',
        explanation: '$12 = 6 \\times 2, 18 = 6 \\times 3, 24 = 6 \\times 4$। সাধারণ বৃহত্তম গুণনীয়ক = 6',
      },
      {
        id: 'arith_bn_3',
        question: '10 জন লোক একটি কাজ 6 দিনে করতে পারলে, 15 জন লোক ওই কাজটি কত দিনে করতে পারবে?',
        options: ['4 দিনে', '5 দিনে', '3 দিনে', '8 দিনে'],
        correctIndex: 0,
        hint: 'ঐকিক নিয়ম: লোক বাড়লে দিন কমে ($M_1 D_1 = M_2 D_2$)',
        explanation: '$10 \\times 6 = 15 \\times D \\implies 60 / 15 = 4$ দিন',
      },
    ],
    en: [
      {
        id: 'arith_en_1',
        question: 'A product bought for $500 is sold for $600. What is the profit percentage?',
        options: ['20%', '25%', '10%', '15%'],
        correctIndex: 0,
        hint: 'Profit% = (Profit / Cost) * 100',
        explanation: '$(100 / 500) * 100 = 20%',
      },
    ],
  },
};

export function getQuizForTopic(topic: string, language: 'bn' | 'en' = 'bn'): QuizData {
  // Normalize topic key
  let key = 'Algebra';
  if (/trig/i.test(topic) || /ত্রিকোণ/i.test(topic)) key = 'Trigonometry';
  else if (/geom/i.test(topic) || /জ্যামিতি/i.test(topic)) key = 'Geometry';
  else if (/calc/i.test(topic) || /ক্যালকুলাস/i.test(topic)) key = 'Calculus';
  else if (/arith/i.test(topic) || /পাটিগণিত/i.test(topic) || /লাভ/i.test(topic)) key = 'Arithmetic';

  const categoryQuestions = OFFLINE_QUIZ_BANK[key] || OFFLINE_QUIZ_BANK['Algebra'];
  const questions = (language === 'bn' ? categoryQuestions.bn : categoryQuestions.en) || categoryQuestions.bn;

  // Shuffle questions slightly for variety
  const shuffled = [...questions].sort(() => 0.5 - Math.random());

  return {
    topic: language === 'bn' ? `${key} প্র্যাকটিস কুইজ` : `${key} Practice Quiz`,
    questions: shuffled,
  };
}
