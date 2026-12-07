/**
 * Netlify Serverless Function: Math Solver
 * Provides Gemini AI Vision & Text Math Solving directly on Netlify!
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash'
];

async function callGemini(contents, systemInstruction) {
  let lastError = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const payload = {
        contents,
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      };

      if (systemInstruction) {
        payload.systemInstruction = {
          parts: [{ text: systemInstruction }]
        };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`[Netlify solve] Model ${model} returned ${res.status}: ${errText.slice(0, 100)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        return rawText;
      }
    } catch (err) {
      console.warn(`[Netlify solve] Model ${model} fetch failed:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error('All AI models failed to generate response.');
}

function extractJson(rawText) {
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
    throw new Error('Failed to parse JSON from AI response');
  }
}

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const { problemText, imageBase64, mimeType, mode = 'standard', language = 'bn' } = body;

    if (!problemText && !imageBase64) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Please provide either math problem text or photo image.' })
      };
    }

    const parts = [];

    if (imageBase64) {
      const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: cleanData
        }
      });
    }

    const languageInstruction = language === 'bn'
      ? 'Explain in clear, friendly Bengali (বাংলা). Always enclose all mathematical symbols, formulas, numbers with operators, and variables inside dollar signs (e.g. $x^2 + 5x + 6 = 0$, $\\frac{a}{b}$, $x = 2$, $y = 1$) so math and Bengali words are cleanly separated.'
      : 'Explain in English. Always enclose all mathematical symbols, equations, and variables inside dollar signs $...$.';

    const promptText = `
You are Mathmate, a world-class AI Mathematics Professor and interactive tutor.
Accurately transcribe, analyze, and solve the provided math problem (from text, photo scan, handwriting, or diagram).

Input text: "${problemText || ''}"
${imageBase64 ? 'An image of the math problem or handwritten diagram is provided above. Carefully read handwritten or printed text, fractions, powers, geometries, and graphs.' : ''}

Mode: ${mode}
Language: ${languageInstruction}

Strictly output valid JSON matching this schema:
{
  "problemTitle": "Brief title",
  "detectedProblemText": "Full extracted problem in clean text",
  "detectedProblemLatex": "Core mathematical equation in LaTeX",
  "topic": "Algebra / Geometry / Calculus / Trigonometry / Arithmetic / etc.",
  "difficulty": "Easy / Medium / Hard",
  "finalAnswer": "Direct final answer highlighted cleanly with units if applicable",
  "steps": [
    {
      "stepNumber": 1,
      "title": "ধাপ ১: প্রদত্ত তথ্য ও সূত্র নির্বাচন",
      "latex": "LaTeX step",
      "explanation": "ধাপে কী করা হলো এবং কেন করা হলো তার সহজ ও প্রাঞ্জল ব্যাখ্যা"
    }
  ],
  "verification": "উত্তরের সত্যতা যাচাই",
  "keyFormulas": ["LaTeX formula"],
  "graphData": {
    "canPlot": false
  },
  "shortcutMethod": "শর্টকাট কৌশল বা দ্রুত সমাধান করার উপায়",
  "commonMistakes": "পরীক্ষায় ছাত্রছাত্রীরা সাধারণত কী ভুল করে",
  "realWorldApplication": "বাস্তব জীবনে এর প্রয়োগ",
  "similarPracticeProblem": {
    "question": "অনুরূপ অনুশীলনী প্রশ্ন",
    "hint": "ইঙ্গিত",
    "options": ["A", "B", "C", "D"],
    "correctOptionIndex": 0,
    "explanation": "ব্যাখ্যা"
  }
}`;

    parts.push({ text: promptText });

    const rawJson = await callGemini([{ parts }]);
    const parsedData = extractJson(rawJson);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, data: parsedData })
    };
  } catch (err) {
    console.error('[Netlify solve error]:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to solve math problem with AI.',
        details: err?.message || String(err)
      })
    };
  }
};
