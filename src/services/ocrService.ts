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
  const maxAttempts = 2;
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
          await new Promise((r) => setTimeout(r, 1500));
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
        msg.includes('503') || msg.includes('504') || msg.includes('high demand') || msg.includes('UNAVAILABLE');
      if (isTransient && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new Error('স্ক্যান করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
}

function mergeOcrResults(results: ExtractedOcrResult[]): ExtractedOcrResult {
  if (results.length === 1) return results[0];

  const first = results[0];
  const mergedQuestions: ExtractedOcrResult['questions'] = [];
  const mergedSections: NonNullable<ExtractedOcrResult['sections']> = [];
  const mergedInstructions: string[] = [];
  const rawTexts: string[] = [];

  for (const res of results) {
    const baseOffset = mergedQuestions.length;
    const pageQuestions = Array.isArray(res.questions) ? res.questions : [];
    mergedQuestions.push(...pageQuestions);

    if (Array.isArray(res.sections) && res.sections.length > 0) {
      for (const sec of res.sections) {
        const shiftedIndices = (sec.questionIndices || [])
          .map((idx) => idx + baseOffset)
          .filter((idx) => idx >= 0 && idx < mergedQuestions.length);
        if (shiftedIndices.length === 0) continue;

        const cleanTitle = (sec.title || '').trim();
        const prevSection = mergedSections[mergedSections.length - 1];
        // If a page continues the same section title (or has an empty continuation title), merge seamlessly
        if (
          prevSection &&
          (!cleanTitle ||
            (prevSection.title && cleanTitle.toLowerCase() === prevSection.title.trim().toLowerCase()))
        ) {
          prevSection.questionIndices.push(...shiftedIndices);
        } else {
          mergedSections.push({
            title: cleanTitle,
            instructions: sec.instructions || '',
            marksFormula: sec.marksFormula || '',
            questionIndices: shiftedIndices,
          });
        }
      }
    } else if (pageQuestions.length > 0) {
      const indices = pageQuestions.map((_, i) => baseOffset + i);
      const prevSection = mergedSections[mergedSections.length - 1];
      if (prevSection) {
        prevSection.questionIndices.push(...indices);
      } else {
        mergedSections.push({
          title: '',
          instructions: '',
          marksFormula: '',
          questionIndices: indices,
        });
      }
    }

    if (Array.isArray(res.detectedInstructions)) {
      for (const inst of res.detectedInstructions) {
        if (inst && !mergedInstructions.includes(inst)) mergedInstructions.push(inst);
      }
    }
    if (res.rawExtractedText) {
      rawTexts.push(res.rawExtractedText);
    }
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
    detectedFullMarks: results.find((r) => r.detectedFullMarks)?.detectedFullMarks || first.detectedFullMarks,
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
