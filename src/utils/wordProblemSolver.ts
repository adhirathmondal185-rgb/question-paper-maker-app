// Comprehensive Word Problem Mathematical Engine for Bengali & English Math Problems
// Specializes in HCF/GCD (গ.সা.গু.), LCM (ল.সা.গু.), Unitary Method (ঐকিক নিয়ম),
// Percentages, Profit & Loss, Ratios, Averages, and Geometry.

import type { SolvedProblem } from '../types.ts';

// Helper: Convert Bengali digits (০-৯) to English digits (0-9)
export function normalizeBengaliDigits(str: string): string {
  const bnToEnMap: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return str.replace(/[০-৯]/g, (digit) => bnToEnMap[digit] || digit);
}

// Helper: GCD of two numbers
export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

// Helper: LCM of two numbers
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a * b)) / gcd(a, b);
}

// Helper: Prime factorization
export function getPrimeFactors(n: number): number[] {
  let num = Math.abs(Math.round(n));
  const factors: number[] = [];
  while (num % 2 === 0) {
    factors.push(2);
    num = Math.floor(num / 2);
  }
  for (let i = 3; i <= Math.sqrt(num); i += 2) {
    while (num % i === 0) {
      factors.push(i);
      num = Math.floor(num / i);
    }
  }
  if (num > 2) {
    factors.push(num);
  }
  return factors;
}

// Helper: All factors of a number
export function getAllFactors(n: number): number[] {
  const num = Math.abs(Math.round(n));
  const factors: number[] = [];
  for (let i = 1; i <= num; i++) {
    if (num % i === 0) factors.push(i);
  }
  return factors;
}

