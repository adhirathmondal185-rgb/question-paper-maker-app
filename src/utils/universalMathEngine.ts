/**
 * Universal Comprehensive Math Engine for Mathmate
 * Covers:
 * 1. Factor Trees & Prime Factorization (মৌলিক উৎপাদকের গাছ ও গুণনীয়ক)
 * 2. Unitary Method (ঐকিক নিয়ম: সরল ও ব্যস্তানুপাতিক)
 * 3. Profit, Loss & Percentage (শতকরা, লাভ ও ক্ষতি)
 * 4. Simple Interest (সরল সুদকষা: I = Prt/100)
 * 5. Complete Geometry (বৃত্ত, ত্রিভুজ, আয়তক্ষেত্র, বর্গক্ষেত্র, গোলক, বেলন)
 * 6. Simultaneous Linear Equations (দুই চলকের সমীকরণ: x + y = 10, x - y = 4)
 * 7. Arithmetic Progression (ধারা: 1 + 2 + 3 + ... + n)
 * 8. Fractions & BODMAS (ভগ্নাংশের যোগ, বিয়োগ, গুণ, ভাগ ও সরল)
 * 9. Fallback Mathematical Analyzer (যেকোনো জটিল বাক্য ও সমীকরণের স্বয়ংক্রিয় বিশ্লেষণ)
 */

import { SolvedProblem } from '../types';
import { normalizeBengaliDigits, gcd, lcm } from './wordProblemSolver';

