import { Question, Section } from '../types/questionPaper';

// Helper to convert numbers to Bengali numerals
export function formatBengaliNumber(num: number | string, isBengali: boolean): string {
  if (!isBengali) return String(num);
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/[0-9]/g, (w) => bengaliDigits[+w] || w);
}

export const formatNumber = formatBengaliNumber;

// Bengali word mapping for parsing numbers like "তিনটি", "দুটি", "চারটি"
const BENGALI_WORD_NUMBER_MAP: Record<string, number> = {
  'এক': 1, 'একটি': 1, '১': 1, '১টি': 1,
  'দুই': 2, 'দু': 2, 'দুটি': 2, 'দুটো': 2, 'দুইটি': 2, '২': 2, '২টি': 2,
  'তিন': 3, 'তিনটি': 3, 'তিনটে': 3, '৩': 3, '৩টি': 3,
  'চার': 4, 'চারটি': 4, 'চারটে': 4, '৪': 4, '৪টি': 4,
  'পাঁচ': 5, 'পাঁচটি': 5, '৫': 5, '৫টি': 5,
  'ছয়': 6, 'ছয়': 6, 'ছ': 6, 'ছয়টি': 6, 'ছয়টি': 6, 'ছটি': 6, '৬': 6, '৬টি': 6,
  'সাত': 7, 'সাতটি': 7, '৭': 7, '৭টি': 7,
  'আট': 8, 'আটটি': 8, '৮': 8, '৮টি': 8,
  'নয়': 9, 'নয়': 9, 'নয়টি': 9, 'নয়টি': 9, '৯': 9, '৯টি': 9,
  'দশ': 10, 'দশটি': 10, '১০': 10, '১০টি': 10,
  'এগারো': 11, 'এগারোটি': 11, '১১': 11, '১১টি': 11,
  'বারো': 12, 'বারোটি': 12, '১২': 12, '১২টি': 12,
  'তেরো': 13, 'তেরোটি': 13, '১৩': 13, '১৩টি': 13,
  'চৌদ্দ': 14, 'চৌদ্দটি': 14, '১৪': 14, '১৪টি': 14,
  'পনেরো': 15, 'পনেরোটি': 15, '১৫': 15, '১৫টি': 15,
  'ষোলো': 16, 'ষোলোটি': 16, '১৬': 16, '১৬টি': 16,
  'সতেরো': 17, 'সতেরোটি': 17, '১৭': 17, '১৭টি': 17,
  'আঠারো': 18, 'আঠারোটি': 18, '১৮': 18, '১৮টি': 18,
  'উনিশ': 19, 'উনিশটি': 19, '১৯': 19, '১৯টি': 19,
  'বিশ': 20, 'বিশটি': 20, '২০': 20, '২০টি': 20,
};

/**
 * Auto-detects attempt count from section text (e.g. "যে কোনো তিনটি প্রশ্নের উত্তর দাও" -> 3)
 */
export function parseAttemptCountFromText(text?: string): number | null {
  if (!text) return null;

  // 1. Direct parenthesized or suffixed count: e.g. "(৫টি)", "(২টি)", "৫টি", "২টি", "(দুটি)", "(তিনটি)"
  const parenMatch = text.match(/(?:\(|（|\s|^)([০-৯0-9]+|[a-zA-Z\u0980-\u09FF]+)\s*টি(?:\)|）|\s|$|:|\-)/i);
  if (parenMatch) {
    const raw = parenMatch[1].trim();
    if (BENGALI_WORD_NUMBER_MAP[raw]) {
      return BENGALI_WORD_NUMBER_MAP[raw];
    }
    const cleanDigits = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
    const num = parseInt(cleanDigits, 10);
    if (!isNaN(num) && num > 0) {
      return num;
    }
  }

  // 2. Choice phrases: "যেকোনো ৫টি", "যে কোনো ৩টি", "answer any 4"
  const match = text.match(
    /(?:যে\s*কোনো|যেকোনো|যে\s*কোন|যেকোন|বিকল্প|answer\s*any)\s*([০-৯0-9]+|[^\s,•:]+)/i
  );
  if (match) {
    const raw = match[1].trim();
    if (BENGALI_WORD_NUMBER_MAP[raw]) {
      return BENGALI_WORD_NUMBER_MAP[raw];
    }
    const cleanDigits = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
    const num = parseInt(cleanDigits, 10);
    if (!isNaN(num) && num > 0) {
      return num;
    }
  }
  return null;
}

/**
 * Computes the effective number of questions to answer in a section.
 */
export function getSectionAttemptCount(section: Section, totalQuestionsCount: number): number {
  if (totalQuestionsCount <= 0) return 0;
  if (section.attemptCount && section.attemptCount > 0) {
    return Math.min(section.attemptCount, totalQuestionsCount);
  }
  const detected = parseAttemptCountFromText(
    `${section.title} ${section.instructions || ''}`
  );
  if (detected && detected > 0) {
    return Math.min(detected, totalQuestionsCount);
  }
  return totalQuestionsCount;
}

/**
 * Calculates section marks and returns formatted formula string (e.g. [২ × ৩ = ৬])
 */
