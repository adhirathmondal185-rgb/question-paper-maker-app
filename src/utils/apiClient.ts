/**
 * Resilient Multi-Tier API Client for Mathmate
 * Automatically routes API calls:
 * 1. Checks relative local API route (/api/*)
 * 2. If running on Netlify and serverless functions exist, tries /.netlify/functions/*
 * 3. Falls back directly to Client-Side Gemini AI Engine (100% functional on Netlify, static hosts, APK)
 */

import { solveMathDirect, chatDirect, generateQuizDirect } from './geminiClient';

export async function postApi<T = any>(endpoint: string, payload: any): Promise<T> {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  // 1. Try relative endpoint first (works on fullstack server or dev)
  try {
    const res = await fetch(cleanEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      return data;
    }
  } catch (localErr) {
    // Relative failed
  }

  // 2. Try Netlify Functions direct path if on Netlify host
  if (typeof window !== 'undefined' && window.location.hostname.includes('netlify.app')) {
    const netlifyFuncPath = `/.netlify/functions/${cleanEndpoint.replace(/^\/api\//, '')}`;
    try {
      const netlifyRes = await fetch(netlifyFuncPath, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const nContentType = netlifyRes.headers.get('content-type') || '';
      if (netlifyRes.ok && nContentType.includes('application/json')) {
        const nData = await netlifyRes.json();
        return nData;
      }
    } catch (nfErr) {
      // Netlify function not available
    }
  }

  // 3. Client-Side Gemini AI Direct Engine (Works on Netlify, static hosts, APK, etc.)
  try {
    if (cleanEndpoint === '/api/solve') {
      const result = await solveMathDirect(payload);
      return result as unknown as T;
    }

    if (cleanEndpoint === '/api/chat') {
      const result = await chatDirect(payload);
      return result as unknown as T;
    }

    if (cleanEndpoint === '/api/generate-quiz') {
      const result = await generateQuizDirect(payload);
      return result as unknown as T;
    }
  } catch (directAiErr: any) {
    console.warn('[Mathmate] Direct client AI encountered issue:', directAiErr?.message || directAiErr);
    throw directAiErr;
  }

  throw new Error(`Endpoint ${cleanEndpoint} could not be resolved.`);
}

