import { ExtractedOcrResult, QuestionType } from '../types/questionPaper';

export interface ImageInputItem {
  data: string; // base64
  mimeType: string;
}

const BACKEND_URL_STORAGE_KEY = 'qpm_backend_url';
const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const FALLBACK_BACKEND_ORIGIN =
  ENV_API_BASE || 'https://question-paper-maker-app.vercel.app';

export function getSavedBackendUrl(): string {
  try {
    if (typeof window === 'undefined') return ENV_API_BASE;
    const saved = (localStorage.getItem(BACKEND_URL_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
    return saved || ENV_API_BASE;
  } catch {
    return ENV_API_BASE;
  }
}

export function setSavedBackendUrl(url: string): string {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
  const normalized =
    cleaned && !/^https?:\/\//i.test(cleaned) ? `https://${cleaned}` : cleaned;
  try {
    if (typeof window !== 'undefined') {
      if (normalized) {
        localStorage.setItem(BACKEND_URL_STORAGE_KEY, normalized);
      } else {
        localStorage.removeItem(BACKEND_URL_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

async function callSingleOcrBatch(
  endpoint: string,
  images: ImageInputItem[],
  classLevel: string,
  subject: string
): Promise<ExtractedOcrResult> {
  const maxAttempts = 4;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      let response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images,
          classLevel,
          subject,
        }),
      });

      if (!response.ok && response.status === 404 && endpoint === '/api/ocr-extract') {
        response = await fetch(`${FALLBACK_BACKEND_ORIGIN}/api/ocr-extract`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            images,
            classLevel,
            subject,
          }),
        });
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const rawErr = errData.details || errData.error || `Server error (${response.status})`;
        const isTransient = response.status === 503 || response.status === 504 || response.status === 429;
        if (isTransient && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, attempt * 1800));
          continue;
        }
        throw new Error(rawErr);
      }

      const data = await response.json();
      if (data.success && data.data) {
        return data.data as ExtractedOcrResult;
      }
      throw new Error('সার্ভার থেকে সঠিক ফরম্যাটে তথ্য পাওয়া যায়নি।');
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const msg = lastError.message || '';
      const isTransient =
        msg.includes('503') ||
        msg.includes('504') ||
        msg.includes('429') ||
        msg.includes('ব্যস্ত') ||
        msg.includes('timeout') ||
        msg.includes('high demand') ||
        msg.includes('UNAVAILABLE');
      if (isTransient && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 1800));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error('স্ক্যান করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const BN_SUB_LABELS = [
  'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ',
  'ট', 'ঠ', 'ড', 'ঢ', 'ণ', 'ত', 'থ', 'দ', 'ধ', 'ন',
  'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র', 'ল', 'শ', 'ষ', 'স', 'হ',
];
const ROMAN_SUB_LABELS = [
  'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x',
  'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx',
];
const BN_WORD_COUNTS: Record<string, number> = {
  একটি: 1, দুটি: 2, দুইটি: 2, তিনটি: 3, চারটি: 4, পাঁচটি: 5,
  ছয়টি: 6, ছয়টি: 6, সাতটি: 7, আটটি: 8, নয়টি: 9, নয়টি: 9, দশটি: 10,
  এগারোটি: 11, বারোটি: 12, পনেরোটি: 15, বিশটি: 20,
};

