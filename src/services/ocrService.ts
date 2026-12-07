import { ExtractedOcrResult, QuestionType } from '../types/questionPaper';

export interface ImageInputItem {
  data: string; // base64
  mimeType: string;
}

const BACKEND_URL_STORAGE_KEY = 'qpm_backend_url';
const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const FALLBACK_BACKEND_ORIGIN =
  ENV_API_BASE || 'https://ais-pre-glegq5qdvn2afn4burio42-431245731112.asia-southeast1.run.app';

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

export async function extractQuestionsFromImages(
  images: ImageInputItem[],
  classLevel: string = 'Class 10',
  subject: string = 'General'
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

    let response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        images,
        classLevel,
        subject,
      }),
    });

    // If relative /api/ocr-extract returns 404 on a static host, try fallback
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
      throw new Error(errData.details || errData.error || `Server error (${response.status})`);
    }

    const data = await response.json();
    if (data.success && data.data) {
      const result = data.data as ExtractedOcrResult;
      if (!result.questions || result.questions.length === 0) {
        throw new Error('ছবিগুলো থেকে কোনো প্রশ্ন শনাক্ত করা যায়নি। অনুগ্রহ করে আরও স্পষ্ট ও সোজা করে ছবি তুলুন।');
      }
      return result;
    }
    throw new Error('সার্ভার থেকে সঠিক ফরম্যাটে তথ্য পাওয়া যায়নি।');
  } catch (err: any) {
    console.error('OCR Extraction failed:', err);
    const msg = String(err?.message || '');
    if (
      isCapacitorNative &&
      (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed'))
    ) {
      throw new Error(
        configuredBase
          ? `সার্ভার (${configuredBase}) সংযোগ পাওয়া যায়নি। ইন্টারনেট সংযোগ ও Vercel ডোমেইন যাচাই করুন।`
          : 'Android অ্যাপে স্ক্যান চালু করতে আপনার Vercel ওয়েবসাইট লিংক যুক্ত করুন: Settings → স্ক্যান সার্ভার URL-এ আপনার Vercel লিংক (যেমন https://your-app.vercel.app) সেভ করুন।'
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
