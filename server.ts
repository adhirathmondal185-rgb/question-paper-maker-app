import express from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import JSZip from 'jszip';
import { solveMathWithEngine } from './src/utils/mathSolverEngine.ts';

dotenv.config();

const app = express();
// Ensure server always binds to port 3000 (8080 is reserved for nginx reverse proxy)
const port = process.env.PORT && process.env.PORT !== '8080' ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CORS middleware allowing cross-origin requests from Netlify and standalone APKs
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept, X-Requested-With');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Explicit PWA and Manifest endpoints with no-cache so phone gets new icons immediately
app.get('/manifest.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/manifest.json'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/manifest.json'));
});

app.get('/favicon.ico', (_req, res) => {
  res.setHeader('Content-Type', 'image/x-icon');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/favicon.ico'));
});

app.get('/apple-touch-icon.png', (_req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/apple-touch-icon.png'));
});

app.get('/pwa-192x192.png', (_req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/pwa-192x192.png'));
});

app.get('/pwa-512x512.png', (_req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/pwa-512x512.png'));
});

app.get('/pwa-maskable-192x192.png', (_req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/pwa-maskable-192x192.png'));
});

app.get('/pwa-maskable-512x512.png', (_req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/pwa-maskable-512x512.png'));
});

app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/sw.js'));
});

app.get('/icon.svg', (_req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/icon.svg'));
});

app.get('/icon-maskable.svg', (_req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.resolve('public/icon-maskable.svg'));
});

app.get('/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.resolve('public/robots.txt'));
});

app.get('/api/version', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    version: 'v10_academic_studio_20261121',
    timestamp: Date.now(),
    features: ['academic_studio_redesign', 'no_ai_branding', 'cache_busted_v10']
  });
});

app.get('/sitemap.xml', (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.resolve('public/sitemap.xml'));
});

app.get(['/download/Mathmate.apk', '/Mathmate.apk'], (_req, res) => {
  const apkPath = path.resolve('public/Mathmate.apk');
  if (fs.existsSync(apkPath)) {
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="Mathmate.apk"');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(apkPath);
  } else {
    res.redirect('/?install=1');
  }
});

app.get('/logo.png', (_req, res) => {
  const logoPath = path.resolve('public/logo.png');
  if (fs.existsSync(logoPath)) {
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(logoPath);
  } else {
    res.status(404).send('Logo not found');
  }
});

app.get('/download/logo.png', (_req, res) => {
  const logoPath = path.resolve('public/logo.png');
  if (fs.existsSync(logoPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.download(logoPath, 'mathmate-logo.png', (err) => {
      if (err && !res.headersSent) console.error('Logo download error:', err);
    });
  } else {
    res.status(404).send('Logo not found');
  }
});

// Dynamically generate Netlify/Redirect ZIP on-demand without bloating public/ or dist/
async function buildDistZipBuffer(): Promise<Buffer> {
  const zip = new JSZip();
  const sourceDir = fs.existsSync(path.resolve('dist')) ? path.resolve('dist') : path.resolve('public');

  function addDir(currentDir: string, currentZip: JSZip) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.endsWith('.zip') || entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'aistudio') {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        const sub = currentZip.folder(entry.name);
        if (sub) addDir(fullPath, sub);
      } else if (entry.isFile()) {
        currentZip.file(entry.name, fs.readFileSync(fullPath));
      }
    }
  }

  addDir(sourceDir, zip);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

app.get(['/mathmate-redirect.zip', '/download/mathmate-redirect.zip'], async (_req, res) => {
  try {
    const zipBuffer = await buildDistZipBuffer();
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="mathmate-redirect.zip"');
    res.setHeader('Content-Length', zipBuffer.length.toString());
    res.send(zipBuffer);
  } catch (err) {
    console.error('Redirect zip serve error:', err);
    if (!res.headersSent) res.status(500).send('Error serving redirect zip');
  }
});

app.get(['/mathmate-netlify-ready.zip', '/download/mathmate-netlify-ready.zip', '/api/download-netlify-zip'], async (_req, res) => {
  try {
    const zipBuffer = await buildDistZipBuffer();
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', zipBuffer.length.toString());
    res.setHeader('Content-Disposition', 'attachment; filename="mathmate-netlify-ready.zip"');
    res.send(zipBuffer);
  } catch (err) {
    console.error('Netlify zip error:', err);
    if (!res.headersSent) res.status(500).send('Error generating zip package');
  }
});

// High-speed temporary store for generated PDFs (accessible directly by Android WebViews)
const pdfDownloadStore = new Map<string, { buffer: Buffer; filename: string; expires: number }>();