function toLatinDigits(str: string): string {
  return (str || '').replace(/[০-৯]/g, (d) => {
    const idx = BN_DIGITS.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

function toBengaliDigits(str: string): string {
  return (str || '').replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] || d);
}

interface SubLabelInfo {
  scheme: 'bn' | 'en' | 'roman' | 'num';
  index: number;
  raw: string;
}

function parseSubLabel(label?: string, fallbackText?: string): SubLabelInfo | null {
  const tryParse = (token: string): SubLabelInfo | null => {
    const clean = token.replace(/[\(\)\[\]\.\-:।\s]/g, '').trim();
    if (!clean) return null;
    const bnIdx = BN_SUB_LABELS.indexOf(clean);
    if (bnIdx >= 0) return { scheme: 'bn', index: bnIdx, raw: clean };
    const lower = clean.toLowerCase();
    const romanIdx = ROMAN_SUB_LABELS.indexOf(lower);
    if (romanIdx >= 0 && (lower === 'i' || lower.length >= 2 || /^[ivx]+$/.test(lower))) {
      // Distinguish single 'i' vs English 'i' later; keep roman for multi-char or 'i'
      if (lower.length >= 2) return { scheme: 'roman', index: romanIdx, raw: lower };
    }
    if (/^[a-z]$/.test(lower)) {
      return { scheme: 'en', index: lower.charCodeAt(0) - 97, raw: lower };
    }
    const latin = toLatinDigits(clean);
    if (/^\d{1,2}$/.test(latin)) {
      const n = parseInt(latin, 10);
      if (n >= 1 && n <= 40) return { scheme: 'num', index: n - 1, raw: clean };
    }
    return null;
  };

  if (label && label.trim()) {
    const parsed = tryParse(label);
    if (parsed) return parsed;
  }
  if (fallbackText) {
    const leadMatch = fallbackText
      .trim()
      .match(/^\s*[\(\[]?\s*([ক-হ]|[a-zA-Z]|[ivxIVX]{2,4}|[০-৯0-9]{1,2})\s*[\)\]\.]/);
    if (leadMatch && leadMatch[1]) {
      return tryParse(leadMatch[1]);
    }
  }
  return null;
}

function parseSectionNumberFromText(title: string, explicitNum?: number | null): number | null {
  if (typeof explicitNum === 'number' && Number.isFinite(explicitNum) && explicitNum >= 1 && explicitNum <= 30) {
    return Math.round(explicitNum);
  }
  const m = (title || '').trim().match(/^([০-৯0-9]{1,2})\s*[।\.:\)\-–—]/);
  if (m && m[1]) {
    const n = parseInt(toLatinDigits(m[1]), 10);
    if (!isNaN(n) && n >= 1 && n <= 30) return n;
  }
  return null;
}

function parseAttemptCountFromText(text: string): number | undefined {
  const s = text || '';
  for (const [word, count] of Object.entries(BN_WORD_COUNTS)) {
    if (s.includes(word)) return count;
  }
  const bnNumMatch = s.match(/([০-৯0-9]{1,2})\s*টি/);
  if (bnNumMatch) {
    const n = parseInt(toLatinDigits(bnNumMatch[1]), 10);
    if (n >= 1 && n <= 30) return n;
  }
  const enMatch = s.match(/\b(?:any|attempt|choose)\s+(\d{1,2})\b/i);
  if (enMatch) {
    const n = parseInt(enMatch[1], 10);
    if (n >= 1 && n <= 30) return n;
  }
  return undefined;
}

interface ParsedFormula {
  marksPerQuestion?: number;
  attemptCount?: number;
  total?: number;
  formula?: string;
  cleanedTitle: string;
}