export function solveWordProblem(rawInput: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  if (!rawInput || !rawInput.trim()) return null;

  const originalText = rawInput.trim();
  const normalized = normalizeBengaliDigits(originalText).toLowerCase();
  const isBn = language === 'bn';

  // Extract all positive integers from the text
  const numbersMatch = normalized.match(/\b\d+(?:\.\d+)?\b/g);
  const numbers = numbersMatch ? numbersMatch.map(Number).filter((n) => !isNaN(n) && n > 0) : [];

  // --------------------------------------------------------------------------
  // Special Case 0.1: Co-prime check (পরস্পর মৌলিক কিনা)
  // e.g. "প্রতিক্ষেত্রে নীচের সংখ্যাগুলি পরস্পর মৌলিক কিনা দেখি: ৯, ৮" or "৭, ১৩" or "১৫, ২৫"
  // --------------------------------------------------------------------------
  if (normalized.includes('পরস্পর মৌলিক') || normalized.includes('co-prime') || normalized.includes('coprime')) {
    if (numbers.length >= 2) {
      const a = Math.round(numbers[0]);
      const b = Math.round(numbers[1]);
      const g = gcd(a, b);
      const isCoPrime = g === 1;
      const factorsA = getAllFactors(a);
      const factorsB = getAllFactors(b);

      const finalAnswer = isCoPrime
        ? (isBn ? `${a} ও ${b} সংখ্যা দুটি পরস্পর মৌলিক` : `${a} and ${b} are co-prime`)
        : (isBn ? `${a} ও ${b} সংখ্যা দুটি পরস্পর মৌলিক নয় (কারণ এদের গ.সা.গু. ${g})` : `${a} and ${b} are not co-prime (HCF = ${g})`);

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: পরস্পর মৌলিক সংখ্যার সংজ্ঞা' : 'Step 1: Definition of Co-prime Numbers',
          latex: `\\text{${isBn ? 'শর্ত: গ.সা.গু.' : 'Condition: HCF'}}(a, b) = 1`,
          explanation: isBn
            ? `দুটি সংখ্যার সাধারণ গুণনীয়ক যদি কেবল ১ হয় (অর্থাৎ তাদের গ.সা.গু. = ১), তবে সংখ্যা দুটিকে পরস্পর মৌলিক (Co-prime) বলা হয়।`
            : `Two numbers are co-prime if their only common positive factor is 1 (i.e. HCF = 1).`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: সংখ্যা দুটির গুণনীয়কসমূহ' : 'Step 2: Find Factors',
          latex: `${a} \\text{ ${isBn ? 'এর গুণনীয়ক' : 'factors'}}: \\{${factorsA.join(', ')}\\} \\\\ ${b} \\text{ ${isBn ? 'এর গুণনীয়ক' : 'factors'}}: \\{${factorsB.join(', ')}\\}`,
          explanation: isBn
            ? `${a}-এর গুণনীয়ক হলো ${factorsA.join(', ')} এবং ${b}-এর গুণনীয়ক হলো ${factorsB.join(', ')}।`
            : `Factors of ${a}: ${factorsA.join(', ')}. Factors of ${b}: ${factorsB.join(', ')}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: সাধারণ গুণনীয়ক ও গ.সা.গু. নির্ণয়' : 'Step 3: Common Factors & HCF',
          latex: `\\text{HCF}(${a}, ${b}) = ${g}`,
          explanation: isBn
            ? `এখানে সাধারণ গুণনীয়ক হলো ${isCoPrime ? 'কেবল ১' : factorsA.filter(f => factorsB.includes(f)).join(', ')}। অর্থাৎ গ.সা.গু. হলো $${g}$।`
            : `Common factors: ${factorsA.filter(f => factorsB.includes(f)).join(', ')}. Thus HCF = ${g}.`,
        },
        {
          stepNumber: 4,
          title: isBn ? 'ধাপ ৪: সিদ্ধান্ত ও চূড়ান্ত উত্তর' : 'Step 4: Conclusion & Final Answer',
          latex: isCoPrime ? `\\mathbf{\\text{${isBn ? 'পরস্পর মৌলিক' : 'Co-prime'}}}` : `\\mathbf{\\text{${isBn ? 'পরস্পর মৌলিক নয়' : 'Not Co-prime'}}}`,
          explanation: isBn
            ? `যেহেতু এদের গ.সা.গু. ${isCoPrime ? '১, তাই এরা পরস্পর মৌলিক।' : `${g} (১ এর বেশি), তাই এরা পরস্পর মৌলিক নয়।`}`
            : `Since HCF is ${g}, they are ${isCoPrime ? 'co-prime.' : 'not co-prime.'}`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `পরস্পর মৌলিক সংখ্যা যাচাই (${a} ও ${b})` : `Co-prime Verification (${a} & ${b})`,
        detectedProblemText: originalText,
        detectedProblemLatex: `\\text{HCF}(${a}, ${b}) = ${g} \\implies \\text{${isCoPrime ? 'Co-prime' : 'Not Co-prime'}}`,
        topic: isBn ? 'পাটিগণিত (মৌলিক ও পরস্পর মৌলিক)' : 'Arithmetic (Co-prime)',
        difficulty: 'Easy',
        finalAnswer,
        steps,
        verification: isBn ? `গ.সা.গু. = ${g}` : `HCF = ${g}`,
        keyFormulas: [`\\text{HCF}(a, b) = 1 \\iff a, b \\text{ are co-prime}`],
      };
    }
  }

  // --------------------------------------------------------------------------
  // Special Case 0.2: Oil Tins / Kerosene & Petrol problem
  // e.g. "৭৫ লিটার কেরোসিন তেল ও ২৫ লিটার পেট্রোল সমান মাপের টিনে এমনভাবে ভর্তি করে রাখতে হবে যাতে দু-প্রকার তেল মিশে না যায়। কমপক্ষে কতগুলি টিনে তা করা যাবে? প্রতিটিনে কত লিটার তেল ধরবে?"
  // --------------------------------------------------------------------------
  const isOilTin = (normalized.includes('তেল') || normalized.includes('কেরোসিন') || normalized.includes('পেট্রোল') || normalized.includes('টিন')) &&
                   (normalized.includes('সমান মাপের') || normalized.includes('মিশে না যায়') || normalized.includes('কমপক্ষে কতগুলি') || normalized.includes('প্রতিটিনে'));

  if (isOilTin && numbers.length >= 2) {
    const val1 = Math.round(numbers[0]);
    const val2 = Math.round(numbers[1]);
    const canCapacity = gcd(val1, val2);
    const cans1 = val1 / canCapacity;
    const cans2 = val2 / canCapacity;
    const totalCans = cans1 + cans2;

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: সমস্যার বিশ্লেষণ ও গ.সা.গু. নির্ধারণ' : 'Step 1: Problem Analysis & HCF Requirement',
        latex: `\\text{${isBn ? 'প্রতি টিনের সর্বোচ্চ ধারণক্ষমতা' : 'Can Capacity'}} = \\text{HCF}(${val1}, ${val2})`,
        explanation: isBn
          ? `তেল না মিশিয়ে সবচেয়ে কম সংখ্যক টিনে রাখতে হলে প্রতিটি টিনে সবচেয়ে বেশি পরিমাণে তেল ধরতে হবে। অর্থাৎ ${val1} ও ${val2}-এর গরিষ্ঠ সাধারণ গুণনীয়ক (গ.সা.গু.) নির্ণয় করতে হবে।`
          : `To minimize the number of cans without mixing, each can must hold the maximum possible equal volume. That is HCF(${val1}, ${val2}).`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: গ.সা.গু. নির্ণয় (প্রতি টিনে তেল)' : 'Step 2: Calculate HCF (Capacity per Can)',
        latex: `${val1} = ${canCapacity} \\times ${cans1}, \\quad ${val2} = ${canCapacity} \\times ${cans2} \\implies \\text{HCF} = ${canCapacity}`,
        explanation: isBn
          ? `${val1} এবং ${val2} এর গ.সা.গু. হলো $${canCapacity}$। অর্থাৎ প্রতি টিনে তেল ধরবে **${canCapacity} লিটার**।`
          : `The HCF of ${val1} and ${val2} is ${canCapacity}. So each can will hold **${canCapacity} liters**.`,
      },
      {
        stepNumber: 3,
        title: isBn ? 'ধাপ ৩: প্রয়োজনীয় টিনের সংখ্যা হিসাব' : 'Step 3: Calculate Required Number of Cans',
        latex: `\\text{${isBn ? 'কেরোসিনের জন্য টিন' : 'Kerosene cans'}} = \\frac{${val1}}{${canCapacity}} = ${cans1} \\\\ \\text{${isBn ? 'পেট্রোলের জন্য টিন' : 'Petrol cans'}} = \\frac{${val2}}{${canCapacity}} = ${cans2}`,
        explanation: isBn
          ? `${val1} লিটারের জন্য লাগবে $${val1} \\div ${canCapacity} = ${cans1}$ টি টিন এবং ${val2} লিটারের জন্য লাগবে $${val2} \\div ${canCapacity} = ${cans2}$ টি টিন।`
          : `For ${val1}L: ${val1}/${canCapacity} = ${cans1} cans. For ${val2}L: ${val2}/${canCapacity} = ${cans2} cans.`,
      },
      {
        stepNumber: 4,
        title: isBn ? 'ধাপ ৪: মোট টিন ও চূড়ান্ত উত্তর' : 'Step 4: Total Minimum Cans & Conclusion',
        latex: `\\text{${isBn ? 'মোট টিনের সংখ্যা' : 'Total Cans'}} = ${cans1} + ${cans2} = ${totalCans} \\text{ ${isBn ? 'টি' : ''}}`,
        explanation: isBn
          ? `সুতরাং প্রতি টিনে **${canCapacity} লিটার** তেল ধরবে এবং কমপক্ষে **${totalCans}টি** টিন লাগবে।`
          : `Therefore, each can holds **${canCapacity} liters**, and minimum **${totalCans} cans** are required.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `সমান মাপের টিনে তেল বণ্টনের হিসাব` : `Oil Can Capacity & Count Calculation`,
      detectedProblemText: originalText,
      detectedProblemLatex: `\\text{HCF}(${val1}, ${val2}) = ${canCapacity}\\text{ L}, \\quad \\text{Total Cans} = ${totalCans}`,
      topic: isBn ? 'পাটিগণিত (গ.সা.গু. ও ঐকিক নিয়ম)' : 'Arithmetic (HCF & Unitary)',
      difficulty: 'Medium',
      finalAnswer: isBn
        ? `প্রতিটিনে ${canCapacity} লিটার তেল ধরবে এবং কমপক্ষে ${totalCans}টি টিন লাগবে`
        : `Each can holds ${canCapacity} L, minimum ${totalCans} cans needed`,
      steps,
      verification: isBn ? `${cans1} × ${canCapacity} = ${val1} লিটার এবং ${cans2} × ${canCapacity} = ${val2} লিটার (সম্পূর্ণ সঠিক)` : `Verified: ${cans1}*${canCapacity}=${val1}, ${cans2}*${canCapacity}=${val2}`,
      keyFormulas: [
        `\\text{ধারণক্ষমতা} = \\text{HCF}(A, B)`,
        `\\text{মোট পাত্র} = \\frac{A}{\\text{HCF}} + \\frac{B}{\\text{HCF}}`,
      ],
      shortcutMethod: isBn
        ? `শর্টকাট: ৭৫ ও ২৫ এর মধ্যে ৭৫ সংখ্যাটি ২৫ দ্বারা সরাসরি বিভাজ্য। তাই গ.সা.গু সরাসরি ২৫ লিটার! আর টিন লাগবে: ৩ + ১ = ৪টি। মাত্র ৫ সেকেন্ডে উত্তর বের করা সম্ভব!`
        : `Shortcut: 75 is divisible by 25, so HCF is directly 25. Cans = 75/25 + 25/25 = 4.`,
    };
  }

  // --------------------------------------------------------------------------
  // 1. HCF / GCD / গ.সা.গু. (সর্বাধিক বণ্টন / সমান ভাগে ভাগ / বৃহত্তম সংখ্যা / গুণনীয়ক)
  // --------------------------------------------------------------------------
  const isHcfQuery =
    /সর্বাধিক|সবচেয়ে\s*বেশি|সবচেয়ে\s*বড়|বৃহত্তম|গরিষ্ঠ|গ[\.\s]*সা[\.\s]*গু|গসাগু|গুণনীয়ক|মৌলিক\s*উৎপাদক|সমান\s*ভাগে\s*ভাগ|ভাগ\s*করা\s*যাবে|maximum|greatest|highest|largest|hcf|gcd|greatest\s*number/i.test(
      normalized
    );

  if (isHcfQuery && numbers.length >= 2) {
    // Take the distinct integers
    const intNums = numbers.map((n) => Math.round(n)).filter((n) => n > 0);
    const uniqueNums = Array.from(new Set(intNums));

    if (uniqueNums.length >= 2) {
      // Calculate overall GCD
      const resultGcd = uniqueNums.reduce((acc, curr) => gcd(acc, curr));

      // Extract item names if mentioned (e.g. লিচু, কালো জাম, আম, কমলা, আপেল, পেন্সিল, ইত্যাদি)
      const itemNames: string[] = [];
      const itemKeywords = [
        'লিচু', 'কালো জাম', 'জাম', 'আম', 'কলা', 'কমলা', 'আপেল', 'পেয়ারা', 'মিষ্টি',
        'পেন্সিল', 'খাতা', 'কলম', 'বই', 'চকলেট', 'টাকা', 'ফুটবল', 'মার্বেল'
      ];
      for (const item of itemKeywords) {
        if (originalText.includes(item)) {
          itemNames.push(item);
        }
      }

      // Format prime factorizations
      const factorizations = uniqueNums.map((n) => {
        const factors = getPrimeFactors(n);
        return {
          num: n,
          factors,
          factorStr: factors.length > 0 ? factors.join(' \\times ') : n.toString(),
        };
      });

      const isDistribution = /ভাগ\s*করা|জন|মানুষ|বণ্টন|বিতরণ|ব্যক্তি|পাবে/i.test(normalized);

      // Steps generation
      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: সমস্যার গাণিতিক বিশ্লেষণ' : 'Step 1: Problem Analysis & Identification',
          latex: `\\text{${isBn ? (isDistribution ? 'নির্ণেয় সর্বাধিক সংখ্যা' : 'গ.সা.গু.') : 'HCF'}} = \\text{HCF}(${uniqueNums.join(', ')})`,
          explanation: isBn
            ? (isDistribution
                ? `এখানে প্রদত্ত উপাদানগুলো (${uniqueNums.join(' ও ')}) কোনোটি না ভেঙে সর্বাধিক কত জনের মধ্যে সমান ভাগে ভাগ করা যাবে, তা জানতে হলে সংখ্যাগুলির গরিষ্ঠ সাধারণ গুণনীয়ক (গ.সা.গু. বা HCF) নির্ণয় করতে হবে।`
                : `প্রদত্ত সংখ্যাগুলোর (${uniqueNums.join(', ')}) গরিষ্ঠ সাধারণ গুণনীয়ক (গ.সা.গু. বা HCF) নির্ণয় করতে হবে।`)
            : `Calculate the Highest Common Factor (HCF / GCD) of ${uniqueNums.join(', ')}.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: মৌলিক উৎপাদক বা ভাগ পদ্ধতিতে গ.সা.গু নির্ণয়' : 'Step 2: Prime Factorization / Division Method',
          latex: factorizations.map((f) => `${f.num} = ${f.factorStr}`).join(' \\\\ \n') +
            `\\\\ \\implies \\text{${isBn ? 'গ.সা.গু.' : 'HCF'}} = ${resultGcd}`,
          explanation: isBn
            ? `সংখ্যাগুলোর সাধারণ মৌলিক উৎপাদকগুলো চিহ্নিত করে গুণ করলে গ.সা.গু পাওয়া যায় $${resultGcd}$।${
                uniqueNums.length === 2 && Math.max(...uniqueNums) % Math.min(...uniqueNums) === 0
                  ? ` (উল্লেখ্য: ${Math.max(...uniqueNums)} সংখ্যাটি ${Math.min(...uniqueNums)} দ্বারা বিভাজ্য হওয়ায় সরাসরি গ.সা.গু = ${resultGcd})`
                  : ''
              }`
            : `Finding common prime factors gives HCF = ${resultGcd}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? (isDistribution ? 'ধাপ ৩: বণ্টন ও অংশীদারিত্বের হিসাব' : 'ধাপ ৩: উৎপাদক বিশ্লেষণ') : 'Step 3: Verification Analysis',
          latex: uniqueNums.map((n) => `\\frac{${n}}{${resultGcd}} = ${n / resultGcd}`).join(' \\quad \\text{এবং} \\quad '),
          explanation: isBn
            ? (isDistribution
                ? `প্রত্যেক ব্যক্তি সমান ভাগে পাবে:\n` +
                  uniqueNums
                    .map((n, idx) => {
                      const label = itemNames[idx] || (isBn ? `আইটেম ${idx + 1}` : `Item ${idx + 1}`);
                      return `• ${label}: $${n} \\div ${resultGcd} = ${n / resultGcd}$ টি`;
                    })
                    .join('\n')
                : `প্রতিটি সংখ্যাকে $${resultGcd}$ দ্বারা ভাগ করলে কোনো ভাগশেষ থাকে না।`)
            : `Each share: ` + uniqueNums.map((n) => `${n} / ${resultGcd} = ${n / resultGcd}`).join(', '),
        },
        {
          stepNumber: 4,
          title: isBn ? 'ধাপ ৪: চূড়ান্ত উত্তর' : 'Step 4: Final Conclusion',
          latex: isDistribution
            ? `\\mathbf{\\text{${isBn ? 'সর্বাধিক সংখ্যা' : 'Maximum number'}}} = ${resultGcd}`
            : `\\mathbf{\\text{${isBn ? 'নির্ণেয় গ.সা.গু.' : 'HCF'}}} = ${resultGcd}`,
          explanation: isBn
            ? (isDistribution
                ? `সুতরাং সর্বাধিক ${resultGcd} জনের মধ্যে উপাদানগুলো সমান ভাগে ভাগ করে দেওয়া যাবে।`
                : `সুতরাং নির্ণেয় গ.সা.গু. হলো ${resultGcd}।`)
            : `Therefore, HCF = ${resultGcd}.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn
          ? (isDistribution ? `গ.সা.গু. (HCF) - সর্বাধিক বণ্টন নির্ণয়` : `গ.সা.গু. (HCF) নির্ণয়: ${uniqueNums.join(', ')}`)
          : `HCF / GCD Calculation: ${uniqueNums.join(', ')}`,
        detectedProblemText: originalText,
        detectedProblemLatex: `\\text{HCF}(${uniqueNums.join(', ')}) = ${resultGcd}`,
        topic: isBn ? 'পাটিগণিত (গ.সা.গু. ও ল.সা.গু.)' : 'Arithmetic (HCF & LCM)',
        difficulty: 'Easy',
        finalAnswer: isBn
          ? (isDistribution ? `সর্বাধিক ${resultGcd} জনের মধ্যে` : `গ.সা.গু. = ${resultGcd}`)
          : `HCF = ${resultGcd}`,
        steps,
        verification: isBn
          ? uniqueNums.map((n) => `${resultGcd} \\times ${n / resultGcd} = ${n}`).join(' এবং ') + ' (ভাগশেষ শূন্য)'
          : `Verified: ${uniqueNums.map((n) => `${resultGcd} * ${n / resultGcd} = ${n}`).join(', ')}`,
        keyFormulas: [
          `\\text{HCF}(a, b) = \\text{গরিষ্ঠ সাধারণ গুণনীয়ক (Greatest Common Divisor)}`,
          `\\text{ভাগশেষ শূন্য হলে: } a = b \\times q`,
        ],
        shortcutMethod: isBn
          ? `শর্টকাট নিয়ম: দুটি সংখ্যার মধ্যে বড়টি যদি ছোটটি দিয়ে নিঃশেষে বিভাজ্য হয়, তবে ছোট সংখ্যাটিই হলো সরাসরি গ.সা.গু! (${Math.max(...uniqueNums)} ÷ ${Math.min(...uniqueNums)} = ${Math.max(...uniqueNums) / Math.min(...uniqueNums)}, তাই উত্তর = ${resultGcd})`
          : `Shortcut: Since ${Math.max(...uniqueNums)} is divisible by ${Math.min(...uniqueNums)}, HCF is directly ${resultGcd}.`,
        commonMistakes: isBn
          ? `ভুল করে ল.সা.গু (LCM) বের করবেন না; "সর্বাধিক", "বৃহত্তম", "সবচেয়ে বেশি" বা "সমান ভাগে ভাগ" বলা থাকলে সবসময় গ.সা.গু (HCF) করতে হয়!`
          : `Do not compute LCM. Whenever keywords like "maximum", "greatest", or "divide equally" appear, compute HCF.`,
        similarPracticeProblem: {
          question: isBn
            ? `সর্বাধিক কত জনের মধ্যে ২৪টি আম ও ৩৬টি কলা সমান ভাগে ভাগ করা যাবে?`
            : `What is the maximum number of people among whom 24 mangoes and 36 bananas can be distributed equally?`,
          hint: isBn ? `২৪ এবং ৩৬ এর গ.সা.গু (HCF) নির্ণয় করুন।` : `Find the HCF of 24 and 36.`,
          options: ['১২ জন', '৬ জন', '১৮ জন', '৮ জন'],
          correctOptionIndex: 0,
          explanation: `HCF(24, 36) = 12`,
        },
      };
    }
  }

  // --------------------------------------------------------------------------
  // 2. LCM / ল.সা.গু. (ক্ষুদ্রতম সংখ্যা / ঘণ্টা একসাথে বাজবে / পুনরায় মিলিত)
  // --------------------------------------------------------------------------
  const isLcmQuery =
    /ক্ষুদ্রতম|সবচেয়ে\s*কম|সর্বনিম্ন|ল\.?সা\.?গু|লসাগু|একসাথে\s*বাজবে|পুনরায়\s*মিলিত|ন্যূনতম|least|minimum|smallest|lcm/i.test(
      normalized
    );

  if (isLcmQuery && numbers.length >= 2) {
    const intNums = numbers.map((n) => Math.round(n)).filter((n) => n > 0);
    const uniqueNums = Array.from(new Set(intNums));

    if (uniqueNums.length >= 2) {
      const resultLcm = uniqueNums.reduce((acc, curr) => lcm(acc, curr));

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: সমস্যার গাণিতিক বিশ্লেষণ' : 'Step 1: Problem Identification',
          latex: `\\text{${isBn ? 'নির্ণেয় মান' : 'Target Value'}} = \\text{LCM}(${uniqueNums.join(', ')})`,
          explanation: isBn
            ? `যেহেতু "ক্ষুদ্রতম সংখ্যা" বা "একসাথে মিলিত হওয়ার" সময় জানতে চাওয়া হয়েছে, তাই প্রদত্ত সংখ্যাগুলির লঘিষ্ঠ সাধারণ গুণিতক (ল.সা.গু. বা LCM) বের করতে হবে।`
            : `To find the minimum value or simultaneous recurrence, compute the Least Common Multiple (LCM).`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: ল.সা.গু. নির্ণয়' : 'Step 2: Calculate LCM',
          latex: `\\text{LCM}(${uniqueNums.join(', ')}) = ${resultLcm}`,
          explanation: isBn
            ? `সংখ্যাগুলোর সাধারণ ও অনন্য মৌলিক উৎপাদকগুলোর সর্বোচ্চ ঘাতের গুণফল হলো $${resultLcm}$।`
            : `The product of prime factors at highest powers yields ${resultLcm}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: চূড়ান্ত উত্তর' : 'Step 3: Final Answer',
          latex: `\\mathbf{\\text{${isBn ? 'নির্ণেয় ল.সা.গু.' : 'LCM'}}} = ${resultLcm}`,
          explanation: isBn ? `সুতরাং উত্তর হলো ${resultLcm}।` : `Hence the answer is ${resultLcm}.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `ল.সা.গু. (LCM) নির্ণয়` : `LCM Calculation`,
        detectedProblemText: originalText,
        detectedProblemLatex: `\\text{LCM}(${uniqueNums.join(', ')}) = ${resultLcm}`,
        topic: isBn ? 'পাটিগণিত (ল.সা.গু.)' : 'Arithmetic (LCM)',
        difficulty: 'Medium',
        finalAnswer: resultLcm.toString(),
        steps,
        verification: isBn
          ? uniqueNums.map((n) => `${resultLcm} \\div ${n} = ${resultLcm / n}`).join(', ') + ' (সবকটি পূর্ণসংখ্যা)'
          : `Verified: ${resultLcm} is divisible by all.`,
        keyFormulas: [`\\text{LCM}(a, b) = \\frac{a \\times b}{\\text{HCF}(a, b)}`],
      };
    }
  }

  // --------------------------------------------------------------------------
  // 3. Unitary Method / ঐকিক নিয়ম (যেমন: ৫ টি কলমের দাম ৫০ টাকা হলে ৮ টির দাম কত?)
  // --------------------------------------------------------------------------
  const unitaryMatch = normalized.match(/(\d+)\s*(?:টি|টাকা|জন|মিটার|কেজি|গ্রাম|লিটার).+?(\d+(?:\.\d+)?)\s*(?:টি|টাকা|জন|মিটার|কেজি|গ্রাম|লিটার).+?(\d+)/i);
  if (unitaryMatch && /দাম|টাকা|মূল্য|কত|cost|price/i.test(normalized)) {
    const count1 = parseFloat(unitaryMatch[1]);
    const price1 = parseFloat(unitaryMatch[2]);
    const count2 = parseFloat(unitaryMatch[3]);

    if (count1 > 0 && price1 > 0 && count2 > 0) {
      const unitPrice = price1 / count1;
      const finalPrice = unitPrice * count2;
      const formattedFinal = Number.isInteger(finalPrice) ? finalPrice.toString() : finalPrice.toFixed(2);

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: ১টি এককের মান নির্ণয়' : 'Step 1: Find Unit Value',
          latex: `\\text{${isBn ? '১টির দাম' : 'Unit Price'}} = \\frac{${price1}}{${count1}} = ${Number.isInteger(unitPrice) ? unitPrice : unitPrice.toFixed(2)}`,
          explanation: isBn
            ? `${count1} টির দাম ${price1} টাকা হলে, ১টির দাম কম হবে। তাই ${price1}-কে ${count1} দিয়ে ভাগ করতে হবে।`
            : `Cost of 1 unit = ${price1} / ${count1} = ${unitPrice}.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: প্রার্থিত পরিমাণের মান নির্ণয়' : 'Step 2: Calculate for Target Quantity',
          latex: `${count2} \\times ${Number.isInteger(unitPrice) ? unitPrice : unitPrice.toFixed(2)} = ${formattedFinal}`,
          explanation: isBn
            ? `১টির দাম পেয়ে গেলে ${count2} টির মোট দাম পেতে ১টির দামকে ${count2} দিয়ে গুণ করতে হবে।`
            : `Multiply unit price by ${count2} to get total.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: চূড়ান্ত উত্তর' : 'Step 3: Final Answer',
          latex: `\\text{${isBn ? 'মোট দাম' : 'Total Cost'}} = ${formattedFinal}`,
          explanation: isBn ? `সুতরাং নির্ণেয় দাম হলো ${formattedFinal} টাকা।` : `Hence, the total price is ${formattedFinal}.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? 'ঐকিক নিয়ম (Unitary Method)' : 'Unitary Method Problem',
        detectedProblemText: originalText,
        detectedProblemLatex: `\\frac{${price1}}{${count1}} \\times ${count2} = ${formattedFinal}`,
        topic: isBn ? 'পাটিগণিত (ঐকিক নিয়ম)' : 'Arithmetic',
        difficulty: 'Easy',
        finalAnswer: `${formattedFinal}${isBn ? ' টাকা' : ''}`,
        steps,
        verification: `${formattedFinal} / ${count2} = ${unitPrice}`,
        keyFormulas: [`\\text{মোট মান} = \\frac{\\text{প্রদত্ত মান}}{\\text{প্রদত্ত একক}} \\times \\text{প্রার্থিত একক}`],
      };
    }
  }

  // --------------------------------------------------------------------------
  // 4. Percentage / শতকরা (যেমন: ৫০০ এর ২০% কত?)
  // --------------------------------------------------------------------------
  const pctMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:এর|of)\s*(\d+(?:\.\d+)?)\s*%/i) ||
                   normalized.match(/(\d+(?:\.\d+)?)\s*%\s*(?:এর|of)\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const val = parseFloat(pctMatch[1]);
    const pct = parseFloat(pctMatch[2]);
    const answer = (val * pct) / 100;
    const formattedAns = Number.isInteger(answer) ? answer.toString() : answer.toFixed(2);

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? 'শতকরা (Percentage) নির্ণয়' : 'Percentage Calculation',
      detectedProblemText: originalText,
      detectedProblemLatex: `${val} \\times \\frac{${pct}}{100} = ${formattedAns}`,
      topic: isBn ? 'পাটিগণিত (শতকরা)' : 'Arithmetic (Percentage)',
      difficulty: 'Easy',
      finalAnswer: formattedAns,
      steps: [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: শতকরার ভগ্নাংশ রূপ' : 'Step 1: Convert Percentage to Fraction',
          latex: `${pct}\\% = \\frac{${pct}}{100}`,
          explanation: isBn ? `${pct}% এর অর্থ হলো প্রতি ১০০ তে ${pct} ভাগ।` : `${pct}% means ${pct} parts per 100.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: গুণ সম্পন্নকরণ' : 'Step 2: Multiplication',
          latex: `${val} \\times \\frac{${pct}}{100} = \\frac{${val * pct}}{100} = ${formattedAns}`,
          explanation: isBn ? `গণনা করে নির্ণেয় মান হলো ${formattedAns}।` : `Evaluating gives ${formattedAns}.`,
        },
      ],
      verification: `${formattedAns} / ${val} * 100 = ${pct}%`,
      keyFormulas: [`\\text{মান} = \\text{মূল সংখ্যা} \\times \\frac{\\text{শতকরা}}{100}`],
    };
  }

  // --------------------------------------------------------------------------
  // 5. Average / গড় নির্ণয় (যেমন: ১২, ১৫, ২০ এর গড় কত?)
  // --------------------------------------------------------------------------
  if (/গড়|গড়|average|mean/i.test(normalized) && numbers.length >= 2) {
    const sum = numbers.reduce((acc, curr) => acc + curr, 0);
    const count = numbers.length;
    const avg = sum / count;
    const formattedAvg = Number.isInteger(avg) ? avg.toString() : avg.toFixed(3).replace(/\.?0+$/, '');

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? 'গড় (Average) নির্ণয়' : 'Average Calculation',
      detectedProblemText: originalText,
      detectedProblemLatex: `\\bar{x} = \\frac{${numbers.join(' + ')}}{${count}} = ${formattedAvg}`,
      topic: isBn ? 'পরিসংখ্যান ও পাটিগণিত (গড়)' : 'Statistics (Average)',
      difficulty: 'Easy',
      finalAnswer: formattedAvg,
      steps: [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: রাশিগুলোর যোগফল' : 'Step 1: Sum of Quantities',
          latex: `\\text{${isBn ? 'যোগফল' : 'Sum'}} = ${numbers.join(' + ')} = ${sum}`,
          explanation: isBn ? `প্রদত্ত সংখ্যাগুলোর সমষ্টি নির্ণয় করা হলো।` : `Summing up all the values.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: মোট সংখ্যা দিয়ে ভাগ' : 'Step 2: Divide by Count',
          latex: `\\text{${isBn ? 'গড়' : 'Average'}} = \\frac{${sum}}{${count}} = ${formattedAvg}`,
          explanation: isBn ? `যোগফলকে মোট রাশির সংখ্যা (${count}) দিয়ে ভাগ করে গড় পাওয়া গেল।` : `Dividing sum by count (${count}).`,
        },
      ],
      verification: `${formattedAvg} * ${count} = ${sum}`,
      keyFormulas: [`\\text{গড়} = \\frac{\\text{রাশিগুলোর যোগফল}}{\\text{রাশির সংখ্যা}}`],
    };
  }

  return null;
}