setInterval(() => {
  const now = Date.now();
  for (const [id, item] of pdfDownloadStore.entries()) {
    if (item.expires < now) pdfDownloadStore.delete(id);
  }
}, 5 * 60 * 1000);

app.post('/api/prepare-pdf-download', (req, res) => {
  try {
    const { pdfBase64, filename = 'Question_Paper.pdf' } = req.body;
    if (!pdfBase64) return res.status(400).json({ error: 'No PDF data provided' });

    const cleanBase64 = pdfBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    const id = `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const safeName = (filename.endsWith('.pdf') ? filename : `${filename}.pdf`).replace(/[/\\?%*:|"<>]/g, '_');

    pdfDownloadStore.set(id, {
      buffer,
      filename: safeName,
      expires: Date.now() + 15 * 60 * 1000, // 15 mins
    });

    const downloadUrl = `/api/download-file/${id}/${encodeURIComponent(safeName)}`;
    return res.json({ success: true, id, downloadUrl });
  } catch (err: any) {
    console.error('Prepare PDF error:', err);
    return res.status(500).json({ error: 'Failed to prepare PDF download' });
  }
});

app.get(['/api/download-file/:id/:filename', '/api/download-file/:id'], (req, res) => {
  try {
    const { id } = req.params;
    const item = pdfDownloadStore.get(id);
    if (!item) {
      return res.status(404).send('PDF download link expired or not found. Please click Generate PDF again.');
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${item.filename}"`);
    res.setHeader('Content-Length', item.buffer.length.toString());
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.send(item.buffer);
  } catch (err: any) {
    console.error('Serve PDF error:', err);
    return res.status(500).send('Error serving PDF');
  }
});

app.post('/api/upload-logo', (_req, res) => {
  // Permanently locked - only administrators can modify the logo through source code
  return res.status(403).json({ error: 'Logo is permanently locked and protected against modifications.' });
});

