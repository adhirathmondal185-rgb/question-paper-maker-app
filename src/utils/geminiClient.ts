/**
 * Direct Client-Side Gemini AI Engine
 * Enables 100% full AI capabilities (Photo Scan, Step-by-Step Solutions, Tutor Chat, Quiz Generator)
 * directly on Netlify, static hosts, Vercel, and standalone PWA / APK without requiring an external backend!
 */

const DEFAULT_API_KEY = '';

const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];

function getApiKey(): string {
  if (typeof window !== 'undefined' && (window as any).__MATHMATE_GEMINI_KEY__) {
    return (window as any).__MATHMATE_GEMINI_KEY__;
  }
  // Try Vite env if configured
  try {
    const envKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
    if (envKey) return envKey;
  } catch {
    // Ignore env error
  }
  return DEFAULT_API_KEY;
}

async function callDirectGemini(contents: any[], systemInstruction?: string, isJson: boolean = false): Promise<string> {
  const apiKey = getApiKey();
  let lastError: any = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const payload: any = {
        contents,
      };

      if (isJson) {
        payload.generationConfig = {
          temperature: 0.1,
          responseMimeType: 'application/json',
        };
      } else {
        payload.generationConfig = {
          temperature: 0.3,
        };
      }

      if (systemInstruction) {
        payload.systemInstruction = {
          parts: [{ text: systemInstruction }],
        };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`[Gemini Direct] Model ${model} returned HTTP ${res.status}:`, errText.slice(0, 100));
        continue;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return text;
      }
    } catch (err: any) {
      console.warn(`[Gemini Direct] Model ${model} connection issue:`, err?.message || err);
      lastError = err;
    }
  }

  throw lastError || new Error('All AI models are currently busy. Please try again in a few moments.');
}

function extractJson(rawText: string) {
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      return JSON.parse(jsonMatch[1]);
    }
    const startIdx = rawText.indexOf('{');
    const endIdx = rawText.lastIndexOf('}');
    if (startIdx !== -1 && endIdx > startIdx) {
      return JSON.parse(rawText.substring(startIdx, endIdx + 1));
    }
    throw new Error('Failed to parse AI output as JSON');
  }
}

export async function solveMathDirect(payload: {
  problemText?: string;
  imageBase64?: string | null;
  mimeType?: string;
  mode?: string;
  language?: string;
}) {
  const { problemText, imageBase64, mimeType = 'image/jpeg', mode = 'standard', language = 'bn' } = payload;
  const parts: any[] = [];

  if (imageBase64) {
    const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inlineData: {
        mimeType,
        data: cleanData,
      },
    });
  }

  const languageInstruction = language === 'bn'
    ? 'Explain in clear, friendly Bengali (বাংলা). Always enclose all mathematical symbols, formulas, numbers with operators, and variables inside dollar signs (e.g. $x^2 + 5x + 6 = 0$, $\\frac{a}{b}$, $x = 2$, $y = 1$) so math and Bengali words are cleanly separated.'
    : 'Explain in English. Always enclose all mathematical symbols, equations, and variables inside dollar signs $...$.';

  const promptText = `
You are Mathmate, a world-class AI Mathematics Professor and interactive tutor.
Accurately transcribe, analyze, and solve the provided math problem (from text, photo scan, handwriting, or diagram).

User input: "${problemText || ''}"
${imageBase64 ? 'An image of the math problem or diagram is provided above. Carefully read handwritten or printed text, fractions, powers, geometries, and graphs.' : ''}

Mode: ${mode}
Language: ${languageInstruction}

Strictly output valid JSON matching this schema:
{
  "problemTitle": "Brief descriptive title (e.g. দ্বিঘাত সমীকরণ সমাধান / Quadratic Equation Solve)",
  "detectedProblemText": "Full extracted/transcribed problem in clean text",
  "detectedProblemLatex": "Core mathematical equation or question in LaTeX format",
  "topic": "Algebra / Geometry / Calculus / Trigonometry / Arithmetic / Statistics",
  "difficulty": "Easy / Medium / Hard",
  "finalAnswer": "Direct final answer highlighted cleanly with units if applicable",
  "steps": [
    {
      "stepNumber": 1,
      "title": "ধাপ ১: প্রদত্ত তথ্য ও সূত্র নির্বাচন",
      "latex": "সমীকরণ বা গাণিতিক ধাপ LaTeX-এ",
      "explanation": "এই ধাপে কী করা হলো এবং কেন করা হলো তার সহজ ও প্রাঞ্জল ব্যাখ্যা"
    }
  ],
  "verification": "উত্তরের সত্যতা যাচাই বা বিকল্প পরীক্ষা",
  "keyFormulas": ["প্রয়োজনীয় সূত্র (LaTeX)"],
  "graphData": {
    "canPlot": false
  },
  "shortcutMethod": "শর্টকাট কৌশল বা দ্রুত সমাধান করার উপায়",
  "commonMistakes": "পরীক্ষায় ছাত্রছাত্রীরা সাধারণত কী ভুল করে",
  "realWorldApplication": "বাস্তব জীবনে এর প্রয়োগ",
  "similarPracticeProblem": {
    "question": "অনুরূপ অনুশীলনী প্রশ্ন",
    "hint": "ইঙ্গিত",
    "options": ["ক) ...", "খ) ...", "গ) ...", "ঘ) ..."],
    "correctOptionIndex": 0,
    "explanation": "ব্যাখ্যা"
  }
}`;

  parts.push({ text: promptText });

  const raw = await callDirectGemini([{ parts }], undefined, true);
  const data = extractJson(raw);
  return { success: true, data };
}

