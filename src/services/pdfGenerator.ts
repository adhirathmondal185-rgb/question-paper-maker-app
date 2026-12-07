import jsPDF from 'jspdf';
import { toPng, toJpeg } from 'html-to-image';
import html2canvas from 'html2canvas';
import { PaperSize, PaperOrientation } from '../types/questionPaper';
import { resolveFontCss, getPrimaryFontName } from '../components/PaperPreviewSheet';
import { isNativeMobile, saveAndSharePdfNative } from './nativeBridge';
import { auth, trackAnalyticsEvent, getRuntimePlatform } from './firebase';
import { uploadFileToFirebaseStorage } from './firebaseSyncService';

interface ExportPdfOptions {
  elementId: string;
  filename: string;
  paperSize?: PaperSize;
  orientation?: PaperOrientation;
  fontFamily?: string;
}

const DIMENSIONS: Record<PaperSize, { widthMm: number; heightMm: number }> = {
  a4: { widthMm: 210, heightMm: 297 },
  a5: { widthMm: 148, heightMm: 210 },
  letter: { widthMm: 215.9, heightMm: 279.4 },
  legal: { widthMm: 215.9, heightMm: 355.6 },
};

/**
 * High-speed in-memory cache for embedded font CSS strings
 */
const embeddedFontCache = new Map<string, string>();

/**
 * Fetch or compute standalone Base64 @font-face CSS
 * Guarantees that html-to-image SVG foreignObject and html2canvas have 100% offline font definitions
 */
async function getEmbeddedFontCss(fontKey: string): Promise<string> {
  const cleanKey = fontKey.toLowerCase().replace(/[-_ ]/g, '');
  let resolvedKey = 'hind';
  if (cleanKey.includes('hind')) resolvedKey = 'hind';
  else if (cleanKey.includes('serif') || cleanKey.includes('notoserif')) resolvedKey = 'serif';
  else if (cleanKey.includes('notosans')) resolvedKey = 'noto_sans';
  else if (cleanKey.includes('baloo')) resolvedKey = 'baloo';
  else if (cleanKey.includes('anek')) resolvedKey = 'anek';
  else if (cleanKey.includes('tiro')) resolvedKey = 'tiro';
  else if (cleanKey.includes('inter')) resolvedKey = 'inter';
  else if (cleanKey.includes('sans')) resolvedKey = 'sans';

  if (embeddedFontCache.has(resolvedKey)) {
    return embeddedFontCache.get(resolvedKey)!;
  }

  // 1. Try fast local backend API
  try {
    const res = await fetch(`/api/font-base64?font=${resolvedKey}`);
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.css) {
        let finalCss = data.css as string;
        // If server returned legacy 400-only CSS, expand to 500 and 600 as well
        if (!finalCss.includes('font-weight: 600')) {
          const match400 = finalCss.match(/@font-face\s*\{[^}]*font-weight:\s*400;[^}]*\}/);
          if (match400) {
            finalCss += '\n' + match400[0].replace('font-weight: 400;', 'font-weight: 500;');
            finalCss += '\n' + match400[0].replace('font-weight: 400;', 'font-weight: 600;');
          }
        }
        embeddedFontCache.set(resolvedKey, finalCss);
        return finalCss;
      }
    }
  } catch (apiErr) {
    console.warn('API font base64 notice:', apiErr);
  }

  // 2. Client fallback: fetch local font files and convert to base64
  const FILE_MAP: Record<string, { family: string; regular: string; bold?: string }> = {
    hind: { family: 'Hind Siliguri', regular: 'HindSiliguri-Regular.ttf', bold: 'HindSiliguri-Bold.ttf' },
    serif: { family: 'Noto Serif Bengali', regular: 'NotoSerifBengali-Regular.ttf', bold: 'NotoSerifBengali-Bold.ttf' },
    noto_sans: { family: 'Noto Sans Bengali', regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
    baloo: { family: 'Baloo Da 2', regular: 'BalooDa2-Regular.ttf', bold: 'BalooDa2-Bold.ttf' },
    anek: { family: 'Anek Bangla', regular: 'AnekBangla-Regular.ttf', bold: 'AnekBangla-Bold.ttf' },
    tiro: { family: 'Tiro Bangla', regular: 'TiroBangla-Regular.ttf' },
    inter: { family: 'Inter', regular: 'Inter-Regular.ttf', bold: 'Inter-Bold.ttf' },
    sans: { family: 'Plus Jakarta Sans', regular: 'PlusJakartaSans-Regular.ttf', bold: 'PlusJakartaSans-Bold.ttf' },
  };

  const conf = FILE_MAP[resolvedKey] || FILE_MAP.hind;

  const toBase64 = async (url: string): Promise<string> => {
    const r = await fetch(url);
    const b = await r.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(b);
    });
  };

  try {
    const regData = await toBase64(`/fonts/${conf.regular}`);
    let css = [400, 500, 600]
      .map(
        (w) =>
          `@font-face { font-family: '${conf.family}'; font-style: normal; font-weight: ${w}; src: url("${regData}") format("truetype"); font-display: swap; }`
      )
      .join('\n') + '\n';
    if (conf.bold) {
      try {
        const boldData = await toBase64(`/fonts/${conf.bold}`);
        css += [700, 800, 900]
          .map(
            (w) =>
              `@font-face { font-family: '${conf.family}'; font-style: normal; font-weight: ${w}; src: url("${boldData}") format("truetype"); font-display: swap; }`
          )
          .join('\n') + '\n';
      } catch {}
    }
    embeddedFontCache.set(resolvedKey, css);
    return css;
  } catch (localErr) {
    console.warn('Local font encode notice:', localErr);
    return '';
  }
}