function parseAndStripFormula(title: string, existingFormula?: string): ParsedFormula {
  const combined = `${title || ''} ${existingFormula || ''}`;
  const formulaRegex = /[\(\[]?\s*([০-৯0-9]{1,2})\s*[×xX\*]\s*([০-৯0-9]{1,2})\s*=\s*([০-৯0-9]{1,3})\s*[\)\]]?/;
  const match = combined.match(formulaRegex);

  let cleanedTitle = (title || '')
    .replace(/\s*[\(\[]?\s*[০-৯0-9]{1,2}\s*[×xX\*]\s*[০-৯0-9]{1,2}\s*=\s*[০-৯0-9]{1,3}\s*[\)\]]?\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const attemptFromWords = parseAttemptCountFromText(title || '');

  if (match) {
    const a = parseInt(toLatinDigits(match[1]), 10);
    const b = parseInt(toLatinDigits(match[2]), 10);
    const total = parseInt(toLatinDigits(match[3]), 10);
    let marksPerQuestion = a;
    let attemptCount = b;

    if (attemptFromWords) {
      if (attemptFromWords === b) {
        marksPerQuestion = a;
        attemptCount = b;
      } else if (attemptFromWords === a) {
        marksPerQuestion = b;
        attemptCount = a;
      }
    }

    const isBn = /[০-৯অ-হ]/.test(combined);
    const fmt = isBn
      ? `${toBengaliDigits(String(marksPerQuestion))} × ${toBengaliDigits(String(attemptCount))} = ${toBengaliDigits(String(total))}`
      : `${marksPerQuestion} × ${attemptCount} = ${total}`;

    return { marksPerQuestion, attemptCount, total, formula: fmt, cleanedTitle };
  }

  return {
    attemptCount: attemptFromWords,
    formula: (existingFormula || '').trim() || undefined,
    cleanedTitle,
  };
}

function isMisclassifiedSectionHeader(text: string): boolean {
  const s = (text || '').trim();
  if (!s || s.length > 130) return false;
  // Never misclassify actual math word problems (usually contain '?' or specific problem statements)
  const hasQuestionMark = s.includes('?') || s.includes('কত') || s.includes('কোনটি');
  if (hasQuestionMark) return false;

  const isBnDirective =
    /(?:নিচের|নীচের|নিম্নলিখিত)\s*প্রশ্ন(?:গুলির|গুলোর|টির|সমূহের)\s*(?:উত্তর|গণিতের|সমাধান)/i.test(s) ||
    /(?:গণিতের\s*ভাষায়|গণিতের\s*ভাষায়)\s*সমাধান\s*কর/i.test(s) ||
    /^(?:[০-৯0-9]{1,2}\s*[।\.:\)]\s*)?(?:বিভাগ|খণ্ড)\s*['"‘’]?[ক-ঙ১-৯]/i.test(s);

  const isEnDirective =
    /^(?:\d{1,2}\s*[\.\)]\s*)?(?:Section|Group|Part)\s+[A-Z0-9]/i.test(s) ||
    /^(?:\d{1,2}\s*[\.\)]\s*)?Answer\s+(?:any|the\s+following)/i.test(s);

  const hasChoiceAndFormula =
    /(?:যে\s*কোনো|যেকোনো|\bany\s+\d)/i.test(s) &&
    /[০-৯0-9]{1,2}\s*[×xX\*]\s*[০-৯0-9]{1,2}\s*=\s*[০-৯0-9]{1,3}/.test(s);

  return isBnDirective || isEnDirective || hasChoiceAndFormula;
}

function isGenericFakeTitle(title: string): boolean {
  const clean = (title || '').replace(/[:।.\-–—\s]/g, '').toLowerCase();
  if (!clean) return true;
  const generics = new Set([
    'গণিত', 'অঙ্ক', 'অংক', 'math', 'mathematics', 'বাংলা', 'bengali',
    'english', 'ইংরেজি', 'বিজ্ঞান', 'science', 'generalscience',
    'প্রশ্ন', 'প্রশ্নাবলী', 'প্রশ্নাবলি', 'questions', 'questionpaper',
    'সাধারণ', 'general', 'section', 'বিভাগ', 'continuation', 'continued',
  ]);
  return generics.has(clean);
}

interface NormalizedSectionBucket {
  title: string;
  sectionNumber: number | null;
  isContinuation: boolean;
  instructions: string;
  marksFormula: string;
  attemptCount?: number;
  marksPerQuestion?: number;
  sectionTotalMarks?: number;
  questions: ExtractedOcrResult['questions'];
  pageOrder: number;
  firstSubLabel: SubLabelInfo | null;
  lastSubLabel: SubLabelInfo | null;
}