// High-speed in-memory cache for base64 font definitions
const FONT_FILE_MAP: Record<string, { family: string; regular: string; bold?: string }> = {
  hind: { family: 'Hind Siliguri', regular: 'HindSiliguri-Regular.ttf', bold: 'HindSiliguri-Bold.ttf' },
  serif: { family: 'Noto Serif Bengali', regular: 'NotoSerifBengali-Regular.ttf', bold: 'NotoSerifBengali-Bold.ttf' },
  notoserif: { family: 'Noto Serif Bengali', regular: 'NotoSerifBengali-Regular.ttf', bold: 'NotoSerifBengali-Bold.ttf' },
  noto_serif: { family: 'Noto Serif Bengali', regular: 'NotoSerifBengali-Regular.ttf', bold: 'NotoSerifBengali-Bold.ttf' },
  notosans: { family: 'Noto Sans Bengali', regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
  noto_sans: { family: 'Noto Sans Bengali', regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
  baloo: { family: 'Baloo Da 2', regular: 'BalooDa2-Regular.ttf', bold: 'BalooDa2-Bold.ttf' },
  anek: { family: 'Anek Bangla', regular: 'AnekBangla-Regular.ttf', bold: 'AnekBangla-Bold.ttf' },
  tiro: { family: 'Tiro Bangla', regular: 'TiroBangla-Regular.ttf', bold: 'TiroBangla-Regular.ttf' },
  inter: { family: 'Inter', regular: 'Inter-Regular.ttf', bold: 'Inter-Bold.ttf' },
  sans: { family: 'Plus Jakarta Sans', regular: 'PlusJakartaSans-Regular.ttf', bold: 'PlusJakartaSans-Bold.ttf' },
};

const fontBase64Cache = new Map<string, { family: string; css: string }>();

app.get('/api/font-base64', (req, res) => {
  const rawKey = String(req.query.font || 'hind').toLowerCase().replace(/[-_ ]/g, '');
  let resolvedKey = 'hind';
  if (rawKey.includes('hind')) resolvedKey = 'hind';
  else if (rawKey.includes('serif') || rawKey.includes('notoserif')) resolvedKey = 'serif';
  else if (rawKey.includes('notosans')) resolvedKey = 'noto_sans';
  else if (rawKey.includes('baloo')) resolvedKey = 'baloo';
  else if (rawKey.includes('anek')) resolvedKey = 'anek';
  else if (rawKey.includes('tiro')) resolvedKey = 'tiro';
  else if (rawKey.includes('inter')) resolvedKey = 'inter';
  else if (rawKey.includes('sans')) resolvedKey = 'sans';

  if (fontBase64Cache.has(resolvedKey)) {
    const cached = fontBase64Cache.get(resolvedKey)!;
    return res.json({ success: true, fontKey: resolvedKey, family: cached.family, css: cached.css });
  }

  const conf = FONT_FILE_MAP[resolvedKey] || FONT_FILE_MAP.hind;
  try {
    const regPath = path.resolve('public/fonts', conf.regular);
    if (!fs.existsSync(regPath)) {
      return res.status(404).json({ success: false, error: `Font file ${conf.regular} not found` });
    }
    const regB64 = fs.readFileSync(regPath).toString('base64');
    let css = [400, 500, 600]
      .map(
        (w) =>
          `@font-face { font-family: '${conf.family}'; font-style: normal; font-weight: ${w}; src: url("data:font/truetype;base64,${regB64}") format("truetype"); font-display: swap; }`
      )
      .join('\n') + '\n';
    if (conf.bold) {
      const boldPath = path.resolve('public/fonts', conf.bold);
      if (fs.existsSync(boldPath)) {
        const boldB64 = fs.readFileSync(boldPath).toString('base64');
        css += [700, 800, 900]
          .map(
            (w) =>
              `@font-face { font-family: '${conf.family}'; font-style: normal; font-weight: ${w}; src: url("data:font/truetype;base64,${boldB64}") format("truetype"); font-display: swap; }`
          )
          .join('\n') + '\n';
      }
    }
    fontBase64Cache.set(resolvedKey, { family: conf.family, css });
    return res.json({ success: true, fontKey: resolvedKey, family: conf.family, css });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.use(express.static(path.resolve('public')));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Robust multi-model generator with fallback, exponential backoff, and multi-pass retry
async function generateWithFallback(
  contents: any,
  config?: any
): Promise<string> {
  // Use high-availability models with priority on fast, stable ones
  const candidateModels = [
    'gemini-4-hydrogen',
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite',
    'gemini-flash-latest',
  ];

  let lastError: any = null;
  const maxPasses = 3;

  for (let pass = 1; pass <= maxPasses; pass++) {
    for (const model of candidateModels) {
      try {
        let modelConfig = config ? { ...config } : undefined;
        if (modelConfig && model.startsWith('gemini-4-')) {
          delete modelConfig.temperature;
          delete modelConfig.topP;
          delete modelConfig.topK;
          delete modelConfig.candidateCount;
        }
        const response = await ai.models.generateContent({
          model,
          contents,
          ...(modelConfig ? { config: modelConfig } : {}),
        });

        if (response && response.text) {
          return response.text;
        }
      } catch (err: any) {
        const status = err?.status || err?.code || '';
        const msg = err?.message || String(err);
        console.warn(`[Mathmate AI] Pass ${pass} Model ${model} encountered issue (${status}):`, msg.slice(0, 120));
        lastError = err;
        // If 503 (high demand) or 429 (rate limit), give a small breathing pause before trying next model
        if (msg.includes('503') || msg.includes('high demand') || msg.includes('429') || status === 503 || status === 429) {
          await new Promise(r => setTimeout(r, 600));
        }
      }
    }

    // If all models had a temporary spike in this pass, wait with backoff before the next pass
    if (pass < maxPasses) {
      const waitTime = pass * 1200 + Math.random() * 400;
      console.log(`[Mathmate AI] Server busy across all models. Retrying pass ${pass + 1} after ${Math.round(waitTime)}ms...`);
      await new Promise(r => setTimeout(r, waitTime));
    }
  }

  throw lastError || new Error('Google AI servers are momentarily busy. Please retry in a few seconds.');
}

// Helper to extract JSON from model output safely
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
    throw new Error('Failed to parse response as JSON');
  }
}

// OCR and Question Extraction from Image / PDF / Text (supports single or multiple images/pages)
app.post('/api/ocr-extract', async (req, res) => {
  try {
    const {
      images,
      imageBase64,
      mimeType = 'image/jpeg',
      rawText,
      classLevel = 'Class 10',
      subject = 'General',
    } = req.body;

    const hasImages = (Array.isArray(images) && images.length > 0) || Boolean(imageBase64);
    if (!hasImages && !rawText) {
      return res.status(400).json({ error: 'Please provide either an image/document or text to extract questions from.' });
    }

    const parts: any[] = [];

    // Add all uploaded images in order (e.g. Page 1, Page 2, Page 3...)
    if (Array.isArray(images) && images.length > 0) {
      for (const item of images) {
        const raw = typeof item === 'string' ? item : item.data || item.imageBase64;
        const type = typeof item === 'object' && item.mimeType ? item.mimeType : mimeType;
        if (raw) {
          const cleanData = raw.replace(/^data:[^;]+;base64,/, '');
          parts.push({
            inlineData: {
              mimeType: type || 'image/jpeg',
              data: cleanData,
            },
          });
        }
      }
    } else if (imageBase64) {
      const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: cleanData,
        },
      });
    }

    const promptText = `
You are an expert academic examiner and OCR question extractor specialized in Bengali and English exam papers.
The provided image(s) may contain:
- HANDWRITTEN notes, notebook pages, teacher's handwritten question papers, exercise book pages.
- Printed question papers, photocopies, or book pages.
- Mathematical equations, symbols, fractions, powers, and geometric references.

Your Task:
Carefully read and decipher all text (including Bengali handwriting, English handwriting, numbers, and symbols) across all uploaded pages in order.
Extract every single question and arrange them into a complete, clean, professional exam paper.
Preserve exact wording, Bengali/English characters, mathematical symbols, equations, options, and numbering.
If multiple pages are provided, combine all questions continuously without skipping or duplicating.

Context:
Class level (if known): ${classLevel}
Subject (if known): ${subject}
${rawText ? `Input raw text:\n${rawText}` : ''}

Instructions:
1. Detect each individual question.
2. If the image contains a question paper header, extract ALL institutional details:
   - "detectedSchoolName": (Exact name of the school, madrasa, college, institute or academy printed or handwritten at the top, e.g. "Model Academy", "সেন্ট যোসেফ উচ্চ বিদ্যালয়", etc. Return empty string "" if not present in the document)
   - "detectedSubHeader": (Any established year, branch, code, or registration printed beneath school name, or empty string "")
   - "detectedAddress": (Location, street, city or address printed in the header, or empty string "")
   - "detectedPhone": (Mobile or telephone number if visible in the document header, or empty string "")
   - "detectedTeacherName": (Teacher, question setter or examiner name if visible, or empty string "")
   - "detectedExamName": (e.g. "Annual Examination 2026" / "বার্ষিক পরীক্ষা ২০২৬" / "১ম সাময়িক পরীক্ষা")
   - "detectedSubject": (e.g. "Mathematics" / "গণিত")
   - "detectedClass": (e.g. "Class 10" / "দশম শ্রেণি")
   - "detectedFullMarks": (number if visible, e.g. 50 or 100)
   - "detectedDuration": (e.g. "2 Hours 30 Mins" / "২ ঘণ্টা ৩০ মিনিট")
   - "detectedInstructions": array of instructions found at top of paper
3. For each question, categorize its type into ONE of:
   - "mcq" (Multiple Choice Question)
   - "very_short" (Very Short Answer, usually 1 mark)
   - "short" (Short Answer, 2-3 marks)
   - "long" (Long/Descriptive/Broad Answer, 4+ marks)
   - "true_false" (True or False statement)
   - "fill_blank" (Fill in the blanks)
4. For "mcq", extract all choices/options into an array. If a correct answer is marked or evident, extract it; otherwise leave empty string.
5. Extract or suggest the marks for each question (default: 1 for MCQ/VSA, 2 or 3 for Short, 5 for Long).
6. Group the questions into logical sections (e.g., "ক-বিভাগ: বহুনির্বাচনি প্রশ্ন", "খ-বিভাগ: সংক্ষিপ্ত প্রশ্ন", "গ-বিভাগ: রচনামূলক প্রশ্ন").
7. Extract the full raw detected text so the teacher can compare.
8. Provide an overall confidence rating ("high", "medium", or "low") and a brief review advisory for the teacher.
9. TABLES & COLUMNS (ছক, সারণী ও স্তম্ভ মেলানো):
   If any question contains a data table, frequency distribution, scientific chart, or matching columns (e.g. 'বাম স্তম্ভের সাথে ডান স্তম্ভ মেলাও' or 'Match Column A with Column B'):
   Format it cleanly as a standard Markdown table directly inside the question's 'text' field:
   | ক-স্তম্ভ | খ-স্তম্ভ |
   |---|---|
   | (i) বিষয় A | (a) তথ্য ১ |
   | (ii) বিষয় B | (b) তথ্য ২ |
10. DIAGRAMS & FIGURES (চিত্র ও জ্যামিতি):
   If a question includes or references a diagram, geometric figure, or illustration, preserve all details, angles, labels, and measurements in the text so students have all required data to solve it.
11. CLEANING & SUB-QUESTIONS RULES:
   - In question "text", DO NOT include redundant question numbers (e.g. do NOT include "1.", "1. (i)", "(i)", "১."). Only include the actual question content.
   - For MCQs, DO NOT include the options (a), (b), (c), (d) inside the "text" field; put them ONLY in the "options" array.
   - For multi-part questions (e.g. উৎপাদকে বিশ্লেষণ করো, সরল করো), put each sub-problem like (i), (ii), (iii) on its own separate line using \n so they don't get squashed together!
   - Detect the paper's original sections and question groupings so the paper's original marks structure (e.g. 1×6=6, 2×7=14, 5×2=10) is preserved.
   - CRITICAL - NEVER EXPAND SHORT WORDS: If the teacher writes single words or vocabulary terms under an instruction (e.g. '২। পদ পরিবর্তন করো :- ক) গাছ  খ) বন  গ) সুখ' or '৩। বাক্য রচনা করো :- ক) পতাকা  খ) ব্যায়াম  গ) দেশ'), extract ONLY the exact words written ('গাছ', 'বন', 'সুখ' and 'পতাকা', 'ব্যায়াম', 'দেশ')! NEVER fabricate or append sentences like 'গাছ এর পদ পরিবর্তন করো' or 'পতাকা দিয়ে বাক্য রচনা করো'!
   - CRITICAL - PRESERVE ATTEMPT LIMITS IN SECTION TITLES: If the handwritten paper has '(৫টি)', '(২টি)', '(যেকোনো ৩টি)', or similar attempt counts in the section heading (e.g. '১। নীচের প্রশ্নগুলির একটি বাক্যে উত্তর দাও :- (৫টি)'), ALWAYS keep '(৫টি)' exactly in the section title! Never omit or remove it!
12. MATHEMATICAL POWERS, FRACTIONS & SQUARE ROOTS:
   - Carefully transcribe all powers and algebraic terms (e.g., a^2, b^2, 4m^2, (x^2y)^2, 4(ad - bc)^2). Never miss carets or parentheses.
   - FRACTIONS (ভগ্নাংশ): Whenever a fraction appears (e.g. a over b), always write compound numerators or denominators inside parentheses around '/', such as (3x + 1)/16, 1/(4x^2), 1/(m - 2)^2, (2^3 × 3^9)/(3^6 × 6^3), or \frac{numerator}{denominator}.
   - SQUARE ROOTS (বর্গমূল / রুট √): Always wrap the entire expression under the radical bar inside parentheses after √, e.g. √(32.49), √(x^2 + y^2), √(169), so all digits and terms under the root bar stay inside the root.
13. SECTION TITLES, CONTINUATIONS & STRICT SEPARATION:
   - Main numbered headings like "১. নীচের প্রশ্নগুলির উত্তর দাও (যেকোনো পাঁচটি) ১×৫=৫", "৪. ...", "৫. নীচের প্রশ্নগুলির গণিতের ভাষায় সমাধান করো (আটটি) ৪×৮=৩২", "৬. ..." MUST ALWAYS start a NEW entry in "sections[]", NEVER be placed inside "questions[]"!
   - If the top of a page starts directly with sub-questions like (খ), (গ), (ঘ), (ঝ) without a main numbered section heading above them, group them into a section with "isContinuation": true, "sectionNumber": null, "title": "", "marksFormula": "" — NEVER invent a generic title like "গণিত" or "Math".
   - Do NOT repeat the marks formula (like "১×৫=৫") at the end of "title"; put it in "marksFormula", set "marksPerQuestion" to per-question marks (e.g. 4 for ৪×৮=৩২, NOT 32), and set each question's "marks" to per-question marks.
   - Save each question's written sub-label (e.g. "ক", "খ", "গ", "ঝ", "a", "i") in "originalLabel", and keep "text" clean without leading labels.
   - If the section title already contains choice count like '(যেকোনো পাঁচটি)' or '(৫টি)', leave 'instructions' as "".

Strictly return valid JSON matching this schema:
{
  "detectedSchoolName": "School / Institute name if visible in the document, else empty string \"\"",
  "detectedSubHeader": "Subheader / Estd / Code if visible, else empty string \"\"",
  "detectedAddress": "Address if visible, else empty string \"\"",
  "detectedPhone": "Phone or mobile number if visible, else empty string \"\"",
  "detectedTeacherName": "Teacher name if visible, else empty string \"\"",
  "detectedExamName": "Exam title if visible or empty string",
  "detectedSubject": "Subject if visible or empty string",
  "detectedClass": "Clean class level e.g. IV or VIII or 10 without dashes, else empty string",
  "detectedFullMarks": 0,
  "detectedDuration": "Duration if visible or empty string",
  "detectedInstructions": ["Instruction 1", "Instruction 2"],
  "rawExtractedText": "",
  "confidence": "high" | "medium" | "low",
  "confidenceNote": "Teacher guidance note",
  "sections": [
    {
      "title": "Clean section title WITH section number & attempt count, WITHOUT trailing marks formula",
      "sectionNumber": 1,
      "isContinuation": false,
      "instructions": "Instructions for this section or empty string",
      "marksFormula": "Formula as printed (e.g. ১ × ৫ = ৫ or ৪ × ৮ = ৩২)",
      "attemptCount": 5,
      "marksPerQuestion": 1,
      "questionIndices": [0, 1, 2]
    }
  ],
  "questions": [
    {
      "originalLabel": "ক",
      "text": "Clean question text without redundant leading (ক) / 1. or trailing options",
      "type": "mcq" | "very_short" | "short" | "long" | "true_false" | "fill_blank",
      "marks": 1,
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Optional correct answer if visible",
      "chapter": "Suggested chapter/topic",
      "subject": "${subject}",
      "classLevel": "${classLevel}"
    }
  ]
}
`;

    parts.push({ text: promptText });

    const output = await generateWithFallback(
      { parts },
      { responseMimeType: 'application/json' }
    );

    const parsed = extractJsonFromText(output);
    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('OCR Extraction error:', error);
    return res.status(500).json({
      error: 'Failed to extract questions via OCR.',
      details: error?.message || 'Server error',
    });
  }
});