export async function chatDirect(payload: {
  problemContext: any;
  chatHistory: any[];
  userQuestion: string;
  language?: string;
}) {
  const { problemContext, chatHistory, userQuestion, language = 'bn' } = payload;
  const systemInstruction = `
You are Mathmate AI Math Tutor. You are helping a student understand their math problem.
Current Problem Context:
${JSON.stringify(problemContext, null, 2)}

User Language: ${language === 'bn' ? 'Bengali (বাংলা)' : 'English'}
Instructions:
- Be encouraging, pedagogical, and clear.
- Break down explanations simply with LaTeX ($...$) for formulas.
`;

  const contents: any[] = [];
  if (Array.isArray(chatHistory)) {
    for (const msg of chatHistory) {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }],
      });
    }
  }

  contents.push({
    role: 'user',
    parts: [{ text: userQuestion }],
  });

  const reply = await callDirectGemini(contents, systemInstruction, false);
  return { success: true, reply };
}

export async function generateQuizDirect(payload: {
  topic?: string;
  difficulty?: string;
  count?: number;
  language?: string;
}) {
  const { topic = 'বীজগণিত (Algebra)', difficulty = 'Medium', count = 3, language = 'bn' } = payload;
  const prompt = `
Generate ${count} engaging math quiz practice questions on the topic: "${topic}", difficulty: "${difficulty}".
Language: ${language === 'bn' ? 'Bengali (বাংলা) with standard LaTeX math notation' : 'English with LaTeX'}.

Return valid JSON:
{
  "topic": "${topic}",
  "questions": [
    {
      "id": "q1",
      "question": "প্রশ্নটি (LaTeX সমীকরণ সহ)",
      "options": ["অপশন ১", "অপশন ২", "অপশন ৩", "অপশন ৪"],
      "correctIndex": 0,
      "hint": "সাহায্যকারী সূত্র বা ক্লু",
      "explanation": "ধাপে ধাপে সমাধান ও সঠিক উত্তরের ব্যাখ্যা"
    }
  ]
}
`;

  const raw = await callDirectGemini([{ parts: [{ text: prompt }] }], undefined, true);
  const quiz = extractJson(raw);
  return { success: true, quiz };
}