/**
 * Anti-wrap CSS rules injected into SVG foreignObject and html2canvas clones
 * Prevents html-to-image's copied inline getComputedStyle(node).width from wrapping
 * the last character ')' or last word 'একক' of MCQ options onto a new line.
 */
const PDF_ANTI_WRAP_CSS = `
  .mcq-options-container:not(.mcq-options-inline) {
    width: 100% !important;
    inline-size: 100% !important;
  }
  .mcq-options-inline {
    width: auto !important;
    inline-size: auto !important;
    display: inline !important;
  }
  .mcq-option-item {
    width: auto !important;
    inline-size: auto !important;
    max-width: 100% !important;
    overflow-wrap: normal !important;
    word-break: normal !important;
  }
  .mcq-option-item:not(.mcq-option-long) {
    white-space: nowrap !important;
  }
  .mcq-option-label,
  .mcq-option-text,
  .mcq-option-text *:not(.math-radical-symbol) {
    width: auto !important;
    inline-size: auto !important;
    overflow-wrap: normal !important;
    word-break: normal !important;
  }
  .mcq-option-item:not(.mcq-option-long) .mcq-option-label,
  .mcq-option-item:not(.mcq-option-long) .mcq-option-text,
  .mcq-option-item:not(.mcq-option-long) .mcq-option-text * {
    white-space: nowrap !important;
  }
  .inline-q-item,
  .inline-q-text,
  .q-num-label,
  .q-marks-badge {
    width: auto !important;
    inline-size: auto !important;
    white-space: nowrap !important;
    overflow-wrap: normal !important;
    word-break: normal !important;
  }
  .inline-fraction {
    display: inline-block !important;
    vertical-align: middle !important;
    text-align: center !important;
    line-height: 1 !important;
    padding: 0 2px !important;
    margin: 0 2px !important;
    white-space: nowrap !important;
  }
  .inline-fraction .fraction-num {
    display: block !important;
    font-size: 0.84em !important;
    line-height: 1.15 !important;
    border-bottom: 1.3px solid currentColor !important;
    padding: 1px 3px 2px 3px !important;
    text-align: center !important;
  }
  .inline-fraction .fraction-num.fraction-num-sup {
    line-height: 1.25 !important;
    padding: 4px 3px 2.5px 3px !important;
  }
  .inline-fraction .fraction-denom {
    display: block !important;
    font-size: 0.84em !important;
    line-height: 1.15 !important;
    padding: 2.5px 3px 1px 3px !important;
    text-align: center !important;
  }
  .inline-fraction .fraction-denom.fraction-denom-sup {
    line-height: 1.3 !important;
    padding: 6px 3px 1.5px 3px !important;
  }
  .math-radical {
    display: inline-flex !important;
    align-items: stretch !important;
    vertical-align: middle !important;
    line-height: 1.12 !important;
    margin: 0 2px !important;
    padding-top: 1px !important;
    padding-bottom: 1px !important;
    white-space: nowrap !important;
  }
  .math-radical-symbol {
    width: 0.64em !important;
    min-width: 8px !important;
    min-height: 1.18em !important;
    height: auto !important;
    display: block !important;
    overflow: visible !important;
    flex-shrink: 0 !important;
    margin-right: -0.6px !important;
  }
  .math-radicand {
    display: inline-block !important;
    border-top: 1.45px solid currentColor !important;
    padding: 1.5px 3px 0 2px !important;
    line-height: 1.12 !important;
  }
`;

