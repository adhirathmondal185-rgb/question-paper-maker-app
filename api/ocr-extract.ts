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
Carefully read and decipher all text (including Bengali handwriting, English handwriting, numbers, and symbols) across all uploaded pages in order.
Extract every single question and arrange them into a complete, clean, professional exam paper.
Preserve exact wording, Bengali/English characters, mathematical symbols, equations, options, and numbering.

Context:
Class level: ${classLevel}
Subject: ${subject}
${rawText ? `Input raw text:\n${rawText}` : ''}

Instructions:
1. Extract institutional details if visible: detectedSchoolName, detectedSubHeader, detectedAddress, detectedPhone, detectedTeacherName, detectedExamName, detectedSubject, detectedClass, detectedFullMarks, detectedDuration, detectedInstructions.
2. Categorize each question type into ONE of: "mcq", "very_short", "short", "long", "true_false", "fill_blank".
3. Do NOT include leading question numbers (1., ১., (i)) in "text", and do NOT duplicate MCQ options inside "text".
4. Never expand single-word vocabulary questions into full sentences; keep exact words written.
5. Preserve attempt limits like "(৫টি)" or "(যেকোনো দশটি)" in section titles.
6. Format tables as Markdown tables and preserve math fractions/powers/square roots cleanly.

Strictly return valid JSON matching:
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
    const candidateModels = ['gemini-2.5-flash', 'gemini-flash-latest'];
    let lastError: any = null;
    let outputText = '';

    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: { parts },
          config: { responseMimeType: 'application/json' },
        });
        if (response?.text) {
          outputText = response.text;
          break;
        }
      } catch (err: any) {
        lastError = err;
      }
    }

    if (!outputText) {
      throw lastError || new Error('OCR service temporarily busy. Please try again.');
    }

    const parsed = extractJsonFromText(outputText);
    return res.status(200).json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Vercel OCR error:', error);
    return res.status(500).json({
      error: 'Failed to extract questions via OCR.',
      details: error?.message || 'Server error',
    });
  }
}
