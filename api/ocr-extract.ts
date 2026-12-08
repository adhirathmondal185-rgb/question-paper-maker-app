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
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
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

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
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
You are an expert academic examiner and OCR question extractor specialized in Bengali and English exam papers.
Carefully read and decipher all text (including Bengali handwriting, English handwriting, numbers, and symbols) in order.
Extract every single question cleanly, preserving exact Bengali/English wording, math symbols, fractions, powers, options, and attempt limits.

Context:
Class level: ${classLevel}
Subject: ${subject}
${rawText ? `Input raw text:\n${rawText}` : ''}

Rules:
1. Extract header details if visible: detectedSchoolName, detectedSubHeader, detectedAddress, detectedPhone, detectedTeacherName, detectedExamName, detectedSubject, detectedClass, detectedFullMarks, detectedDuration, detectedInstructions.
2. Categorize each question "type" into ONE of: "mcq", "very_short", "short", "long", "true_false", "fill_blank".
3. Do NOT include leading question numbers (1., ১., (i), (ক)) in "text", and do NOT duplicate MCQ options inside "text".
4. NEVER expand single-word vocabulary items into full sentences; keep exact words written.
5. Preserve attempt limits like "(৫টি)" or "(যেকোনো দশটি)" in section titles.
6. Format tables as Markdown tables inside "text".

Return ONLY valid JSON:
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
    // Separate serving pools so a 503 high-demand spike on one model immediately falls back to another fast pool
    const candidateModels: Array<{ id: string; disableThinking?: boolean; timeoutMs: number }> = [
      { id: 'gemini-2.5-flash', disableThinking: true, timeoutMs: 22000 },
      { id: 'gemini-2.5-flash-lite', disableThinking: true, timeoutMs: 18000 },
      { id: 'gemini-2.0-flash', disableThinking: false, timeoutMs: 18000 },
      { id: 'gemini-flash-latest', disableThinking: true, timeoutMs: 18000 },
    ];

    let lastError: any = null;
    let outputText = '';

    for (const candidate of candidateModels) {
      try {
        const config: any = {
          responseMimeType: 'application/json',
          temperature: 0.1,
        };
        if (candidate.disableThinking) {
          config.thinkingConfig = { thinkingBudget: 0 };
        }

        const response = await withTimeout(
          ai.models.generateContent({
            model: candidate.id,
            contents: { parts },
            config,
          }),
          candidate.timeoutMs,
          candidate.id
        );

        if (response?.text) {
          outputText = response.text;
          break;
        }
      } catch (err: any) {
        console.warn(`[Vercel OCR] Model ${candidate.id} failed:`, err?.message || err);
        lastError = err;
      }
    }

    if (!outputText) {
      throw lastError || new Error('সার্ভার সাময়িকভাবে ব্যস্ত আছে। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।');
    }

    const parsed = extractJsonFromText(outputText);
    return res.status(200).json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Vercel OCR error:', error);
    const rawMsg = String(error?.message || 'Server error');
    const isBusy = rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand');
    return res.status(isBusy ? 503 : 500).json({
      error: isBusy
        ? 'AI সার্ভার এই মুহূর্তে অতিরিক্ত ব্যস্ত আছে। ৫–১০ সেকেন্ড পর আবার চেষ্টা করুন।'
        : 'Failed to extract questions via OCR.',
      details: isBusy
        ? 'AI সার্ভার এই মুহূর্তে অতিরিক্ত ব্যস্ত আছে। ৫–১০ সেকেন্ড পর আবার চেষ্টা করুন।'
        : rawMsg,
    });
  }
}
