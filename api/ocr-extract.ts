import { GoogleGenAI, ThinkingLevel } from '@google/genai';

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
  thinkingLevel: ThinkingLevel | null,
  attemptLog: string[]
): Promise<{ model: string; text: string }> {
  const config: any = {
    responseMimeType: 'application/json',
  };
  if (thinkingLevel) {
    config.thinkingConfig = { thinkingLevel };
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
      version: 'ocr-race-v4',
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
You are an expert OCR exam paper transcriber for Bengali and English handwritten or printed school question papers.
Transcribe EVERY numbered section and EVERY sub-question on this single page in exact top-to-bottom order, preserving Bengali/English wording, math symbols, fractions (e.g. ১/১০০০, ৩ ৪/৫, ৯/১১ × ২২/৩৩), decimals, units, and MCQ options. Ignore crossed-out/scribbled-over mistakes.

Context: Class=${classLevel}, Subject=${subject}
${rawText ? `Input raw text:\n${rawText}` : ''}

CRITICAL STRUCTURE RULES (MUST FOLLOW STRICTLY):
1. MAIN SECTION HEADINGS vs SUB-QUESTIONS:
   - Main numbered headings like "১. নীচের প্রশ্নগুলির উত্তর দাও (যেকোনো পাঁচটি) ১×৫=৫", "২. নীচের প্রশ্নগুলির উত্তর দাও (যেকোনো চারটি) ২×৪=৮", "৩. ...", "৪. ...", "৫. নীচের প্রশ্নগুলির গণিতের ভাষায় সমাধান করো (আটটি) ৪×৮=৩২", "৬. ...", "বিভাগ ক", "Section A" are ALWAYS entries in "sections[]", NEVER inside "questions[]"!
   - Sub-questions like (ক), (খ), (গ), (ঘ), (ঙ), (চ), (ছ), (জ), (ঝ) or (a), (b), (i), (ii) belong inside "questions[]".
   - NEVER put a line containing "নিচের প্রশ্নগুলির উত্তর দাও", "নীচের প্রশ্নগুলির", "সমাধান করো (যেকোনো ...)", or a marks formula like "৩×৬=১৮" / "৫×৩=১৫" into "questions[]"! That line MUST start a new object in "sections[]".
2. CONTINUATION AT TOP OF PAGE:
   - If the top of this page starts directly with sub-questions like (গ), (খ), (ঘ), (ঝ) WITHOUT a main numbered section header above them, group those top questions into the FIRST entry of "sections[]" with:
     "isContinuation": true, "sectionNumber": null, "title": "", "marksFormula": ""
   - NEVER invent a fake title like "গণিত" or "Math" or "Section 1" for continuation questions!
3. SECTION NUMBERS & MARKS FORMULAS:
   - For every real numbered section heading, set:
     - "sectionNumber": integer (e.g. 1 for ১., 2 for ২., 3 for ৩., 4 for ৪., 5 for ৫., 6 for ৬.)
     - "isContinuation": false
     - "title": clean heading WITH section number and attempt count, e.g. "৪. নিচের প্রশ্নগুলির উত্তর দাও (যেকোনো ছয়টি)" — DO NOT append the marks formula "৩×৬=১৮" at the end of "title".
     - "marksFormula": e.g. "৩ × ৬ = ১৮" (or "" if none written)
     - "marksPerQuestion": per-question mark integer (for "৪×৮=৩২" or "৪ × ৮ = ৩২", per-question mark is 4; for "৫×৩=১৫", per-question mark is 5; for "১×৫=৫", per-question mark is 1).
     - "attemptCount": how many questions to attempt (e.g. 8 for "আটটি" / "৪×৮=৩২", 3 for "তিনটি" / "৫×৩=১৫", 6 for "ছয়টি" / "৩×৬=১৮").
   - Set EVERY question's "marks" inside that section to "marksPerQuestion" (e.g. 4, NOT the total 32!). NEVER put the section total marks (like 15, 18, 24, 32, 36) as an individual question's "marks".
4. SUB-QUESTION LABELS & CLEAN TEXT:
   - For each question, save its written sub-label in "originalLabel" (e.g. "ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "a", "b", "i", "1"), and DO NOT include the leading label inside "text".
   - Set "type" to ONE of: "mcq", "very_short", "short", "long", "true_false", "fill_blank". Do NOT repeat MCQ options inside "text".
   - NEVER expand single-word vocabulary items into full sentences; keep exact words written.
   - Read numbers and decimals carefully (check leading digits like ১৩২.০৭, ৬২.৫০৬, ৬৭.০০২, ৪১২.৮).
5. Extract header fields ONLY if visible at the top of this page (otherwise empty string "" / 0): detectedSchoolName, detectedSubHeader, detectedAddress, detectedPhone, detectedTeacherName, detectedExamName, detectedSubject, detectedClass, detectedFullMarks, detectedDuration, detectedInstructions.
6. Leave "rawExtractedText" as empty string "" for fast response.

Return ONLY valid compact JSON:
{
  "detectedSchoolName": "",
  "detectedSubHeader": "",
  "detectedAddress": "",
  "detectedPhone": "",
  "detectedTeacherName": "",
  "detectedExamName": "",
  "detectedSubject": "",
  "detectedClass": "",
  "detectedFullMarks": 0,
  "detectedDuration": "",
  "detectedInstructions": [],
  "rawExtractedText": "",
  "confidence": "high",
  "confidenceNote": "",
  "sections": [
    {
      "title": "",
      "sectionNumber": 1,
      "isContinuation": false,
      "instructions": "",
      "marksFormula": "",
      "attemptCount": 0,
      "marksPerQuestion": 0,
      "questionIndices": [0]
    }
  ],
  "questions": [
    {
      "originalLabel": "ক",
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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const attemptLog: string[] = [];
    let winner: { model: string; text: string } | null = null;
    const startedAt = Date.now();
    const maxTotalMs = 48000; // Safely inside Vercel 60s maxDuration
    const maxPasses = 4;

    // Race both active free-tier pools in parallel with multi-pass backoff to sail past transient 503 spikes
    for (let pass = 1; pass <= maxPasses; pass++) {
      const remainingMs = maxTotalMs - (Date.now() - startedAt);
      if (remainingMs < 7000) break;
      const perPassTimeout = Math.min(18000, remainingMs - 1000);

      try {
        winner = await Promise.any([
          callModel(ai, 'gemini-4-hydrogen', parts, perPassTimeout, ThinkingLevel.LOW, attemptLog),
          callModel(ai, 'gemini-3.1-flash-lite', parts, perPassTimeout, ThinkingLevel.MINIMAL, attemptLog),
        ]);
        if (winner && winner.text) break;
      } catch {
        // Stop retrying immediately if API key itself is invalid (401/403)
        const latestLog = attemptLog.slice(-2).join(',');
        if (latestLog.includes(':401') || latestLog.includes(':403')) {
          break;
        }
        if (pass < maxPasses) {
          const backoffMs = Math.min(3000, pass * 1100 + Math.floor(Math.random() * 400));
          if (Date.now() - startedAt + backoffMs + 7000 < maxTotalMs) {
            await new Promise((r) => setTimeout(r, backoffMs));
          } else {
            break;
          }
        }
      }
    }

    if (!winner || !winner.text) {
      const diag = attemptLog.join(', ');
      const hasAuthIssue = diag.includes(':401') || diag.includes(':403');
      const hasQuotaIssue = diag.includes(':429') && !diag.includes(':503');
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
