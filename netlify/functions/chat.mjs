/**
 * Netlify Serverless Function: AI Tutor Chat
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
          temperature: 0.3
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
        console.warn(`[Netlify chat] Model ${model} returned ${res.status}: ${errText.slice(0, 100)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        return rawText;
      }
    } catch (err) {
      console.warn(`[Netlify chat] Model ${model} fetch failed:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error('All AI models failed to respond.');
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
    const { message, history = [], problemContext, language = 'bn' } = body;

    if (!message) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Message is required.' })
      };
    }

    const systemInstruction = `You are Mathmate, a world-class AI interactive math tutor.
Be encouraging, pedagogical, and clear.
${language === 'bn' ? 'Speak in friendly Bengali (বাংলা). Always wrap equations and numbers inside dollar signs $...$.' : 'Speak in English. Wrap math expressions in $...$.'}
${problemContext ? `Current problem context: ${JSON.stringify(problemContext)}` : ''}`;

    const contents = [];
    for (const h of history) {
      contents.push({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }]
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const reply = await callGemini(contents, systemInstruction);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    console.error('[Netlify chat error]:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to generate chat response',
        details: err?.message || String(err)
      })
    };
  }
};