/**
 * Capture an individual A4 sheet element as an ultra-crisp high-resolution lossless image
 * Uses html-to-image with embedded base64 font CSS as Strategy 1 (pixel-perfect typography),
 * and html2canvas as Strategy 2 fallback.
 */
async function captureSheetAsImage(
  sheet: HTMLElement,
  fontCss: string,
  primaryFamily: string,
  embeddedFontCss: string,
  orientation: PaperOrientation = 'portrait'
): Promise<string> {
  // Check DOM attributes directly on sheet to ensure orientation is never misdetected
  const sheetDomOrientation = sheet.getAttribute('data-orientation') as PaperOrientation | null;
  const isSheetDomLandscape =
    sheetDomOrientation === 'landscape' ||
    sheet.offsetWidth > sheet.offsetHeight ||
    sheet.classList.contains('w-[1123px]');
  const isLandscape = orientation === 'landscape' || isSheetDomLandscape;

  // Strict standard A4 dimensions at 96 CSS DPI (794x1123 portrait, 1123x794 landscape)
  const targetWidth = isLandscape ? 1123 : 794;
  const targetHeight = isLandscape ? 794 : 1123;
  const combinedEmbedCss = `${embeddedFontCss || ''}\n${PDF_ANTI_WRAP_CSS}`;

  // Strategy 1: html-to-image toJpeg at scale 2.0 (Fast, 200 DPI crisp print standard, tiny ~300KB)
  try {
    const imgData = await toJpeg(sheet, {
      quality: 0.94,
      pixelRatio: 2.0,
      width: targetWidth,
      height: targetHeight,
      canvasWidth: Math.round(targetWidth * 2.0),
      canvasHeight: Math.round(targetHeight * 2.0),
      backgroundColor: '#ffffff',
      cacheBust: false,
      skipFonts: true,
      fontEmbedCSS: combinedEmbedCss,
      filter: (node: HTMLElement) => {
        if (node && node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          if (
            el.classList?.contains('no-print') ||
            el.classList?.contains('print:hidden') ||
            el.getAttribute?.('data-no-print') === 'true'
          ) {
            return false;
          }
        }
        return true;
      },
      style: {
        fontFamily: `"${primaryFamily}", ${fontCss}`,
        transform: 'none',
        width: `${targetWidth}px`,
        minWidth: `${targetWidth}px`,
        maxWidth: `${targetWidth}px`,
        height: `${targetHeight}px`,
        maxHeight: `${targetHeight}px`,
        minHeight: `${targetHeight}px`,
        overflow: 'hidden',
        opacity: '1',
        visibility: 'visible',
        color: '#000000',
        margin: '0',
      },
    });

    if (imgData && imgData.length > 2000) {
      return imgData;
    }
  } catch (jpegErr: any) {
    console.warn('toJpeg capture notice:', jpegErr?.message);
  }

  // Strategy 2: html2canvas with scale 2.0 and JPEG 0.94 (reliable across all mobile webviews)
  try {
    const canvas = await html2canvas(sheet, {
      scale: 2.0, // 200 DPI print publication standard for razor-sharp, crystal-clear text
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: targetWidth,
      height: targetHeight,
      windowWidth: targetWidth,
      windowHeight: targetHeight,
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      onclone: async (clonedDoc, clonedElement) => {
        // Strictly set cloned document body and html to exact target dimensions
        clonedDoc.documentElement.style.width = `${targetWidth}px`;
        clonedDoc.documentElement.style.minWidth = `${targetWidth}px`;
        clonedDoc.body.style.width = `${targetWidth}px`;
        clonedDoc.body.style.minWidth = `${targetWidth}px`;
        clonedDoc.body.style.margin = '0';
        clonedDoc.body.style.padding = '0';
        clonedDoc.body.style.overflow = 'hidden';

        // Strictly remove all no-print elements from cloned document
        clonedElement.querySelectorAll('.no-print, .print\\:hidden, [data-no-print="true"]').forEach((el) => {
          el.remove();
        });

        // Enforce exact identical A4 printable boundaries on all pages so Page 1 and Page 2 NEVER differ in scale
        clonedElement.style.width = `${targetWidth}px`;
        clonedElement.style.minWidth = `${targetWidth}px`;
        clonedElement.style.maxWidth = `${targetWidth}px`;
        clonedElement.style.height = `${targetHeight}px`;
        clonedElement.style.minHeight = `${targetHeight}px`;
        clonedElement.style.maxHeight = `${targetHeight}px`;
        clonedElement.style.transform = 'none';
        clonedElement.style.margin = '0';
        clonedElement.style.opacity = '1';
        clonedElement.style.visibility = 'visible';
        clonedElement.style.display = 'block';
        clonedElement.style.overflow = 'hidden';
        clonedElement.style.boxSizing = 'border-box';

        // Unhide any inner overflow so bottom elements are never clipped
        clonedElement.querySelectorAll<HTMLElement>('*').forEach((el) => {
          if (el.style.overflow === 'hidden') {
            el.style.overflow = 'visible';
          }
        });

        // 1. Transfer FontFace objects from parent document to iframe
        if (document.fonts && clonedDoc.fonts) {
          document.fonts.forEach((font) => {
            try {
              clonedDoc.fonts.add(font);
            } catch {}
          });
        }

        // 2. Inject base64 font definition directly into iframe head
        if (combinedEmbedCss) {
          const fontStyle = clonedDoc.createElement('style');
          fontStyle.textContent = combinedEmbedCss;
          clonedDoc.head.appendChild(fontStyle);
        }

        // 3. Ensure active font is strictly applied to academic text elements without breaking KaTeX math fonts
        const style = clonedDoc.createElement('style');
        style.textContent = `
          body, .a4-page-sheet, .a4-page-sheet p, .a4-page-sheet h1, .a4-page-sheet h2, .a4-page-sheet h3, .a4-page-sheet h4, .a4-page-sheet table, .a4-page-sheet td, .a4-page-sheet th {
            font-family: "${primaryFamily}", ${fontCss} !important;
            -webkit-font-smoothing: antialiased !important;
            -moz-osx-font-smoothing: grayscale !important;
            text-rendering: optimizeLegibility !important;
          }
          .a4-page-sheet div:not(.katex *):not(.katex-display *),
          .a4-page-sheet span:not(.katex *):not(.katex-display *) {
            font-family: "${primaryFamily}", ${fontCss} !important;
            -webkit-font-smoothing: antialiased !important;
          }
          .inline-fraction {
            display: inline-block !important;
            vertical-align: middle !important;
            text-align: center !important;
            line-height: 1 !important;
          }
          .inline-fraction .fraction-num {
            display: block !important;
            font-size: 0.80em !important;
            line-height: 1.1 !important;
            border-bottom: 1.2px solid currentColor !important;
            text-align: center !important;
          }
          .inline-fraction .fraction-denom {
            display: block !important;
            font-size: 0.80em !important;
            line-height: 1.1 !important;
            text-align: center !important;
          }
          ${PDF_ANTI_WRAP_CSS}
        `;
        clonedDoc.head.appendChild(style);

        // 4. Wait for fonts in cloned iframe to be ready
        if (clonedDoc.fonts && clonedDoc.fonts.ready) {
          try {
            await clonedDoc.fonts.ready;
          } catch {}
        }
      },
    });

    // High quality JPEG at 0.94 quality: crystal-clear razor-sharp text, ~300KB file size
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    if (dataUrl && dataUrl.length > 2000) {
      return dataUrl;
    }
  } catch (cErr: any) {
    console.warn('html2canvas capture notice:', cErr?.message);
  }

  // Strategy 3: toPng fallback
  try {
    const pngData = await toPng(sheet, {
      pixelRatio: 2.0,
      width: targetWidth,
      height: targetHeight,
      canvasWidth: Math.round(targetWidth * 2.0),
      canvasHeight: Math.round(targetHeight * 2.0),
      backgroundColor: '#ffffff',
      cacheBust: false,
      skipFonts: true,
      fontEmbedCSS: combinedEmbedCss,
      filter: (node: HTMLElement) => {
        if (node && node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          if (
            el.classList?.contains('no-print') ||
            el.classList?.contains('print:hidden') ||
            el.getAttribute?.('data-no-print') === 'true'
          ) {
            return false;
          }
        }
        return true;
      },
      style: {
        fontFamily: `"${primaryFamily}", ${fontCss}`,
        transform: 'none',
        width: `${targetWidth}px`,
        minWidth: `${targetWidth}px`,
        maxWidth: `${targetWidth}px`,
        height: `${targetHeight}px`,
        maxHeight: `${targetHeight}px`,
        minHeight: `${targetHeight}px`,
        overflow: 'hidden',
        opacity: '1',
        visibility: 'visible',
        color: '#000000',
        margin: '0',
      },
    });
    if (pngData && pngData.length > 2000) {
      return pngData;
    }
  } catch (pngErr: any) {
    console.warn('toPng fallback notice:', pngErr?.message);
  }

  throw new Error('Could not capture paper image snapshot. Please use the Print option or try again.');
}