function normalizeSinglePageOcrResult(
  res: ExtractedOcrResult,
  pageIdx: number
): NormalizedSectionBucket[] {
  const rawQuestions = Array.isArray(res.questions) ? res.questions : [];
  const rawSections = Array.isArray(res.sections) && res.sections.length > 0
    ? res.sections
    : rawQuestions.length > 0
      ? [{
          title: '',
          sectionNumber: null,
          isContinuation: pageIdx > 0,
          instructions: '',
          marksFormula: '',
          questionIndices: rawQuestions.map((_, i) => i),
        }]
      : [];

  // Ensure every question on the page is covered even if AI missed an index in sections
  const covered = new Set<number>();
  const normalizedBuckets: NormalizedSectionBucket[] = [];

  const pushBucket = (
    rawSec: {
      title?: string;
      sectionNumber?: number | null;
      isContinuation?: boolean;
      instructions?: string;
      marksFormula?: string;
      attemptCount?: number;
      marksPerQuestion?: number;
    },
    qList: ExtractedOcrResult['questions'],
    isFirstBucketOnPage: boolean
  ) => {
    if (qList.length === 0) return;

    // Split qList whenever a misclassified section header is hiding inside questions[]
    let currentHeader = { ...rawSec };
    let currentQs: ExtractedOcrResult['questions'] = [];

    const flushCurrent = (firstOnPage: boolean) => {
      if (currentQs.length === 0) return;
      const parsedFormula = parseAndStripFormula(currentHeader.title || '', currentHeader.marksFormula);
      const secNum = parseSectionNumberFromText(parsedFormula.cleanedTitle, currentHeader.sectionNumber);
      const firstSub = parseSubLabel(currentQs[0]?.originalLabel, currentQs[0]?.text);
      const lastSub = parseSubLabel(
        currentQs[currentQs.length - 1]?.originalLabel,
        currentQs[currentQs.length - 1]?.text
      );

      const looksLikeContinuation =
        Boolean(currentHeader.isContinuation) ||
        (secNum === null && isGenericFakeTitle(parsedFormula.cleanedTitle)) ||
        (firstOnPage && secNum === null && firstSub !== null && firstSub.index > 0 && isGenericFakeTitle(parsedFormula.cleanedTitle));

      const mpq = currentHeader.marksPerQuestion && currentHeader.marksPerQuestion > 0
        ? currentHeader.marksPerQuestion
        : parsedFormula.marksPerQuestion;
      const att = currentHeader.attemptCount && currentHeader.attemptCount > 0
        ? currentHeader.attemptCount
        : parsedFormula.attemptCount;
      const totalM = parsedFormula.total || (mpq && att ? mpq * att : undefined);

      // Fix question marks if AI mistakenly wrote the section total (e.g. 24 or 32) on individual questions
      const fixedQs = currentQs.map((q) => {
        let m = Number(q.marks) || 0;
        if (mpq && mpq > 0) {
          if (!m || (totalM && m === totalM && totalM > mpq) || (m > 10 && mpq <= 6)) {
            m = mpq;
          }
        }
        return { ...q, marks: m || 1 };
      });

      normalizedBuckets.push({
        title: looksLikeContinuation ? '' : parsedFormula.cleanedTitle,
        sectionNumber: looksLikeContinuation ? null : secNum,
        isContinuation: looksLikeContinuation,
        instructions: currentHeader.instructions || '',
        marksFormula: looksLikeContinuation ? '' : (parsedFormula.formula || currentHeader.marksFormula || ''),
        attemptCount: looksLikeContinuation ? undefined : att,
        marksPerQuestion: looksLikeContinuation ? undefined : mpq,
        sectionTotalMarks: looksLikeContinuation ? undefined : totalM,
        questions: fixedQs,
        pageOrder: pageIdx,
        firstSubLabel: firstSub,
        lastSubLabel: lastSub,
      });
    };

    let isFirst = isFirstBucketOnPage;
    for (const q of qList) {
      if (isMisclassifiedSectionHeader(q.text)) {
        // Flush questions collected before this misclassified header
        flushCurrent(isFirst);
        isFirst = false;
        currentQs = [];
        const parsed = parseAndStripFormula(q.text, '');
        currentHeader = {
          title: parsed.cleanedTitle,
          sectionNumber: parseSectionNumberFromText(parsed.cleanedTitle, null),
          isContinuation: false,
          instructions: '',
          marksFormula: parsed.formula || '',
          attemptCount: parsed.attemptCount,
          marksPerQuestion: parsed.marksPerQuestion,
        };
      } else {
        currentQs.push(q);
      }
    }
    flushCurrent(isFirst);
  };

  rawSections.forEach((sec, sIdx) => {
    const indices = (sec.questionIndices || []).filter(
      (idx) => typeof idx === 'number' && idx >= 0 && idx < rawQuestions.length && !covered.has(idx)
    );
    indices.forEach((idx) => covered.add(idx));
    const qList = indices.map((idx) => rawQuestions[idx]);
    pushBucket(sec, qList, sIdx === 0);
  });

  // Catch any uncovered questions on the page so nothing is ever lost
  const uncovered = rawQuestions.filter((_, idx) => !covered.has(idx));
  if (uncovered.length > 0) {
    if (normalizedBuckets.length > 0) {
      const last = normalizedBuckets[normalizedBuckets.length - 1];
      last.questions.push(...uncovered);
      last.lastSubLabel = parseSubLabel(
        last.questions[last.questions.length - 1]?.originalLabel,
        last.questions[last.questions.length - 1]?.text
      );
    } else {
      pushBucket({ title: '', sectionNumber: null, isContinuation: pageIdx > 0 }, uncovered, true);
    }
  }

  return normalizedBuckets;
}

