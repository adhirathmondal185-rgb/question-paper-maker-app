import { GoogleGenAI } from '@google/genai';

function extractJsonFromText(rawText: string) {
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      return JSON.parse(jsonMatch[1]);
    }
    const startIdx = rawText.indexOf('{');
    const endIdx = rawText.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return JSON.parse(rawText.substring(startIdx, endIdx + 1));
    }
    throw new Error('Failed to parse OCR response as JSON');
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}:timeout`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function callModel(
  ai: GoogleGenAI,
  modelId: string,
  parts: any[],
  timeoutMs: number,
  disableThinking: boolean,
  attemptLog: string[]
): Promise<{ model: string; text: string }> {
  const config: any = {
    responseMimeType: 'application/json',
    temperature: 0.1,
  };
  if (disableThinking) {
    config.thinkingConfig = { thinkingBudget: 0 };
  }
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: modelId,
        contents: { parts },
        config,
      }),
      timeoutMs,
      modelId
    );
    const text = response?.text || '';
    if (!text.trim()) {
      throw new Error(`${modelId}:empty`);
    }
    return { model: modelId, text };
  } catch (err: any) {
    const msg = String(err?.message || err);
    const codeMatch = msg.match(/\b(400|401|403|404|429|500|503|504)\b/);
    const tag = codeMatch ? codeMatch[1] : msg.includes('timeout') ? 'timeout' : 'err';
    attemptLog.push(`${modelId}:${tag}`);
    throw err;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
      version: 'ocr-race-v2',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      images,
      imageBase64,
      mimeType = 'image/jpeg',
      rawText,
      classLevel = 'Class 10',
      subject = 'General',
    } = body;

    const hasImages = (Array.isArray(images) && images.length > 0) || Boolean(imageBase64);
    if (!hasImages && !rawText) {
      return res.status(400).json({ error: 'Please provide either an image or text to extract questions from.' });
    }

    const parts: any[] = [];
    if (Array.isArray(images) && images.length > 0) {
      for (const item of images) {
        const raw = typeof item === 'string' ? item : item.data || item.imageBase64;
        const type = typeof item === 'object' && item.mimeType ? item.mimeType : mimeType;
        if (raw) {
          parts.push({
            inlineData: {
              mimeType: type || 'image/jpeg',
              data: raw.replace(/^data:[^;]+;base64,/, ''),
            },
          });
        }
      }
    } else if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: String(imageBase64).replace(/^data:[^;]+;base64,/, ''),
        },
      });
    }

    const promptText = `
You are an expert OCR exam question extractor for Bengali and English handwritten or printed exam papers.
Extract every question on this page accurately in order, preserving Bengali/English wording, math symbols, fractions, powers, MCQ options, and attempt limits.

Context: Class=${classLevel}, Subject=${subject}
${rawText ? `Input raw text:\n${rawText}` : ''}

Rules:
1. Extract header fields if visible (empty string "" if not visible): detectedSchoolName, detectedSubHeader, detectedAddress, detectedPhone, detectedTeacherName, detectedExamName, detectedSubject, detectedClass, detectedFullMarks, detectedDuration, detectedInstructions.
2. Set each question "type" to ONE of: "mcq", "very_short", "short", "long", "true_false", "fill_blank".
3. Do NOT include leading question numbers (1., ১., (i), (ক)) inside "text", and do NOT repeat MCQ options inside "text".
4. NEVER expand single-word vocabulary items into full sentences; keep exact words written.
5. Preserve attempt counts like "(৫টি)" or "(যেকোনো দশটি)" in section titles.
6. Leave "rawExtractedText" as empty string "" for fast response.

Return ONLY valid compact JSON:
{
  "detectedSchoolName": "",
  "detectedSubHeader": "",
  "detectedAddress": "",
  "detectedPhone": "",
  "detectedTeacherName": "",
  "detectedExamName": "",
  "detectedSubject": "${subject}",
  "detectedClass": "${classLevel}",
  "detectedFullMarks": 50,
  "detectedDuration": "",
  "detectedInstructions": [],
  "rawExtractedText": "",
  "confidence": "high",
  "confidenceNote": "",
  "sections": [
    {
      "title": "",
      "instructions": "",
      "marksFormula": "",
      "questionIndices": [0]
    }
  ],
  "questions": [
    {
      "text": "",
      "type": "short",
      "marks": 1,
      "options": [],
      "correctAnswer": "",
      "chapter": "",
      "subject": "${subject}",
      "classLevel": "${classLevel}"
    }
  ]
}
`;

    parts.push({ text: promptText });

    const ai = new GoogleGenAI({ apiKey });
    const attemptLog: string[] = [];
    let winner: { model: string; text: string } | null = null;

    // Wave 1: Race fast independent serving pools in parallel (first healthy pool wins immediately!)
    try {
      winner = await Promise.any([
        callModel(ai, 'gemini-2.5-flash-lite', parts, 24000, false, attemptLog),
        callModel(ai, 'gemini-3.1-flash-lite-preview', parts, 24000, false, attemptLog),
        callModel(ai, 'gemini-3-flash-preview', parts, 24000, false, attemptLog),
      ]);
    } catch {
      // Wave 2 fallback: race standard flash pools
      try {
        winner = await Promise.any([
          callModel(ai, 'gemini-2.5-flash', parts, 26000, true, attemptLog),
          callModel(ai, 'gemini-flash-lite-latest', parts, 26000, false, attemptLog),
          callModel(ai, 'gemini-flash-latest', parts, 26000, false, attemptLog),
        ]);
      } catch {
        winner = null;
      }
    }

    if (!winner || !winner.text) {
      const diag = attemptLog.join(', ');
      const hasAuthIssue = diag.includes(':400') || diag.includes(':401') || diag.includes(':403');
      const hasQuotaIssue = diag.includes(':429');
      return res.status(hasQuotaIssue ? 429 : hasAuthIssue ? 403 : 503).json({
        error: hasAuthIssue
          ? `Vercel-এ দেওয়া GEMINI_API_KEY সঠিক নয় বা অকার্যকর (${diag})।`
          : hasQuotaIssue
            ? `আপনার Gemini API Key-এর ফ্রি লিমিট সাময়িকভাবে শেষ হয়ে গেছে। ১ মিনিট পর আবার চেষ্টা করুন (${diag})।`
            : `AI সার্ভার ব্যস্ত আছে, কয়েক সেকেন্ড পর আবার চেষ্টা করুন (${diag})।`,
        details: hasAuthIssue
          ? `Vercel-এ দেওয়া GEMINI_API_KEY সঠিক নয় বা অকার্যকর (${diag})।`
          : hasQuotaIssue
            ? `আপনার Gemini API Key-এর ফ্রি লিমিট সাময়িকভাবে শেষ হয়ে গেছে। ১ মিনিট পর আবার চেষ্টা করুন (${diag})।`
            : `AI সার্ভার ব্যস্ত আছে, কয়েক সেকেন্ড পর আবার চেষ্টা করুন (${diag})।`,
        attempts: attemptLog,
      });
    }

    const parsed = extractJsonFromText(winner.text);
    return res.status(200).json({ success: true, model: winner.model, data: parsed });
  } catch (error: any) {
    console.error('Vercel OCR error:', error);
    return res.status(500).json({
      error: 'Failed to extract questions via OCR.',
      details: String(error?.message || 'Server error'),
    });
  }
}