/**
 * Robust Multi-Page PDF Generator
 * Renders each A4 page sheet as its own standalone PDF page at 300 DPI crystal-clear quality.
 */
export async function generateQuestionPaperPdf({
  elementId,
  filename,
  paperSize = 'a4',
  orientation = 'portrait',
  fontFamily = 'hind',
}: ExportPdfOptions): Promise<{ success: boolean; blob?: Blob; blobUrl?: string; directDownloadUrl?: string | null; pdfBase64?: string; error?: string }> {
  try {
    const element = document.getElementById(elementId);
    if (!element) {
      throw new Error(`Question paper view "${elementId}" not found in DOM.`);
    }

    // Determine active font: strictly preserve selected fontFamily, or check DOM data-font attribute
    let targetFont = fontFamily || '';
    const firstSheet = element.querySelector<HTMLElement>('.a4-page-sheet');
    if (!targetFont && firstSheet) {
      targetFont = firstSheet.getAttribute('data-font') || '';
      if (!targetFont && firstSheet.style.fontFamily) {
        const sheetFont = firstSheet.style.fontFamily.toLowerCase();
        if (sheetFont.includes('hind')) targetFont = 'hind';
        else if (sheetFont.includes('baloo')) targetFont = 'baloo';
        else if (sheetFont.includes('anek')) targetFont = 'anek';
        else if (sheetFont.includes('noto sans') || sheetFont.includes('notosans')) targetFont = 'noto_sans';
        else if (sheetFont.includes('noto serif')) targetFont = 'serif';
        else if (sheetFont.includes('tiro')) targetFont = 'tiro';
        else if (sheetFont.includes('inter')) targetFont = 'inter';
        else if (sheetFont.includes('plus jakarta')) targetFont = 'sans';
      }
    }
    if (!targetFont) targetFont = 'hind';

    // Intelligently detect orientation: check if firstSheet has data-orientation="landscape" or landscape dimensions
    const domOrientation = firstSheet?.getAttribute('data-orientation') as PaperOrientation | null;
    const isSheetDomLandscape =
      domOrientation === 'landscape' ||
      (firstSheet && (firstSheet.offsetWidth > firstSheet.offsetHeight || firstSheet.classList.contains('w-[1123px]')));
    const effectiveOrientation: PaperOrientation =
      orientation === 'landscape' || isSheetDomLandscape ? 'landscape' : 'portrait';

    const activeFontCss = resolveFontCss(targetFont);
    const primaryFamily = getPrimaryFontName(targetFont);

    // Fetch or obtain standalone Base64 embedded font definitions
    const embeddedFontCss = await getEmbeddedFontCss(targetFont);

    // Warm up active font in host document
    if (embeddedFontCss) {
      let existingStyle = document.getElementById('mathmate-pdf-embedded-font');
      if (!existingStyle) {
        existingStyle = document.createElement('style');
        existingStyle.id = 'mathmate-pdf-embedded-font';
        document.head.appendChild(existingStyle);
      }
      existingStyle.textContent = embeddedFontCss;
    }

    if (document.fonts) {
      try {
        const FILE_MAP: Record<string, { regular: string; bold?: string }> = {
          hind: { regular: 'HindSiliguri-Regular.ttf', bold: 'HindSiliguri-Bold.ttf' },
          serif: { regular: 'NotoSerifBengali-Regular.ttf', bold: 'NotoSerifBengali-Bold.ttf' },
          noto_sans: { regular: 'NotoSansBengali-Regular.ttf', bold: 'NotoSansBengali-Bold.ttf' },
          baloo: { regular: 'BalooDa2-Regular.ttf', bold: 'BalooDa2-Bold.ttf' },
          anek: { regular: 'AnekBangla-Regular.ttf', bold: 'AnekBangla-Bold.ttf' },
          tiro: { regular: 'TiroBangla-Regular.ttf' },
          inter: { regular: 'Inter-Regular.ttf', bold: 'Inter-Bold.ttf' },
          sans: { regular: 'PlusJakartaSans-Regular.ttf', bold: 'PlusJakartaSans-Bold.ttf' },
        };
        const conf = FILE_MAP[targetFont] || FILE_MAP.hind;
        if (typeof FontFace !== 'undefined') {
          try {
            for (const w of ['400', '500', '600']) {
              const fontObj = new FontFace(primaryFamily, `url('/fonts/${conf.regular}') format('truetype')`, { weight: w });
              const loaded = await fontObj.load();
              document.fonts.add(loaded);
            }
            if (conf.bold) {
              for (const w of ['700', '800', '900']) {
                const boldObj = new FontFace(primaryFamily, `url('/fonts/${conf.bold}') format('truetype')`, { weight: w });
                const loadedBold = await boldObj.load();
                document.fonts.add(loadedBold);
              }
            }
          } catch {}
        }
        const sampleText = '১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ ০ বাংলা প্রশ্ন';
        await Promise.race([
          Promise.all([
            document.fonts.load(`400 16px "${primaryFamily}"`, sampleText),
            document.fonts.load(`600 16px "${primaryFamily}"`, sampleText),
            document.fonts.load(`700 16px "${primaryFamily}"`, sampleText),
            document.fonts.ready,
          ]),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      } catch (fErr) {
        console.warn('Font load check:', fErr);
      }
    }

    const dims = DIMENSIONS[paperSize] || DIMENSIONS.a4;
    const isLandscape = effectiveOrientation === 'landscape';
    const pdfWidth = isLandscape ? dims.heightMm : dims.widthMm; // 297mm for A4 landscape
    const pdfHeight = isLandscape ? dims.widthMm : dims.heightMm; // 210mm for A4 landscape

    const doc = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'mm',
      format: isLandscape ? [297, 210] : [210, 297],
      compress: true,
    });

    // Temporary style to strictly hide all no-print elements and enforce anti-wrap rules in the DOM during PDF generation
    const tempNoPrintStyle = document.createElement('style');
    tempNoPrintStyle.id = 'temp-pdf-no-print-hide';
    tempNoPrintStyle.textContent = `
      .no-print, .print\\:hidden, [data-no-print="true"] {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
      }
      ${PDF_ANTI_WRAP_CSS}
    `;
    document.head.appendChild(tempNoPrintStyle);

    // Wait one frame for browser layout reflow after hiding no-print elements and applying font weights
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    try {
      // Check if the container has dedicated individual A4 page sheets
      const pageSheets = Array.from(element.querySelectorAll<HTMLElement>('.a4-page-sheet'));
      const sheetsToRender = pageSheets.length > 0 ? pageSheets : [element];

      for (let pIdx = 0; pIdx < sheetsToRender.length; pIdx++) {
        const sheet = sheetsToRender[pIdx];
        if (pIdx > 0) {
          doc.addPage(isLandscape ? [297, 210] : [210, 297], isLandscape ? 'landscape' : 'portrait');
        }

        const pageImg = await captureSheetAsImage(sheet, activeFontCss, primaryFamily, embeddedFontCss, effectiveOrientation);
        const imgFormat = pageImg.startsWith('data:image/png') ? 'PNG' : 'JPEG';

        // Exact 100% full-bleed A4 dimensions: Page 1 and Page 2 will always have 100% identical scale & font size
        doc.addImage(pageImg, imgFormat, 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }
    } finally {
      tempNoPrintStyle.remove();
    }


    // Clean safe filename
    let safeName = filename.replace(/[/\\?%*:|"<>]/g, '_').trim();
    if (!safeName) safeName = `Question_Paper_${Date.now()}`;
    if (!safeName.toLowerCase().endsWith('.pdf')) safeName = `${safeName}.pdf`;

    // Create binary blob and Blob URL directly on device (instant, 0ms latency, zero data used)
    const blob = doc.output('blob');
    const blobUrl = URL.createObjectURL(blob);

    trackAnalyticsEvent('pdf_exported', {
      orientation,
      platform: getRuntimePlatform(),
    });

    // Optional background backup to Firebase Storage when user is signed in
    if (auth.currentUser?.emailVerified) {
      uploadFileToFirebaseStorage(auth.currentUser.uid, 'pdfs', blob, safeName).catch(() => {});
    }

    // Native Android Capacitor export via Filesystem + Share Sheet
    if (isNativeMobile()) {
      const pdfDataUri = doc.output('datauristring');
      await saveAndSharePdfNative(safeName, pdfDataUri);
      return { success: true, blob, blobUrl, directDownloadUrl: blobUrl };
    }

    // Trigger instant local download on Web (Single clean download, never dual-trigger)
    try {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = safeName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
        } catch {}
      }, 1500);
    } catch (aErr) {
      console.warn('Anchor auto-click blocked by browser:', aErr);
      try {
        doc.save(safeName);
      } catch (saveErr) {
        console.warn('doc.save error:', saveErr);
      }
    }

    return { success: true, blob, blobUrl, directDownloadUrl: blobUrl };
  } catch (err: any) {
    console.error('PDF export failed:', err);
    return { success: false, error: err?.message || 'Failed to generate PDF' };
  }
}