export function getSectionMarksDetails(
  section: Section,
  questions: Question[],
  isBn: boolean
): {
  marksPerQ: number;
  attemptCount: number;
  totalMarks: number;
  formula: string;
} {
  const count = questions.length;
  if (count === 0) {
    return { marksPerQ: 0, attemptCount: 0, totalMarks: 0, formula: '' };
  }

  const marksPerQ = section.marksPerQuestion && section.marksPerQuestion > 0
    ? section.marksPerQuestion
    : (questions[0]?.marks || 1);

  const attemptCount = getSectionAttemptCount(section, count);
  const totalMarks = marksPerQ * attemptCount;

  // Custom formula override if provided
  if (section.customMarksFormula) {
    return {
      marksPerQ,
      attemptCount,
      totalMarks,
      formula: section.customMarksFormula,
    };
  }

  const formula = `${formatBengaliNumber(marksPerQ, isBn)} × ${formatBengaliNumber(attemptCount, isBn)} = ${formatBengaliNumber(totalMarks, isBn)}`;

  return {
    marksPerQ,
    attemptCount,
    totalMarks,
    formula,
  };
}

/**
 * Calculates total allocated marks across all sections respecting attempt counts.
 * (e.g. 5 + 6 + 9 = 20)
 */
export function calculateAllocatedMarks(
  sections: Section[],
  questionsMap: Record<string, Question>
): number {
  return sections.reduce((total, section) => {
    const secQuestions = section.questionIds
      .map((id) => questionsMap[id])
      .filter((q): q is Question => Boolean(q));

    if (secQuestions.length === 0) return total;
    const details = getSectionMarksDetails(section, secQuestions, false);
    return total + details.totalMarks;
  }, 0);
}

// Bengali alphabet letters for Dag Nong (ক, খ, গ, ঘ, ঙ, চ...)
export const BENGALI_ALPHA = [
  'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ',
  'ট', 'ঠ', 'ড', 'ঢ', 'ণ', 'ত', 'থ', 'দ', 'ধ', 'ন',
  'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র', 'ল', 'শ', 'ষ',
  'স', 'হ'
];

export const ENGLISH_ALPHA = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
  'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't',
  'u', 'v', 'w', 'x', 'y', 'z'
];

export const ROMAN_NUMERALS = [
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
  'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx'
];

/**
 * Formats leading section numbers according to the selected numbering language.
 * (e.g. "১. সঠিক উত্তরটি..." <-> "1. সঠিক উত্তরটি...")
 */
export function formatSectionTitleNumbering(
  title: string,
  numberingLang?: 'bn' | 'en'
): string {
  if (!title) return '';
  if (!numberingLang) return title;

  if (numberingLang === 'en') {
    const bnDigits = '০১২৩৪৫৬৭৮৯';
    // Replace leading Bengali numerals e.g. "১. " -> "1. ", "১) " -> "1) "
    return title.replace(/^([০-৯]+)(\.|\)|\/|-|:|\s)/, (_, digits, sep) => {
      const enDigits = digits.replace(/[০-৯]/g, (d: string) => String(bnDigits.indexOf(d)));
      return `${enDigits}${sep}`;
    });
  } else {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    // Replace leading English numerals e.g. "1. " -> "১. ", "1) " -> "১) "
    return title.replace(/^([0-9]+)(\.|\)|\/|-|:|\s)/, (_, digits, sep) => {
      const bDigits = digits.replace(/[0-9]/g, (d: string) => bnDigits[+d] || d);
      return `${bDigits}${sep}`;
    });
  }
}

/**
 * Formats question sub-numbering (দাগ নং) according to selected format and language.
 * Supports both Bengali (১, ২ / ক, খ) and English (1, 2 / a, b) options.
 */
export function formatQuestionNumber(
  sectionIndex: number,
  questionIndexInSection: number,
  globalIndex: number,
  numberingFormat: 'sub_numbers' | 'continuous' = 'sub_numbers',
  subStyle: 'bengali' | 'alpha' | 'roman' | 'numeric' = 'bengali',
  isBn: boolean = true,
  numberingLanguage?: 'bn' | 'en'
): string {
  // If numberingLanguage is provided, it determines whether digits and letters are English or Bengali
  const effectiveLang = numberingLanguage || (isBn ? 'bn' : 'en');
  const isBangla = effectiveLang === 'bn';

  if (numberingFormat === 'continuous') {
    return `${formatBengaliNumber(globalIndex, isBangla)}.`;
  }

  // Section sub-numbering format:
  if (!isBangla) {
    // English numbering selected
    if (subStyle === 'bengali') {
      // Auto-map Bengali letter style to English alphabet (a), (b), (c)...
      const letter = ENGLISH_ALPHA[questionIndexInSection] || String.fromCharCode(97 + questionIndexInSection);
      return `(${letter})`;
    } else if (subStyle === 'numeric') {
      return `(${questionIndexInSection + 1})`;
    } else if (subStyle === 'roman') {
      const roman = ROMAN_NUMERALS[questionIndexInSection] || String(questionIndexInSection + 1);
      return `(${roman})`;
    } else {
      const letter = ENGLISH_ALPHA[questionIndexInSection] || String.fromCharCode(97 + questionIndexInSection);
      return `(${letter})`;
    }
  } else {
    // Bengali numbering selected
    if (subStyle === 'bengali') {
      const letter = BENGALI_ALPHA[questionIndexInSection] || String(questionIndexInSection + 1);
      return `(${letter})`;
    } else if (subStyle === 'alpha') {
      const letter = ENGLISH_ALPHA[questionIndexInSection] || String.fromCharCode(97 + questionIndexInSection);
      return `(${letter})`;
    } else if (subStyle === 'roman') {
      const roman = ROMAN_NUMERALS[questionIndexInSection] || String(questionIndexInSection + 1);
      return `(${roman})`;
    } else {
      // numeric restarting per section: (১), (২), (৩)...
      return `(${formatBengaliNumber(questionIndexInSection + 1, true)})`;
    }
  }
}