// AI Assisted Question Generator for Question Bank
app.post('/api/ai-generate-questions', async (req, res) => {
  try {
    const { classLevel = 'Class 10', subject = 'Mathematics', chapter = 'Algebra', count = 5, questionType = 'all', language = 'bn' } = req.body;

    const langDirective = language === 'bn'
      ? 'Generate questions in Bengali (বাংলা). Enclose math symbols in dollar signs if applicable.'
      : 'Generate questions in English. Enclose math formulas in dollar signs if applicable.';

    const promptText = `
You are a senior school teacher and curriculum board examiner creating questions for the Question Bank in "Question Paper Maker".
Target Audience: ${classLevel}, Subject: ${subject}, Topic/Chapter: ${chapter}.
Generate ${count} high-quality, exam-standard questions.
Question type preference: ${questionType} (if 'all', include a balanced mix of MCQ, Short, and Long questions).
Language: ${langDirective}

Return valid JSON with format:
{
  "questions": [
    {
      "text": "Question statement",
      "type": "mcq" | "very_short" | "short" | "long" | "true_false" | "fill_blank",
      "marks": 1,
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "Correct answer or explanation",
      "chapter": "${chapter}",
      "subject": "${subject}",
      "classLevel": "${classLevel}",
      "difficulty": "Easy" | "Medium" | "Hard"
    }
  ]
}
`;

    const output = await generateWithFallback(promptText, {
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonFromText(output);
    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Question generation error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to generate questions.' });
  }
});

// 1. Math Solver Endpoint (Text, Photo, Drawing Canvas)
app.post('/api/solve', async (req, res) => {
  try {
    const { problemText, imageBase64, mimeType, mode = 'standard', language = 'bn' } = req.body;

    if (!problemText && !imageBase64) {
      return res.status(400).json({ error: 'Please provide either a math problem text or an image/photo.' });
    }

    const parts: any[] = [];

    if (imageBase64) {
      const cleanData = imageBase64.replace(/^data:[^;]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: cleanData,
        },
      });
    }

    const languageInstruction = language === 'bn'
      ? 'Explain in clear, friendly Bengali (বাংলা). Always enclose all mathematical symbols, formulas, numbers with operators, and variables inside dollar signs (e.g. $x^2 + 5x + 6 = 0$, $\\frac{a}{b}$, $x = 2$, $y = 1$) so math and Bengali words are cleanly separated. Translate terminology naturally (e.g., সমাধান, ক্ষেত্রফল, সমীকরণ, বীজগণিত, জ্যামিতি).'
      : 'Explain in English. Always enclose all mathematical symbols, equations, and variables inside dollar signs $...$ (e.g. $x = 2$, $\\frac{a}{b}$).';

    const modePrompt = {
      standard: 'Provide a complete, rigorous, step-by-step textbook solution.',
      shortcut: 'Focus heavily on mental math tricks, quick shortcuts, Vedic math tips, and exam timing hacks.',
      explain_simple: 'Explain as if teaching a beginner or high school student, with intuitive visual analogies and zero jargon.',
      exam_prep: 'Format like a high-scoring board exam answer with given conditions, formulas, steps, units, and final answer note.',
    }[mode as 'standard' | 'shortcut' | 'explain_simple' | 'exam_prep'] || 'Provide a complete step-by-step solution.';

    const promptText = `
You are Mathmate, a world-class AI Mathematics Professor and interactive tutor.
Your mission is to accurately transcribe, analyze, and solve the provided math problem (from text, photo scan, handwriting, or diagram).

User's input text (if any): "${problemText || ''}"
${imageBase64 ? 'An image of the math problem or diagram is provided above. Carefully read handwritten or printed text, symbols, fractions, powers, geometries, and graphs.' : ''}

Mode: ${modePrompt}
Language: ${languageInstruction}

Strictly output your response as valid JSON matching this schema:
{
  "problemTitle": "Brief descriptive title (e.g. দ্বিঘাত সমীকরণ সমাধান / Quadratic Equation Solve)",
  "detectedProblemText": "Full extracted/transcribed problem in clean text",
  "detectedProblemLatex": "Core mathematical equation or question in LaTeX format",
  "topic": "Algebra / Geometry / Calculus / Trigonometry / Arithmetic / Statistics / Linear Algebra / etc.",
  "difficulty": "Easy / Medium / Hard",
  "finalAnswer": "Direct final answer highlighted cleanly with units if applicable (e.g. x = 2 অথবা x = -3)",
  "steps": [
    {
      "stepNumber": 1,
      "title": "ধাপ ১: প্রদত্ত তথ্য ও সূত্র নির্বাচন",
      "latex": "সমীকরণ বা গাণিতিক ধাপ LaTeX-এ",
      "explanation": "এই ধাপে কী করা হলো এবং কেন করা হলো তার সহজ ও প্রাঞ্জল ব্যাখ্যা"
    }
  ],
  "verification": "উত্তরের সত্যতা যাচাই বা বিকল্প পরীক্ষা (Verification / Check)",
  "keyFormulas": [
    "প্রয়োজনীয় সূত্র বা উপপাদ্য (LaTeX)"
  ],
  "graphData": {
    "canPlot": true or false,
    "type": "function", // or null
    "equation": "e.g. y = x^2 - 4 or y = 2*x + 1",
    "fn": "JavaScript math expression for y in terms of x if plottable, e.g. 'x*x - 4' or '2*x + 1' or 'Math.sin(x)'",
    "xRange": [-6, 6],
    "keyPoints": [
      { "label": "ছেদবিন্দু / Root", "x": 2, "y": 0 },
      { "label": "শীর্ষবিন্দু / Vertex", "x": 0, "y": -4 }
    ],
    "description": "গ্রাফটির সংক্ষিপ্ত বৈশিষ্ট্য"
  },
  "shortcutMethod": "শর্টকাট কৌশল বা দ্রুত সমাধান করার উপায়",
  "commonMistakes": "পরীক্ষায় ছাত্রছাত্রীরা সাধারণত কী ভুল করে এবং কীভাবে তা এড়িয়ে চলবে",
  "realWorldApplication": "বাস্তব জীবনে বা বিজ্ঞানে এর বাস্তব প্রয়োগ",
  "similarPracticeProblem": {
    "question": "অনুশীলনের জন্য অনুরূপ একটি সমস্যা",
    "hint": "সমাধানের জন্য সূত্র বা ইঙ্গিত",
    "options": ["ক) ...", "খ) ...", "গ) ...", "ঘ) ..."],
    "correctOptionIndex": 0,
    "explanation": "সঠিক উত্তরের সংক্ষিপ্ত সমাধান"
  }
}
`;

    parts.push({ text: promptText });

    const outputText = await generateWithFallback(
      { parts },
      { responseMimeType: 'application/json' }
    );

    const parsedData = extractJsonFromText(outputText);
    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error('Math solve AI error, checking built-in math engine fallback:', error?.message || error);
    if (req.body?.problemText) {
      const fallbackResult = solveMathWithEngine(req.body.problemText, req.body.language || 'bn');
      if (fallbackResult) {
        return res.json({ success: true, data: fallbackResult });
      }
    }
    return res.status(500).json({
      error: 'Failed to solve the math problem.',
      details: error?.message || 'Unknown error occurred.',
    });
  }
});