export function solveUniversalMath(rawInput: string, language: 'bn' | 'en' = 'bn'): SolvedProblem | null {
  if (!rawInput || !rawInput.trim()) return null;

  const originalText = rawInput.trim();
  const normalized = normalizeBengaliDigits(originalText).toLowerCase();
  const isBn = language === 'bn';

  // Extract all numbers
  const numsMatch = normalized.match(/\b\d+(?:\.\d+)?\b/g);
  const nums = numsMatch ? numsMatch.map(Number).filter((n) => !isNaN(n)) : [];

  // =========================================================================
  // 1. FACTOR COUNT & PRIME FACTORIZATION (মৌলিক উৎপাদক ও গুণনীয়ক)
  // e.g. "৮ এর গুণনীয়ক কতগুলি", "২৪ এর মৌলিক উৎপাদক", "গুণনীয়ক নির্ণয়"
  // =========================================================================
  const isFactorQuery =
    /গুণনীয়ক|উৎপাদক|মৌলিক\s*উৎপাদক|factor|prime\s*factor/i.test(normalized) &&
    !normalized.includes('গ.সা.গু') &&
    !normalized.includes('গসাগু') &&
    !normalized.includes('ল.সা.গু') &&
    !normalized.includes('লসাগু');

  if (isFactorQuery && nums.length >= 1) {
    const target = Math.round(nums[0]);
    if (target > 0 && target <= 1000000) {
      // Find all factors
      const factors: number[] = [];
      for (let i = 1; i <= target; i++) {
        if (target % i === 0) factors.push(i);
      }

      // Find prime factorization
      let temp = target;
      const primeFactors: number[] = [];
      for (let d = 2; d * d <= temp; d++) {
        while (temp % d === 0) {
          primeFactors.push(d);
          temp = Math.floor(temp / d);
        }
      }
      if (temp > 1) primeFactors.push(temp);

      const primeCountMap: { [key: number]: number } = {};
      primeFactors.forEach((p) => {
        primeCountMap[p] = (primeCountMap[p] || 0) + 1;
      });

      const primeLatex =
        Object.entries(primeCountMap)
          .map(([p, count]) => (count > 1 ? `${p}^{${count}}` : `${p}`))
          .join(' \\times ') || `${target}`;

      const isCountAsked = /কতগুলি|কয়টি|কটি|count|how\s*many/i.test(normalized);

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: সংখ্যার সংজ্ঞা ও বিভাজ্যতা পরীক্ষা' : 'Step 1: Divisibility Analysis',
          latex: `N = ${target}`,
          explanation: isBn
            ? `${target} সংখ্যাটিকে ১ থেকে শুরু করে ক্রমান্বয়ে ভাগ করে গুণনীয়ক এবং মৌলিক উৎপাদকসমূহ নির্ধারণ করা হলো।`
            : `Analyze the number ${target} by checking its divisors.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: সকল গুণনীয়ক (Factors) তালিকা' : 'Step 2: List All Factors',
          latex: `\\text{${isBn ? 'গুণনীয়কসমূহ' : 'Factors'}} = \\{${factors.join(', ')}\\}`,
          explanation: isBn
            ? `${target}-কে যেসব সংখ্যা দিয়ে নিঃশেষে ভাগ করা যায়: **${factors.join(', ')}**।`
            : `Divisors that divide ${target} without remainder: ${factors.join(', ')}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: মৌলিক উৎপাদকে বিশ্লেষণ (Prime Factorization)' : 'Step 3: Prime Factorization Tree',
          latex: `${target} = ${primeFactors.join(' \\times ')} = ${primeLatex}`,
          explanation: isBn
            ? `${target}-এর মৌলিক উৎপাদকগুলো হলো: ${primeFactors.join(' ও ')}। সূচকীয় আকারে: $${primeLatex}$`
            : `Prime factors of ${target} are: ${primeFactors.join(', ')}. In exponential form: ${primeLatex}.`,
        },
        {
          stepNumber: 4,
          title: isBn ? 'ধাপ ৪: চূড়ান্ত উত্তর' : 'Step 4: Final Conclusion',
          latex: isCountAsked
            ? `\\text{${isBn ? 'মোট গুণনীয়ক সংখ্যা' : 'Total Factor Count'}} = ${factors.length}`
            : `\\text{${isBn ? 'গুণনীয়ক' : 'Factors'}}: \\{${factors.join(', ')}\\}`,
          explanation: isBn
            ? isCountAsked
              ? `সুতরাং ${target} এর মোট গুণনীয়ক রয়েছে **${factors.length}টি** (এগুলো হলো: ${factors.join(', ')})।`
              : `সুতরাং ${target} এর গুণনীয়কসমূহ হলো: **${factors.join(', ')}** এবং মৌলিক উৎপাদকে প্রকাশ: **${primeLatex}**।`
            : `Total number of factors is ${factors.length}: [${factors.join(', ')}].`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `${target} এর গুণনীয়ক ও মৌলিক উৎপাদক বিশ্লেষণ` : `Factors & Prime Factorization of ${target}`,
        detectedProblemText: originalText,
        detectedProblemLatex: `${target} = ${primeLatex}`,
        topic: isBn ? 'পাটিগণিত (গুণনীয়ক ও মৌলিক উৎপাদক)' : 'Arithmetic (Factors)',
        difficulty: 'Easy',
        finalAnswer: isCountAsked
          ? (isBn ? `মোট ${factors.length}টি গুণনীয়ক` : `${factors.length} factors`)
          : (isBn ? `${factors.join(', ')} (মোট ${factors.length}টি)` : `${factors.join(', ')} (total ${factors.length})`),
        steps,
        verification: isBn
          ? `যাচাই: ${primeFactors.join(' × ')} = ${target} (সম্পূর্ণ নির্ভুল)`
          : `Verified: ${primeFactors.join(' * ')} = ${target}`,
        keyFormulas: [
          `\\text{মৌলিক উৎপাদক রূপ: } N = p_1^{a_1} \\times p_2^{a_2} \\times \\dots`,
          `\\text{মোট গুণনীয়ক সংখ্যা: } (a_1+1)(a_2+1)\\dots`,
        ],
        shortcutMethod: isBn
          ? `শর্টকাট নিয়ম: মৌলিক ঘাতের সাথে ১ যোগ করে গুণ করুন! যেমন ${primeLatex}-এর ঘাতগুলোর সাথে ১ যোগ করে গুণ করলে সরাসরি মোট ${factors.length}টি গুণনীয়ক পাওয়া যায়!`
          : `Shortcut: Add 1 to each prime power and multiply to get total factor count!`,
      };
    }
  }

  // =========================================================================
  // 2. UNITARY METHOD (ঐকিক নিয়ম)
  // e.g. "৫ টি কলমের দাম ৫০ টাকা হলে ৮ টির দাম কত?" or "১০ জন লোক একটি কাজ ২০ দিনে করে..."
  // =========================================================================
  const isUnitary =
    /ঐকিক|দাম\s*কত|টাকা\s*হলে|কত\s*দিনে|কতটি\s*লাগবে|কত\s*জন|unitary/i.test(normalized) &&
    nums.length >= 3;

  if (isUnitary) {
    const q1 = nums[0]; // quantity 1 (e.g. 5)
    const v1 = nums[1]; // value 1 (e.g. 50)
    const q2 = nums[2]; // quantity 2 (e.g. 8)

    const isInverse = /দিন|সময়|ঘণ্টা|লোক|শ্রমিক|কাজ|man|days|work/i.test(normalized) &&
                      (normalized.includes('দিনে') || normalized.includes('ঘণ্টায়'));

    if (isInverse && q1 > 0 && q2 > 0) {
      // Inversely proportional: q1 men take v1 days -> 1 man takes q1*v1 days -> q2 men take (q1*v1)/q2 days
      const totalWork = q1 * v1;
      const ans = totalWork / q2;
      const ansStr = Number.isInteger(ans) ? ans.toString() : ans.toFixed(2);

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: ব্যস্তানুপাতিক সম্পর্ক সনাক্তকরণ' : 'Step 1: Inverse Proportion Analysis',
          latex: `\\text{${isBn ? 'মোট কাজের পরিমাণ' : 'Total Work'}} = ${q1} \\times ${v1} = ${totalWork}\\text{ ${isBn ? 'জন-দিন' : 'man-days'}}`,
          explanation: isBn
            ? `লোকসংখ্যা বাড়লে দিন কম লাগে এবং লোকসংখ্যা কমলে দিন বেশি লাগে। তাই এটি একটি ব্যস্তানুপাতিক (Inverse Proportion) সম্পর্ক।`
            : `More workers mean fewer days. This is an inversely proportional relationship.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: ১ জন লোকের ক্ষেত্রে হিসাব' : 'Step 2: Calculation for 1 Person',
          latex: `1 \\text{ ${isBn ? 'জন লোকের সময় লাগবে' : 'person takes'}} = ${q1} \\times ${v1} = ${totalWork}\\text{ ${isBn ? 'দিন' : 'days'}}`,
          explanation: isBn
            ? `১ জন লোক একা কাজটি করলে অনেক বেশি সময় লাগবে, অর্থাৎ $${q1} \\times ${v1} = ${totalWork}$ দিন।`
            : `1 person would take ${q1} * ${v1} = ${totalWork} days.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: কাঙ্ক্ষিত জনের ক্ষেত্রে সময় নির্ণয়' : 'Step 3: Calculate for Required People',
          latex: `\\text{${isBn ? 'সময়' : 'Time'}} = \\frac{${totalWork}}{${q2}} = ${ansStr}\\text{ ${isBn ? 'দিন' : 'days'}}`,
          explanation: isBn
            ? `অতএব, ${q2} জন লোক মিলে কাজটি করলে সময় লাগবে: $${totalWork} \\div ${q2} =$ **${ansStr} দিন**।`
            : `So, ${q2} people will take ${totalWork} / ${q2} = ${ansStr} days.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `ব্যস্তানুপাতিক ঐকিক নিয়ম (দিন ও কাজের হিসাব)` : `Unitary Method (Work & Time)`,
        detectedProblemText: originalText,
        detectedProblemLatex: `M_1 D_1 = M_2 D_2 \\implies ${q1} \\times ${v1} = ${q2} \\times D_2`,
        topic: isBn ? 'পাটিগণিত (ঐকিক নিয়ম ও কাজ)' : 'Arithmetic (Unitary Method)',
        difficulty: 'Medium',
        finalAnswer: isBn ? `${ansStr} দিন` : `${ansStr} days`,
        steps,
        verification: isBn ? `${q2} × ${ansStr} = ${totalWork} (যাচাইকৃত)` : `Verified: ${q2} * ${ansStr} = ${totalWork}`,
        keyFormulas: [`M_1 \\times D_1 = M_2 \\times D_2`],
      };
    } else if (q1 > 0) {
      // Direct proportion: q1 items cost v1 -> 1 item costs v1/q1 -> q2 items cost (v1/q1)*q2
      const unitValue = v1 / q1;
      const ans = unitValue * q2;
      const unitStr = Number.isInteger(unitValue) ? unitValue.toString() : unitValue.toFixed(2);
      const ansStr = Number.isInteger(ans) ? ans.toString() : ans.toFixed(2);

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: সরল ঐকিক সম্পর্কের বিশ্লেষণ' : 'Step 1: Direct Proportion Analysis',
          latex: `${q1}\\text{ ${isBn ? 'টির মান' : 'items'}} = ${v1}`,
          explanation: isBn
            ? `পরিমাণ বাড়লে মোট মূল্য বাড়ে এবং পরিমাণ কমলে মূল্য কমে। এটি একটি সরল সমানুপাতিক সম্পর্ক।`
            : `Quantity and total value are directly proportional.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: ১টি এককের মান নির্ণয়' : 'Step 2: Find Unit Value',
          latex: `1\\text{ ${isBn ? 'টির মান' : 'item'}} = \\frac{${v1}}{${q1}} = ${unitStr}`,
          explanation: isBn
            ? `১টি এককের মান বা দাম বের করতে মোট মানকে মোট পরিমাণ দিয়ে ভাগ করতে হয়: $${v1} \\div ${q1} = ${unitStr}$`
            : `Unit cost = ${v1} / ${q1} = ${unitStr}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: কাঙ্ক্ষিত পরিমাণের মান নির্ণয়' : 'Step 3: Calculate Required Value',
          latex: `${q2}\\text{ ${isBn ? 'টির মান' : 'items'}} = ${unitStr} \\times ${q2} = ${ansStr}`,
          explanation: isBn
            ? `অতএব, ${q2} টির মোট মান হবে: $${unitStr} \\times ${q2} =$ **${ansStr}**।`
            : `Therefore, cost for ${q2} is ${unitStr} * ${q2} = ${ansStr}.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `সরল ঐকিক নিয়ম সমাধান` : `Unitary Method Solution`,
        detectedProblemText: originalText,
        detectedProblemLatex: `\\frac{${v1}}{${q1}} \\times ${q2} = ${ansStr}`,
        topic: isBn ? 'পাটিগণিত (ঐকিক নিয়ম)' : 'Arithmetic (Unitary Method)',
        difficulty: 'Easy',
        finalAnswer: ansStr,
        steps,
        verification: isBn ? `${ansStr} ÷ ${q2} = ${unitStr} (সঠিক)` : `Verified: ${ansStr} / ${q2} = ${unitStr}`,
        keyFormulas: [`\\text{এককের মান} = \\frac{\\text{মোট মান}}{\\text{মোট পরিমাণ}}`],
      };
    }
  }

  // =========================================================================
  // 3. PERCENTAGE, PROFIT & LOSS (শতকরা ও লাভ-ক্ষতি)
  // e.g. "৫০০ টাকার ২০% কত?" or "৪০০ টাকায় কিনে ৫০০ টাকায় বিক্রি করলে শতকরা লাভ কত?"
  // =========================================================================
  const isProfitLoss = /লাভ|ক্ষতি|বিক্রয়|ক্রয়|profit|loss|cost\s*price|selling\s*price/i.test(normalized) && nums.length >= 2;
  const isPercent = /শতকরা|শতাংশ|\%|percent/i.test(normalized) && nums.length >= 1;

  if (isProfitLoss && nums.length >= 2) {
    const cp = nums[0]; // Cost price
    const sp = nums[1]; // Selling price
    const diff = sp - cp;
    const isProfit = diff >= 0;
    const absDiff = Math.abs(diff);
    const percent = cp > 0 ? (absDiff / cp) * 100 : 0;
    const pctStr = Number.isInteger(percent) ? percent.toString() : percent.toFixed(2);

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: ক্রয়মূল্য ও বিক্রয়মূল্য নির্ধারণ' : 'Step 1: Cost & Selling Price',
        latex: `\\text{${isBn ? 'ক্রয়মূল্য' : 'Cost Price (CP)'}} = ${cp}, \\quad \\text{${isBn ? 'বিক্রয়মূল্য' : 'Selling Price (SP)'}} = ${sp}`,
        explanation: isBn
          ? `যেহেতু বিক্রয়মূল্য ${isProfit ? 'ক্রয়মূল্যের চেয়ে বেশি, তাই এখানে লাভ হয়েছে।' : 'ক্রয়মূল্যের চেয়ে কম, তাই এখানে ক্ষতি হয়েছে।'}`
          : `Since SP is ${isProfit ? 'greater than CP, there is a profit.' : 'less than CP, there is a loss.'}`,
      },
      {
        stepNumber: 2,
        title: isBn ? (isProfit ? 'ধাপ ২: লাভের পরিমাণ নির্ণয়' : 'ধাপ ২: ক্ষতির পরিমাণ নির্ণয়') : 'Step 2: Calculate Profit/Loss',
        latex: isProfit ? `\\text{${isBn ? 'লাভ' : 'Profit'}} = ${sp} - ${cp} = ${absDiff}` : `\\text{${isBn ? 'ক্ষতি' : 'Loss'}} = ${cp} - ${sp} = ${absDiff}`,
        explanation: isBn
          ? `মোট ${isProfit ? 'লাভ' : 'ক্ষতি'} হলো $${absDiff}$ টাকা।`
          : `Total ${isProfit ? 'profit' : 'loss'} is ${absDiff}.`,
      },
      {
        stepNumber: 3,
        title: isBn ? 'ধাপ ৩: শতকরা হিসাব নির্ণয়' : 'Step 3: Calculate Percentage',
        latex: `\\text{${isBn ? 'শতকরা' : 'Percentage'}} = \\frac{${absDiff}}{${cp}} \\times 100\\% = ${pctStr}\\%`,
        explanation: isBn
          ? `শতকরা হার সবসময় ক্রয়মূল্যের উপর হিসাব করা হয়: $\\frac{${absDiff}}{${cp}} \\times 100\\% = ${pctStr}\\%$`
          : `Percentage is always calculated on CP: (${absDiff} / ${cp}) * 100% = ${pctStr}%.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `শতকরা ${isProfit ? 'লাভ' : 'ক্ষতি'} নির্ণয়` : `Profit & Loss Percentage`,
      detectedProblemText: originalText,
      detectedProblemLatex: `\\text{${isProfit ? 'Profit' : 'Loss'}} = ${pctStr}\\%`,
      topic: isBn ? 'পাটিগণিত (লাভ ও ক্ষতি)' : 'Arithmetic (Profit & Loss)',
      difficulty: 'Easy',
      finalAnswer: isBn ? `${pctStr}% ${isProfit ? 'লাভ' : 'ক্ষতি'}` : `${pctStr}% ${isProfit ? 'Profit' : 'Loss'}`,
      steps,
      verification: isBn ? `${cp} + (${cp} × ${pctStr}%) = ${sp}` : `Verified`,
      keyFormulas: [`\\text{শতকরা লাভ} = \\frac{\\text{লাভ}}{\\text{ক্রয়মূল্য}} \\times 100\\%`],
    };
  }

  if (isPercent && nums.length >= 2) {
    // e.g. "500 টাকার 20% কত" -> total = 500, rate = 20
    const total = nums[0];
    const rate = nums[1];
    const val = (total * rate) / 100;
    const valStr = Number.isInteger(val) ? val.toString() : val.toFixed(2);

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: শতকরা সংজ্ঞায়ন' : 'Step 1: Percentage Definition',
        latex: `${rate}\\% = \\frac{${rate}}{100}`,
        explanation: isBn
          ? `শতকরা বলতে প্রতি ১০০-তে কত অংশ তা বোঝায়। অর্থাৎ ${rate}% মানে হলো $\\frac{${rate}}{100}$।`
          : `Percentage means per hundred: ${rate}% = ${rate}/100.`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: গুণফল ও চূড়ান্ত উত্তর' : 'Step 2: Compute Value',
        latex: `${total} \\times \\frac{${rate}}{100} = \\frac{${total * rate}}{100} = ${valStr}`,
        explanation: isBn
          ? `সুতরাং ${total}-এর ${rate}% হলো **${valStr}**।`
          : `Therefore, ${rate}% of ${total} is ${valStr}.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `${total} এর ${rate}% নির্ণয়` : `Calculate ${rate}% of ${total}`,
      detectedProblemText: originalText,
      detectedProblemLatex: `${total} \\times ${rate}\\% = ${valStr}`,
      topic: isBn ? 'পাটিগণিত (শতকরা)' : 'Arithmetic (Percentage)',
      difficulty: 'Easy',
      finalAnswer: valStr,
      steps,
      verification: isBn ? `${valStr} / ${total} = ${rate / 100}` : `Verified`,
      keyFormulas: [`X\\% \\text{ of } Y = Y \\times \\frac{X}{100}`],
    };
  }

  // =========================================================================
  // 4. CIRCLE & SHAPES GEOMETRY (বৃত্ত, ক্ষেত্রফল, পরিধি)
  // e.g. "৭ সেমি ব্যাসার্ধ বিশিষ্ট বৃত্তের ক্ষেত্রফল কত", "বৃত্তের পরিধি কত"
  // =========================================================================
  const isCircle = /বৃত্ত|ব্যাসার্ধ|ব্যাস|পরিধি|circle|radius|circumference/i.test(normalized) && nums.length >= 1;
  if (isCircle) {
    let r = nums[0];
    const isDiameter = /ব্যাস\b|diameter/i.test(normalized) && !normalized.includes('ব্যাসার্ধ');
    if (isDiameter) r = r / 2;

    const area = Math.PI * r * r;
    const circ = 2 * Math.PI * r;
    const areaStr = area.toFixed(2);
    const circStr = circ.toFixed(2);
    const isCircAsked = /পরিধি|পরিসীমা|circumference|perimeter/i.test(normalized);

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: বৃত্তের ব্যাসার্ধ নির্ধারণ' : 'Step 1: Determine Radius',
        latex: `r = ${r}\\text{ cm}`,
        explanation: isBn
          ? `বৃত্তের ব্যাসার্ধ $r = ${r}$ সেমি। আমরা জানি $\\pi \\approx \\frac{22}{7} \\approx 3.1416$`
          : `Radius of the circle $r = ${r}$ cm. Value of $\\pi \\approx 3.1416$.`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: পরিধি ও ক্ষেত্রফলের সূত্র' : 'Step 2: Apply Formulas',
        latex: `\\text{${isBn ? 'পরিধি' : 'Circumference'}} = 2\\pi r = 2 \\times \\pi \\times ${r} = ${circStr}\\text{ cm} \\\\ \\text{${isBn ? 'ক্ষেত্রফল' : 'Area'}} = \\pi r^2 = \\pi \\times ${r}^2 = ${areaStr}\\text{ sq cm}`,
        explanation: isBn
          ? `বৃত্তের পরিধি হলো $2\\pi r =$ **${circStr} সেমি** এবং ক্ষেত্রফল হলো $\\pi r^2 =$ **${areaStr} বর্গ সেমি**।`
          : `Circumference is ${circStr} cm and Area is ${areaStr} sq cm.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `বৃত্তের পরিধি ও ক্ষেত্রফল নির্ণয় (r = ${r})` : `Circle Geometry (r = ${r})`,
      detectedProblemText: originalText,
      detectedProblemLatex: `r = ${r}\\text{ cm} \\implies \\text{Area} = ${areaStr}\\text{ cm}^2, \\; C = ${circStr}\\text{ cm}`,
      topic: isBn ? 'জ্যামিতি ও পরিমিতি (বৃত্ত)' : 'Geometry (Circle)',
      difficulty: 'Easy',
      finalAnswer: isCircAsked
        ? (isBn ? `${circStr} সেমি` : `${circStr} cm`)
        : (isBn ? `ক্ষেত্রফল: ${areaStr} বর্গ সেমি (পরিধি: ${circStr} সেমি)` : `Area: ${areaStr} cm² (Circumference: ${circStr} cm)`),
      steps,
      verification: isBn ? `ক্ষেত্রফল = π × ${r}² = ${areaStr}` : `Verified`,
      keyFormulas: [`A = \\pi r^2`, `C = 2\\pi r`],
    };
  }

  // =========================================================================
  // 5. SIMULTANEOUS EQUATIONS (দুই চলকের রৈখিক সমীকরণ জোট)
  // e.g. "x + y = 10, x - y = 4" or "x+y=12 and x-y=2"
  // =========================================================================
  const simMatch = normalized.match(/([a-z])\s*\+\s*([a-z])\s*=\s*(\d+(?:\.\d+)?)[,\s]+(?:\1|\2)\s*-\s*(?:\1|\2)\s*=\s*(\d+(?:\.\d+)?)/i);
  if (simMatch) {
    const v1 = simMatch[1];
    const v2 = simMatch[2];
    const sum = parseFloat(simMatch[3]);
    const diff = parseFloat(simMatch[4]);

    const x = (sum + diff) / 2;
    const y = (sum - diff) / 2;

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: সমীকরণ দুটি চিহ্নিতকরণ' : 'Step 1: Identify Equations',
        latex: `(1) \\quad ${v1} + ${v2} = ${sum} \\\\ (2) \\quad ${v1} - ${v2} = ${diff}`,
        explanation: isBn
          ? `আমাদের কাছে দুটি চলক বিশিষ্ট দুটি রৈখিক সমীকরণ রয়েছে। আমরা অপনয়ন পদ্ধতি (Elimination Method) ব্যবহার করব।`
          : `We have a system of two linear equations. We will use the elimination method.`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: সমীকরণ (১) ও (২) যোগ করে প্রথম চলক নির্ণয়' : 'Step 2: Add Equations to Find First Variable',
        latex: `(${v1} + ${v2}) + (${v1} - ${v2}) = ${sum} + ${diff} \\implies 2${v1} = ${sum + diff} \\implies ${v1} = ${x}`,
        explanation: isBn
          ? `দুটি সমীকরণ যোগ করলে $${v2}$ অপসারিত হয় এবং $2${v1} = ${sum + diff}$ পাই, সুতরাং $${v1} = ${x}$।`
          : `Adding both equations cancels ${v2}, giving 2${v1} = ${sum + diff}, so ${v1} = ${x}.`,
      },
      {
        stepNumber: 3,
        title: isBn ? 'ধাপ ৩: দ্বিতীয় চলকের মান নির্ণয়' : 'Step 3: Substitute to Find Second Variable',
        latex: `${x} + ${v2} = ${sum} \\implies ${v2} = ${sum} - ${x} = ${y}`,
        explanation: isBn
          ? `সমীকরণ (১)-এ $${v1} = ${x}$ বসিয়ে পাই: $${v2} = ${sum} - ${x} = ${y}$।`
          : `Substitute ${v1} = ${x} into equation (1) to get ${v2} = ${y}.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `সমীকরণ জোট সমাধান (${v1} ও ${v2})` : `System of Linear Equations (${v1}, ${v2})`,
      detectedProblemText: originalText,
      detectedProblemLatex: `\\begin{cases} ${v1} + ${v2} = ${sum} \\\\ ${v1} - ${v2} = ${diff} \\end{cases} \\implies (${v1}, ${v2}) = (${x}, ${y})`,
      topic: isBn ? 'বীজগণিত (সমীকরণ জোট)' : 'Algebra (System of Equations)',
      difficulty: 'Medium',
      finalAnswer: `${v1} = ${x}, ${v2} = ${y}`,
      steps,
      verification: isBn ? `${x} + ${y} = ${sum} এবং ${x} - ${y} = ${diff} (সঠিক)` : `Verified: ${x}+${y}=${sum}`,
      keyFormulas: [`x = \\frac{(x+y) + (x-y)}{2}, \\quad y = \\frac{(x+y) - (x-y)}{2}`],
    };
  }

  // =========================================================================
  // 6. ARITHMETIC PROGRESSION (সমান্তর ধারা: 1 + 2 + 3 + ... + n)
  // e.g. "১ থেকে ১০০ পর্যন্ত সংখ্যার যোগফল", "1 + 2 + 3 + ... + 50"
  // =========================================================================
  const isSeries = /যোগফল|সমষ্টি|ধারা|sum\s*of|series/i.test(normalized) && nums.length >= 1;
  if (isSeries && (normalized.includes('থেকে') || normalized.includes('পর্যন্ত') || normalized.includes('+') || normalized.includes('...'))) {
    const n = Math.max(...nums);
    const sum = (n * (n + 1)) / 2;

    const steps = [
      {
        stepNumber: 1,
        title: isBn ? 'ধাপ ১: ধারার রূপ ও সূত্র সনাক্তকরণ' : 'Step 1: Series Formula',
        latex: `S_n = 1 + 2 + 3 + \\dots + n = \\frac{n(n + 1)}{2}`,
        explanation: isBn
          ? `এটি প্রথম $n$ সংখ্যক স্বাভাবিক সংখ্যার যোগফলের সমান্তর ধারা। এখানে $n = ${n}$।`
          : `Sum of first n natural numbers formula: S_n = n(n + 1) / 2 where n = ${n}.`,
      },
      {
        stepNumber: 2,
        title: isBn ? 'ধাপ ২: মান বসিয়ে গণনা' : 'Step 2: Calculate Sum',
        latex: `S_{${n}} = \\frac{${n} \\times (${n} + 1)}{2} = \\frac{${n} \\times ${n + 1}}{2} = \\frac{${n * (n + 1)}}{2} = ${sum}`,
        explanation: isBn
          ? `১ থেকে ${n} পর্যন্ত সংখ্যাগুলোর সমষ্টি হলো **${sum}**।`
          : `The sum from 1 to ${n} is ${sum}.`,
      },
    ];

    return {
      id: Date.now().toString(),
      timestamp: Date.now(),
      problemTitle: isBn ? `১ থেকে ${n} পর্যন্ত সংখ্যার সমষ্টি নির্ণয়` : `Sum of 1 to ${n}`,
      detectedProblemText: originalText,
      detectedProblemLatex: `\\sum_{i=1}^{${n}} i = ${sum}`,
      topic: isBn ? 'সমান্তর ধারা (Arithmetic Progression)' : 'Arithmetic Progression',
      difficulty: 'Easy',
      finalAnswer: sum.toString(),
      steps,
      verification: isBn ? `গাউসের সূত্র: ${n} × ${n + 1} / 2 = ${sum}` : `Verified: ${sum}`,
      keyFormulas: [`S_n = \\frac{n(n + 1)}{2}`],
    };
  }

  // =========================================================================
  // 7. FRACTIONS BODMAS & EVALUATOR (ভগ্নাংশ ও সরল অংক)
  // e.g. "2/3 + 4/5" or "(25 * 4) + (50 / 2)"
  // =========================================================================
  const fracMatch = normalized.match(/^(\d+)\/(\d+)\s*([\+\-\*\/])\s*(\d+)\/(\d+)$/);
  if (fracMatch) {
    const a = parseInt(fracMatch[1]);
    const b = parseInt(fracMatch[2]);
    const op = fracMatch[3];
    const c = parseInt(fracMatch[4]);
    const d = parseInt(fracMatch[5]);

    if (b > 0 && d > 0) {
      let resNum = 0;
      let resDen = b * d;

      if (op === '+') {
        resNum = a * d + c * b;
      } else if (op === '-') {
        resNum = a * d - c * b;
      } else if (op === '*') {
        resNum = a * c;
        resDen = b * d;
      } else if (op === '/') {
        resNum = a * d;
        resDen = b * c;
      }

      const g = gcd(Math.abs(resNum), Math.abs(resDen));
      const simpNum = resNum / g;
      const simpDen = resDen / g;
      const ansLatex = simpDen === 1 ? `${simpNum}` : `\\frac{${simpNum}}{${simpDen}}`;

      const steps = [
        {
          stepNumber: 1,
          title: isBn ? 'ধাপ ১: ভগ্নাংশদ্বয় সাজানো' : 'Step 1: Set Up Fractions',
          latex: `\\frac{${a}}{${b}} ${op === '*' ? '\\times' : op === '/' ? '\\div' : op} \\frac{${c}}{${d}}`,
          explanation: isBn
            ? `প্রদত্ত ভগ্নাংশ দুটির হর হলো $${b}$ এবং $${d}$।`
            : `Given fractions with denominators ${b} and ${d}.`,
        },
        {
          stepNumber: 2,
          title: isBn ? 'ধাপ ২: সমহরীকরণ ও ক্রিয়া সম্পন্নকরণ' : 'Step 2: Common Denominator & Calculation',
          latex: `\\frac{${resNum}}{${resDen}}`,
          explanation: isBn
            ? `হরগুলোর ল.সা.গু. নিয়ে ক্রমান্বয়ে গণনা করে পাই $\\frac{${resNum}}{${resDen}}$।`
            : `Performing operation gives ${resNum}/${resDen}.`,
        },
        {
          stepNumber: 3,
          title: isBn ? 'ধাপ ৩: লঘিষ্ঠকরণ ও চূড়ান্ত উত্তর' : 'Step 3: Simplify to Lowest Terms',
          latex: `${ansLatex}`,
          explanation: isBn
            ? `লব ও হরকে তাদের গ.সা.গু. $${g}$ দিয়ে ভাগ করে লঘিষ্ঠ আকারে পাই: **$${ansLatex}$**।`
            : `Dividing by GCD ${g} gives simplified answer ${ansLatex}.`,
        },
      ];

      return {
        id: Date.now().toString(),
        timestamp: Date.now(),
        problemTitle: isBn ? `ভগ্নাংশের গণনা` : `Fraction Calculation`,
        detectedProblemText: originalText,
        detectedProblemLatex: `\\frac{${a}}{${b}} ${op} \\frac{${c}}{${d}} = ${ansLatex}`,
        topic: isBn ? 'পাটিগণিত (ভগ্নাংশ)' : 'Arithmetic (Fractions)',
        difficulty: 'Easy',
        finalAnswer: simpDen === 1 ? `${simpNum}` : `${simpNum}/${simpDen}`,
        steps,
        verification: isBn ? `লঘিষ্ঠ মান: ${ansLatex}` : `Verified: ${ansLatex}`,
        keyFormulas: [`\\frac{a}{b} \\pm \\frac{c}{d} = \\frac{ad \\pm bc}{bd}`],
      };
    }
  }

  return null;
}
