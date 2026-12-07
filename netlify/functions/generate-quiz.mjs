/**
 * Netlify Serverless Function: Quiz Generator
 */

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash'
];

async function callGemini(contents) {
  let lastError = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const payload = {
        contents,
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json'
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) return rawText;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Quiz generation failed');
}

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const { topic = 'Algebra', count = 5, difficulty = 'Medium', language = 'bn' } = body;

    const promptText = `Generate ${count} multiple choice math quiz questions for topic: "${topic}", difficulty: "${difficulty}".
Language: ${language === 'bn' ? 'Bengali (বাংলা)' : 'English'}.
Wrap all math in $...$.
Output JSON array:
[
  {
    "id": "1",
    "question": "Question text",
    "options": ["A", "B", "C", "D"],
    "correctOptionIndex": 0,
    "explanation": "Step by step explanation"
  }
]`;

    const rawJson = await callGemini([{ parts: [{ text: promptText }] }]);
    const questions = JSON.parse(rawJson);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, questions })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Quiz generation error', details: err?.message })
    };
  }
};