function appendContinuationToSection(
  target: NormalizedSectionBucket,
  cont: NormalizedSectionBucket
) {
  const mpq = target.marksPerQuestion;
  const totalM = target.sectionTotalMarks;
  const adjustedQs = cont.questions.map((q) => {
    let m = Number(q.marks) || 0;
    if (mpq && mpq > 0) {
      // Continuation pages rarely repeat the section marks formula, so align with parent section marks
      if (!m || m === 1 || (totalM && m === totalM && totalM > mpq) || (m !== mpq && mpq >= 2 && m <= 2)) {
        m = mpq;
      }
    }
    return { ...q, marks: m || mpq || 1 };
  });
  target.questions.push(...adjustedQs);
  if (cont.lastSubLabel) {
    target.lastSubLabel = cont.lastSubLabel;
  }
}

function mergeOcrResults(results: ExtractedOcrResult[]): ExtractedOcrResult {
  const first = results[0];
  const allBuckets: NormalizedSectionBucket[] = [];
  const mergedInstructions: string[] = [];
  const rawTexts: string[] = [];

  results.forEach((res, pageIdx) => {
    const pageBuckets = normalizeSinglePageOcrResult(res, pageIdx);
    allBuckets.push(...pageBuckets);

    if (Array.isArray(res.detectedInstructions)) {
      for (const inst of res.detectedInstructions) {
        if (inst && !mergedInstructions.includes(inst)) mergedInstructions.push(inst);
      }
    }
    if (res.rawExtractedText) {
      rawTexts.push(res.rawExtractedText);
    }
  });

  // Assemble sections and smartly stitch continuations (handles both sequential and scrambled page uploads!)
  const assembled: NormalizedSectionBucket[] = [];
  const pendingContinuations: { bucket: NormalizedSectionBucket; fallbackPrevSection: NormalizedSectionBucket | null }[] = [];

  for (const bucket of allBuckets) {
    if (!bucket.isContinuation) {
      // Check if an existing section has the exact same section number
      const existing =
        bucket.sectionNumber !== null
          ? assembled.find((s) => s.sectionNumber === bucket.sectionNumber)
          : bucket.title
            ? assembled.find((s) => s.title.toLowerCase() === bucket.title.toLowerCase())
            : undefined;
      if (existing) {
        appendContinuationToSection(existing, bucket);
      } else {
        assembled.push({ ...bucket, questions: [...bucket.questions] });
      }
      continue;
    }

    // It's a continuation bucket (e.g. starts with (গ), (খ), (ঝ) at top of a page)
    const prevSec = assembled.length > 0 ? assembled[assembled.length - 1] : null;
    const contStart = bucket.firstSubLabel;

    // 1. Exact sequential match with immediately preceding section (e.g. prev ends at খ, cont starts at গ)
    if (
      prevSec &&
      contStart &&
      prevSec.lastSubLabel &&
      prevSec.lastSubLabel.scheme === contStart.scheme &&
      contStart.index === prevSec.lastSubLabel.index + 1
    ) {
      appendContinuationToSection(prevSec, bucket);
      continue;
    }

    // 2. If contStart has a clear sub-label > 0 (e.g. (খ), (গ), (ঝ)), check if ANY assembled section matches exact +1
    if (contStart && contStart.index > 0) {
      const exactParent = assembled.find(
        (s) =>
          s.lastSubLabel &&
          s.lastSubLabel.scheme === contStart.scheme &&
          contStart.index === s.lastSubLabel.index + 1
      );
      if (exactParent) {
        appendContinuationToSection(exactParent, bucket);
        continue;
      }
      // Hold in pendingContinuations in case its parent section was uploaded on a later out-of-order page!
      pendingContinuations.push({ bucket, fallbackPrevSection: prevSec });
      continue;
    }

    // 3. No clear sub-label info: attach cleanly to previous section in page order
    if (prevSec) {
      appendContinuationToSection(prevSec, bucket);
    } else {
      assembled.push({ ...bucket, isContinuation: false, questions: [...bucket.questions] });
    }
  }

  // Iteratively stitch pending continuations (resolves chains like ৫(ক) -> (খ..জ) -> (ঝ)!)
  let remaining = [...pendingContinuations];
  // Sort by starting sub-label index so (খ..জ) attaches before (ঝ)
  remaining.sort((a, b) => (a.bucket.firstSubLabel?.index ?? 99) - (b.bucket.firstSubLabel?.index ?? 99));

  let madeProgress = true;
  while (madeProgress && remaining.length > 0) {
    madeProgress = false;
    const nextRemaining: typeof remaining = [];
    for (const item of remaining) {
      const contStart = item.bucket.firstSubLabel;
      const exactParent =
        contStart
          ? assembled.find(
              (s) =>
                s.lastSubLabel &&
                s.lastSubLabel.scheme === contStart.scheme &&
                contStart.index === s.lastSubLabel.index + 1
            )
          : undefined;
      if (exactParent) {
        appendContinuationToSection(exactParent, item.bucket);
        madeProgress = true;
      } else {
        nextRemaining.push(item);
      }
    }
    remaining = nextRemaining;
  }

  // Fallback for any still-unmatched continuations (e.g. OCR skipped one letter or misread a label)
  for (const item of remaining) {
    const contStart = item.bucket.firstSubLabel;
    let bestParent: NormalizedSectionBucket | null = null;
    if (contStart) {
      let bestGap = 999;
      for (const s of assembled) {
        if (s.lastSubLabel && s.lastSubLabel.scheme === contStart.scheme) {
          const gap = contStart.index - s.lastSubLabel.index;
          if (gap > 0 && gap <= 3 && gap < bestGap) {
            bestGap = gap;
            bestParent = s;
          }
        }
      }
    }
    const target = bestParent || item.fallbackPrevSection || assembled[assembled.length - 1];
    if (target) {
      appendContinuationToSection(target, item.bucket);
    } else {
      assembled.push({ ...item.bucket, isContinuation: false, questions: [...item.bucket.questions] });
    }
  }

  // Sort numbered sections in strict ascending order (১ → ২ → ৩ → ৪ → ৫ → ৬) if sections were uploaded out of order
  const numberedCount = assembled.filter((s) => s.sectionNumber !== null).length;
  if (numberedCount >= 2) {
    assembled.sort((a, b) => {
      if (a.sectionNumber !== null && b.sectionNumber !== null) {
        return a.sectionNumber - b.sectionNumber;
      }
      if (a.sectionNumber !== null) return -1;
      if (b.sectionNumber !== null) return 1;
      return a.pageOrder - b.pageOrder;
    });
  }

  // Flatten assembled sections back into clean sequential mergedQuestions + mergedSections
  const mergedQuestions: ExtractedOcrResult['questions'] = [];
  const mergedSections: NonNullable<ExtractedOcrResult['sections']> = [];

  for (const sec of assembled) {
    if (sec.questions.length === 0) continue;
    const startIdx = mergedQuestions.length;
    mergedQuestions.push(...sec.questions);
    const indices = sec.questions.map((_, i) => startIdx + i);
    mergedSections.push({
      title: sec.title,
      sectionNumber: sec.sectionNumber,
      isContinuation: false,
      instructions: sec.instructions,
      marksFormula: sec.marksFormula,
      attemptCount: sec.attemptCount,
      marksPerQuestion: sec.marksPerQuestion,
      questionIndices: indices,
    });
  }

  return {
    ...first,
    detectedSchoolName: results.find((r) => r.detectedSchoolName)?.detectedSchoolName || first.detectedSchoolName,
    detectedSubHeader: results.find((r) => r.detectedSubHeader)?.detectedSubHeader || first.detectedSubHeader,
    detectedAddress: results.find((r) => r.detectedAddress)?.detectedAddress || first.detectedAddress,
    detectedPhone: results.find((r) => r.detectedPhone)?.detectedPhone || first.detectedPhone,
    detectedTeacherName: results.find((r) => r.detectedTeacherName)?.detectedTeacherName || first.detectedTeacherName,
    detectedExamName: results.find((r) => r.detectedExamName)?.detectedExamName || first.detectedExamName,
    detectedSubject: results.find((r) => r.detectedSubject)?.detectedSubject || first.detectedSubject,
    detectedClass: results.find((r) => r.detectedClass)?.detectedClass || first.detectedClass,
    detectedFullMarks: results.find((r) => Number(r.detectedFullMarks) > 0)?.detectedFullMarks || first.detectedFullMarks,
    detectedDuration: results.find((r) => r.detectedDuration)?.detectedDuration || first.detectedDuration,
    detectedInstructions: mergedInstructions.length > 0 ? mergedInstructions : first.detectedInstructions,
    rawExtractedText: rawTexts.join('\n\n---\n\n'),
    sections: mergedSections.length > 0 ? mergedSections : undefined,
    questions: mergedQuestions,
  };
}