// 2. Interactive Math Tutor Chat (Follow-up questions)
app.post('/api/chat', async (req, res) => {
  try {
    const { problemContext, chatHistory, userQuestion, language = 'bn' } = req.body;

    const systemPrompt = `
You are Mathmate AI Math Tutor. You are helping a student understand their math problem.
Current Problem Context:
${JSON.stringify(problemContext, null, 2)}

User Language: ${language === 'bn' ? 'Bengali (বাংলা)' : 'English'}
Instructions:
- Be encouraging, extremely pedagogical, and patient.
- Break down explanations into simple intuitions and visual mental models.
- Use LaTeX ($...$) for mathematical symbols and equations.
- Keep responses concise, clear, and formatted with bullet points if helpful.
`;

    const contents: any[] = [];
    contents.push({ role: 'user', parts: [{ text: systemPrompt }] });
    contents.push({ role: 'model', parts: [{ text: language === 'bn' ? 'আমি প্রস্তুত! এই অংকটির যেকোনো বিষয় নিয়ে প্রশ্ন করুন, আমি সহজ করে বুঝিয়ে দেবো।' : 'I am ready! Ask me any question about this problem and I will explain it simply.' }] });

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

    const replyText = await generateWithFallback(contents);

    return res.json({ success: true, reply: replyText });
  } catch (error: any) {
    console.error('Chat error:', error);
    return res.status(500).json({ error: error?.message || 'Chat tutor error' });
  }
});

