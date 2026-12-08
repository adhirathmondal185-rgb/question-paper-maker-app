import { GoogleGenAI } from '@google/genai';

function extractJsonFromText(rawText: string) {
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) return JSON.parse(jsonMatch[1]);
    const startIdx = rawText.indexOf('{');
    const endIdx = rawText.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return JSON.parse(rawText.substring(startIdx, endIdx + 1));
    }
    throw new Error('Failed to parse JSON response');
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      classLevel = 'Class 10',
      subject = 'Mathematics',
      chapter = 'General',
      count = 5,
      questionType = 'all',
      language = 'bn',
    } = body;

    const langDirective =
      language === 'bn'
        ? 'Generate questions in Bengali (বাংলা).'
        : 'Generate questions in English.';

    const promptText = `
You are a senior school teacher creating exam-standard questions for Question Paper Maker.
Target: ${classLevel}, Subject: ${subject}, Chapter: ${chapter}.
Generate ${count} high-quality questions. Question type preference: ${questionType}.
Language: ${langDirective}

Return valid JSON:
{
  "questions": [
    {
      "text": "Question statement",
      "type": "mcq" | "very_short" | "short" | "long" | "true_false" | "fill_blank",
      "marks": 1,
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "",
      "chapter": "${chapter}",
      "subject": "${subject}",
      "classLevel": "${classLevel}",
      "difficulty": "Easy" | "Medium" | "Hard"
    }
  ]
}
`;

    const ai = new GoogleGenAI({ apiKey });
    const models = [
      'gemini-2.5-flash-lite',
      'gemini-3.1-flash-lite-preview',
      'gemini-3-flash-preview',
      'gemini-2.5-flash',
      'gemini-flash-lite-latest',
      'gemini-flash-latest',
    ];
    let outputText = '';
    let lastError: any = null;

    for (const model of models) {
      try {
        const config: any = { responseMimeType: 'application/json' };
        if (model === 'gemini-2.5-flash') {
          config.thinkingConfig = { thinkingBudget: 0 };
        }
        const response = await ai.models.generateContent({
          model,
          contents: promptText,
          config,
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
      throw lastError || new Error('AI service busy. Please retry.');
    }

    const parsed = extractJsonFromText(outputText);
    return res.status(200).json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Vercel AI question generation error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to generate questions' });
  }
}