export async function extractQuestionsFromImages(
  images: ImageInputItem[],
  classLevel: string = 'Class 10',
  subject: string = 'General',
  onPageProgress?: (currentPage: number, totalPages: number) => void
): Promise<ExtractedOcrResult> {
  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean((window as any).Capacitor?.isNativePlatform?.());

  const configuredBase = getSavedBackendUrl();

  try {
    let endpoint = '/api/ocr-extract';
    if (configuredBase) {
      endpoint = `${configuredBase}/api/ocr-extract`;
    } else if (isCapacitorNative) {
      endpoint = `${FALLBACK_BACKEND_ORIGIN}/api/ocr-extract`;
    } else if (
      typeof window !== 'undefined' &&
      window.location.hostname.includes('netlify.app')
    ) {
      endpoint = `${FALLBACK_BACKEND_ORIGIN}/api/ocr-extract`;
    }

    // Scan 1 page per request so multi-page papers (2-10 pages) NEVER hit Vercel 504 timeouts
    const pageResults: ExtractedOcrResult[] = [];
    for (let i = 0; i < images.length; i++) {
      if (onPageProgress) {
        onPageProgress(i + 1, images.length);
      }
      if (i > 0) {
        // Brief pause between consecutive pages to avoid burst 503/429 spikes on free-tier keys
        await new Promise((r) => setTimeout(r, 700));
      }
      const singleRes = await callSingleOcrBatch(endpoint, [images[i]], classLevel, subject);
      pageResults.push(singleRes);
    }

    const merged = mergeOcrResults(pageResults);
    if (!merged.questions || merged.questions.length === 0) {
      throw new Error('ছবিগুলো থেকে কোনো প্রশ্ন শনাক্ত করা যায়নি। অনুগ্রহ করে আরও স্পষ্ট ও সোজা করে ছবি তুলুন।');
    }
    return merged;
  } catch (err: any) {
    console.error('OCR Extraction failed:', err);
    const msg = String(err?.message || '');
    if (
      isCapacitorNative &&
      (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed'))
    ) {
      throw new Error(
        `সার্ভার (${configuredBase || FALLBACK_BACKEND_ORIGIN}) সংযোগ পাওয়া যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।`
      );
    }
    throw err;
  }
}

export async function extractQuestionsFromImage(
  imageBase64: string,
  mimeType: string,
  classLevel: string = 'Class 10',
  subject: string = 'General'
): Promise<ExtractedOcrResult> {
  return extractQuestionsFromImages(
    [{ data: imageBase64, mimeType: mimeType || 'image/jpeg' }],
    classLevel,
    subject
  );
}

export function parseQuestionsFromRawTextFallback(
  rawText: string,
  classLevel: string,
  subject: string,
  confidence: 'high' | 'medium' | 'low' = 'medium',
  note: string = 'Questions parsed from raw text. Please review marks and options.'
): ExtractedOcrResult {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
  const questions: ExtractedOcrResult['questions'] = [];

  let currentText = '';
  let currentOptions: string[] = [];
  let currentMarks = 1;
  let currentType: QuestionType = 'short';

  function flush() {
    if (currentText) {
      if (currentOptions.length >= 2) {
        currentType = 'mcq';
      }
      questions.push({
        text: currentText,
        type: currentType,
        marks: currentMarks,
        options: currentOptions.length > 0 ? currentOptions : undefined,
        classLevel,
        subject,
        chapter: 'General Topic',
      });
      currentText = '';
      currentOptions = [];
      currentMarks = 1;
      currentType = 'short';
    }
  }

  for (const line of lines) {
    // Check if line looks like question start (e.g. "1.", "Q1.", "১.", "(1)")
    const isQuestionStart = /^(\d+|[১-৯]+|[a-zA-Z])[\.\)\-]\s+/.test(line) || /^(Q\d+|প্রশ্ন\s*[\d১-৯]+)/i.test(line);
    // Check if line looks like an option (e.g. "(a)", "(ক)", "A.", "ক)")
    const isOption = /^(\([a-dA-Dক-ঘ]\)|[a-dA-Dক-ঘ][\.\)])\s+/.test(line);

    if (isOption) {
      currentOptions.push(line.replace(/^(\([a-dA-Dক-ঘ]\)|[a-dA-Dক-ঘ][\.\)])\s+/, ''));
    } else if (isQuestionStart) {
      flush();
      currentText = line.replace(/^(\d+|[১-৯]+|[a-zA-Z])[\.\)\-]\s+/, '').replace(/^(Q\d+|প্রশ্ন\s*[\d১-৯]+)[:\.\s]*/i, '');
      const marksMatch = line.match(/\[(?:মান|নম্বর|marks)?\s*[:=]?\s*([0-9১-৯]+)\]/i) || line.match(/\(([0-9১-৯]+)\s*(?:মান|marks)\)/i);
      if (marksMatch) {
        const rawM = marksMatch[1];
        const num = parseInt(rawM.replace(/[১-৯]/g, (d) => '১২৩৪৫৬৭৮৯'['১'.indexOf(d)] || d), 10);
        currentMarks = isNaN(num) ? 1 : num;
      }
    } else {
      if (currentText) {
        currentText += ' ' + line;
      } else {
        currentText = line;
      }
    }
  }

  flush();

  return {
    rawExtractedText: rawText,
    confidence,
    confidenceNote: note,
    questions,
  };
}