/**
 * Share Question Paper PDF via native mobile Web Share API
 */
export async function shareQuestionPaper({
  elementId,
  title,
  text,
  filename,
  paperSize = 'a4',
  orientation = 'portrait',
  fontFamily,
}: {
  elementId: string;
  title: string;
  text: string;
  filename: string;
  paperSize?: PaperSize;
  orientation?: PaperOrientation;
  fontFamily?: string;
}): Promise<boolean> {
  const result = await generateQuestionPaperPdf({
    elementId,
    filename,
    paperSize,
    orientation,
    fontFamily,
  });

  if (!result.success || !result.blob) {
    return false;
  }

  const cleanFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const file = new File([result.blob], cleanFilename, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title,
        text,
        files: [file],
      });
      return true;
    } catch (shareErr: any) {
      if (shareErr.name !== 'AbortError') {
        console.warn('Native share failed:', shareErr);
      }
      return false;
    }
  } else if (navigator.share) {
    try {
      await navigator.share({
        title,
        text,
        url: result.blobUrl || window.location.href,
      });
      return true;
    } catch {
      return false;
    }
  } else {
    // If share is not supported, the direct download modal handles it
    return true;
  }
}

/**
 * Native Print Paper (triggers browser print / Save as PDF dialog)
 */
export function printQuestionPaper(elementId?: string): void {
  window.print();
}