// 3. Quiz & Practice Generator by Category
app.post('/api/generate-quiz', async (req, res) => {
  try {
    const { topic = 'বীজগণিত (Algebra)', difficulty = 'Medium', count = 3, language = 'bn' } = req.body;

    const prompt = `
Generate ${count} engaging math quiz practice questions on the topic: "${topic}", difficulty: "${difficulty}".
Language: ${language === 'bn' ? 'Bengali (বাংলা) with standard LaTeX math notation' : 'English with LaTeX'}.

Return valid JSON with format:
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

    const quizOutput = await generateWithFallback(prompt, {
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonFromText(quizOutput);
    return res.json({ success: true, quiz: parsed });
  } catch (error: any) {
    console.error('Quiz error:', error);
    return res.status(500).json({ error: error?.message || 'Failed to generate quiz' });
  }
});

// Google Search Console automatic verification file handler
app.get(/google[a-zA-Z0-9_-]+\.html$/, (req, res) => {
  const filename = path.basename(req.path);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`google-site-verification: ${filename}`);
});

// Download clean, Google AI Studio-ready full project source code as a ZIP file directly
app.get(['/api/download-zip', '/api/download-aistudio-zip'], async (_req, res) => {
  try {
    const zip = new JSZip();
    const rootDir = process.cwd();

    const EXCLUDED_NAMES = new Set([
      'node_modules',
      '.git',
      '.aistudio',
      '.vite',
      'aistudio',
      'dist',
      'android',
      '.env',
      '.env.local',
      'debug.keystore',
      'keystore.properties',
      'bun.lock',
    ]);

    function addDirToZip(currentDir: string, zipFolder: JSZip) {
      const items = fs.readdirSync(currentDir);
      for (const item of items) {
        if (
          EXCLUDED_NAMES.has(item) ||
          item.endsWith('.log') ||
          item.endsWith('.zip') ||
          item.endsWith('.apk') ||
          item.endsWith('.aab') ||
          item.endsWith('.jks') ||
          item.endsWith('.keystore')
        ) {
          continue;
        }
        const fullPath = path.join(currentDir, item);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          const subFolder = zipFolder.folder(item);
          if (subFolder) addDirToZip(fullPath, subFolder);
        } else {
          const content = fs.readFileSync(fullPath);
          zipFolder.file(item, content);
        }
      }
    }

    addDirToZip(rootDir, zip);
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 },
    });

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="question-paper-maker-v4.zip"');
    res.setHeader('Content-Length', zipBuffer.length.toString());
    res.end(zipBuffer);
  } catch (error: any) {
    console.error('Error generating project zip:', error);
    res.status(500).send('Failed to generate project zip');
  }
});

// Download complete Capacitor + Android Studio + Firebase + Vercel ready project ZIP
app.get('/api/download-android-project-zip', async (_req, res) => {
  try {
    const zip = new JSZip();
    const rootDir = process.cwd();

    const EXCLUDED_NAMES = new Set([
      'node_modules',
      '.git',
      '.aistudio',
      '.vite',
      'aistudio',
      'build',
      '.gradle',
      '.idea',
      '.env',
      '.env.local',
      'debug.keystore',
      'keystore.properties',
      'bun.lock',
    ]);

    function addDirToZip(currentDir: string, zipFolder: JSZip) {
      const items = fs.readdirSync(currentDir);
      for (const item of items) {
        if (
          EXCLUDED_NAMES.has(item) ||
          item.endsWith('.log') ||
          item.endsWith('.zip') ||
          item.endsWith('.apk') ||
          item.endsWith('.aab') ||
          item.endsWith('.jks') ||
          item.endsWith('.keystore')
        ) {
          continue;
        }
        const fullPath = path.join(currentDir, item);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          const subFolder = zipFolder.folder(item);
          if (subFolder) addDirToZip(fullPath, subFolder);
        } else {
          const content = fs.readFileSync(fullPath);
          zipFolder.file(item, content);
        }
      }
    }

    addDirToZip(rootDir, zip);
    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="question-paper-maker-android-studio.zip"');
    res.setHeader('Content-Length', zipBuffer.length.toString());
    res.end(zipBuffer);
  } catch (error: any) {
    console.error('Error generating Android Studio project zip:', error);
    res.status(500).send('Failed to generate Android Studio project zip');
  }
});

// Mount Vite or serve static
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static('dist', {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.resolve('dist/index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
