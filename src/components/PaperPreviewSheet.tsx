import React, { useState, useEffect, useMemo, useRef } from 'react';
import { QuestionPaper, Question, Section, PaperSettings, SchoolProfile, HeaderFormatType } from '../types/questionPaper';
import { MathFormattedText } from './MathFormattedText';
import { RoyalHeaderBanner, SIX_HEADER_CONFIGS } from './RoyalHeaderBanner';
import { getSchoolProfile, saveSchoolProfile } from '../services/storageService';
import {
  getSectionMarksDetails,
  formatQuestionNumber,
  formatSectionTitleNumbering,
  BENGALI_ALPHA,
  ENGLISH_ALPHA,
  ROMAN_NUMERALS
} from '../utils/numbering';

interface PaperPreviewSheetProps {
  paper: QuestionPaper;
  containerId?: string;
  isWatermarkUnlocked?: boolean;
  onUpdateSettings?: (settings: PaperSettings) => void;
  onUpdatePaper?: (updatedPaper: QuestionPaper) => void;
}

// Helper to convert numbers to Bengali numerals if paper language is Bengali
export function formatNumber(num: number | string, isBengali: boolean): string {
  if (!isBengali) return String(num);
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/[0-9]/g, (w) => bengaliDigits[+w] || w);
}

// Calculate the marks formula for the right side of the section banner (e.g. [১ × ৫ = ৫], [২ × ৩ = ৬])
function getSectionMarksFormula(questions: Question[], isBn: boolean, section?: Section): string {
  if (!questions || questions.length === 0) return '';
  if (section) {
    const details = getSectionMarksDetails(section, questions, isBn);
    return details.formula;
  }
  const count = questions.length;
  const firstMarks = questions[0]?.marks || 1;
  const allSameMarks = questions.every((q) => (q?.marks || 1) === firstMarks);
  if (allSameMarks) {
    const total = firstMarks * count;
    return `${formatNumber(firstMarks, isBn)} × ${formatNumber(count, isBn)} = ${formatNumber(total, isBn)}`;
  }
  const total = questions.reduce((sum, q) => sum + (q?.marks || 1), 0);
  return `[${formatNumber(total, isBn)}]`;
}

// Smart question text cleaner: strips redundant boilerplate added by OCR (e.g. 'গাছ এর পদ পরিবর্তন করো' -> 'গাছ')
export function cleanQuestionDisplayText(text?: string, sectionTitle?: string): string {
  if (!text) return '';
  let cleaned = text.trim();

  // Strip common trailing OCR patterns from standalone vocabulary questions
  cleaned = cleaned
    .replace(/[\-–—:]?\s*(?:এর|দিয়ে|দিয়ে|শব্দের)?\s*পদ\s*পরিবর্তন\s*কর(?:ো|ুন)?\s*[।\.\?!]?$/gi, '')
    .replace(/[\-–—:]?\s*(?:দিয়ে|দিয়ে|সহ)?\s*বাক্য\s*রচনা\s*কর(?:ো|ুন)?\s*[।\.\?!]?$/gi, '')
    .replace(/[\-–—:]?\s*(?:এর|দিয়ে|শব্দের)?\s*বিপরীত\s*শব্দ\s*লেখ(?:ো|ুন)?\s*[।\.\?!]?$/gi, '')
    .replace(/[\-–—:]?\s*(?:এর|দিয়ে|শব্দের)?\s*সমার্থক\s*শব্দ\s*লেখ(?:ো|ুন)?\s*[।\.\?!]?$/gi, '')
    .replace(/[\-–—:]?\s*(?:এর|দিয়ে)?\s*লিঙ্গ\s*পরিবর্তন\s*কর(?:ো|ুন)?\s*[।\.\?!]?$/gi, '')
    .trim();

  if (sectionTitle) {
    const lowerSec = sectionTitle.toLowerCase();
    if (lowerSec.includes('পদ পরিবর্তন')) {
      cleaned = cleaned
        .replace(/\s*(?:এর|দিয়ে|দিয়ে)\s*পদ\s*পরিবর্তন\s*কর(?:ো|ুন)?/gi, '')
        .replace(/\s*পদ\s*পরিবর্তন\s*কর(?:ো|ুন)?/gi, '')
        .trim();
    } else if (lowerSec.includes('বাক্য রচনা')) {
      cleaned = cleaned
        .replace(/\s*(?:দিয়ে|দিয়ে|দিয়ে)\s*বাক্য\s*রচনা\s*কর(?:ো|ুন)?/gi, '')
        .replace(/\s*বাক্য\s*রচনা\s*কর(?:ো|ুন)?/gi, '')
        .trim();
    } else if (lowerSec.includes('বিপরীত শব্দ')) {
      cleaned = cleaned
        .replace(/\s*(?:এর|দিয়ে|শব্দের)\s*বিপরীত\s*শব্দ\s*লেখ(?:ো|ুন)?/gi, '')
        .replace(/\s*বিপরীত\s*শব্দ\s*লেখ(?:ো|ুন)?/gi, '')
        .trim();
    } else if (lowerSec.includes('সমার্থক শব্দ')) {
      cleaned = cleaned
        .replace(/\s*(?:এর|দিয়ে|শব্দের)\s*সমার্থক\s*শব্দ\s*লেখ(?:ো|ুন)?/gi, '')
        .replace(/\s*সমার্থক\s*শব্দ\s*লেখ(?:ো|ুন)?/gi, '')
        .trim();
    } else if (lowerSec.includes('লিঙ্গ পরিবর্তন')) {
      cleaned = cleaned
        .replace(/\s*(?:এর|দিয়ে)\s*লিঙ্গ\s*পরিবর্তন\s*কর(?:ো|ুন)?/gi, '')
        .replace(/\s*লিঙ্গ\s*পরিবর্তন\s*কর(?:ো|ুন)?/gi, '')
        .trim();
    }
  }
  return cleaned;
}

// Smart deduplication helper: check if section instructions duplicate the section title or are redundant boilerplate
function shouldShowSectionInstructions(title: string, instr?: string): boolean {
  if (!instr || !instr.trim()) return false;
  // Strip Bengali Dari (।), English period, colon, dash, numbers, brackets
  const cleanTitle = title
    .replace(/^[০-৯0-9\.\s\-–—:()]+/g, '')
    .replace(/[।\.\-_–—:,\(\)]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  const cleanInstr = instr
    .replace(/^[০-৯0-9\.\s\-–—:()]+/g, '')
    .replace(/[।\.\-_–—:,\(\)]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!cleanInstr) return false;

  // Direct exact match or containment
  if (cleanTitle === cleanInstr || cleanTitle.includes(cleanInstr) || cleanInstr.includes(cleanTitle)) {
    return false;
  }

  // If title already specifies choice count (e.g. 'নীচের প্রশ্নগুলির উত্তর দাও (যেকোনো পাঁচটি)'), do not repeat choice instruction below it
  const titleHasChoice = /(?:যে\s*কোনো|যেকোনো|\b\d+\s*টি|[০-৯]+\s*টি|পাঁচটি|চারটি|তিনটি|দুটি|একটি|ছয়টি|সাতটি|আটটি|দশটি|any\s+\d+)/i.test(cleanTitle);
  if (titleHasChoice) {
    return false;
  }

  // If instruction contains a real student choice or attempt rule (e.g. 'যেকোনো ৫টি', 'যে কোনো ৩টি', 'answer any 5', 'বিকল্প', 'শব্দ সংখ্যা'), ALWAYS keep it!
  const hasChoiceOrConstraint = /(?:যে\s*কোনো|যেকোনো|বিকল্প|\b\d+\s*টি|[০-৯]+\s*টি|শব্দ\s*সীমা|শব্দে|বাক্যে|any|either|choose\s+\d+|attempt\s+\d+)/i.test(cleanInstr);
  if (hasChoiceOrConstraint) {
    return true;
  }

  // Cross-match variations: e.g. title has "সংক্ষিপ্ত" / "short" and instruction says answer / write
  const isShortQuestionTitle = /(?:সংক্ষিপ্ত|সংক্ষেপে|ছোট|ভেরি\s*শর্ট|short)/i.test(cleanTitle);
  const isShortQuestionInstr = /(?:সংক্ষেপে|সংক্ষিপ্ত|সঠিক)?\s*(?:সঠিক\s*)?উত্তর\s*(?:দাও|লেখ|করো)/i.test(cleanInstr);
  if (isShortQuestionTitle && isShortQuestionInstr) {
    return false;
  }

  // If title already specifies action instructions
  const actionPhrases = ['উত্তর দাও', 'উত্তর লেখ', 'বেছে নিয়ে লেখ', 'পূরণ করো', 'যেকোনো', 'যে কোনো', 'সঠিক উত্তর', 'নির্বাচন করো', 'বিকল্প', 'সংক্ষেপে', 'উত্তর'];
  if (actionPhrases.some((phrase) => cleanTitle.includes(phrase))) {
    return false;
  }

  // If there's NO choice or constraint, filter ALL generic boilerplate phrases:
  // e.g. "সংক্ষিপ্ত উত্তর দাও", "সংক্ষেপে উত্তর দাও", "সংক্ষেপে সঠিক উত্তর দাও", "সঠিক উত্তর নির্বাচন করো",
  // "উত্তর দাও", "প্রশ্নের উত্তর দাও", "সকল প্রশ্নের উত্তর দাও", "সকল প্রশ্নের উত্তর দেওয়া আবশ্যক",
  // "বিশদভাবে উত্তর দাও", "নিচের প্রশ্নগুলির উত্তর দাও", "answer briefly", "answer all questions", etc.
  const isGenericBoilerplate =
    /(?:সংক্ষিপ্ত\s*উত্তর\s*দাও|সংক্ষেপে\s*উত্তর\s*দাও|সংক্ষেপে\s*সঠিক\s*উত্তর\s*দাও|সঠিক\s*উত্তর\s*নির্বাচন|সঠিক\s*উত্তর\s*দাও|উত্তর\s*দাও|উত্তর\s*লেখ|উত্তর\s*করো|প্রশ্নের\s*উত্তর|সকল\s*প্রশ্নের\s*উত্তর|সব\s*প্রশ্নের\s*উত্তর|উত্তর\s*দেওয়া\s*আবশ্যক|বিশদভাবে\s*উত্তর|প্রদত্ত\s*নির্দেশনা|answer\s*briefly|answer\s*all|select\s*the\s*correct|answer\s*concisely|answer\s*the\s*following)/i.test(cleanInstr);

  if (isGenericBoilerplate) {
    return false;
  }

  return true;
}

// Comprehensive font configurations for Bengali and English academic typography
export const FONT_CONFIG_MAP: Record<string, { label: string; css: string }> = {
  hind: {
    label: 'হিন্দ শিলিগুড়ি (Hind Siliguri - ছবিতে থাকা আসল ফন্ট)',
    css: "'Hind Siliguri', 'Anek Bangla', sans-serif",
  },
  serif: {
    label: 'নোতো সেরিফ (Noto Serif - ক্লাসিক বইয়ের মতো)',
    css: "'Noto Serif Bengali', 'Lora', serif",
  },
  notoserif: {
    label: 'নোতো সেরিফ (Noto Serif - ক্লাসিক বইয়ের মতো)',
    css: "'Noto Serif Bengali', 'Lora', serif",
  },
  noto_serif: {
    label: 'নোতো সেরিফ (Noto Serif - ক্লাসিক বইয়ের মতো)',
    css: "'Noto Serif Bengali', 'Lora', serif",
  },
  baloo: {
    label: 'বালু দা ২ (Baloo Da 2 - স্পষ্ট ও আকর্ষণীয়)',
    css: "'Baloo Da 2', sans-serif",
  },
  anek: {
    label: 'অনেক বাংলা (Anek Bangla - আধুনিক)',
    css: "'Anek Bangla', sans-serif",
  },
  notosans: {
    label: 'নোতো সান্স (Noto Sans Bengali)',
    css: "'Noto Sans Bengali', sans-serif",
  },
  noto_sans: {
    label: 'নোতো সান্স (Noto Sans Bengali)',
    css: "'Noto Sans Bengali', sans-serif",
  },
  tiro: {
    label: 'তিরো বাংলা (Tiro Bangla - ঐতিহ্যবাহী)',
    css: "'Tiro Bangla', serif",
  },
  sans: {
    label: 'Plus Jakarta Sans (English)',
    css: "'Plus Jakarta Sans', sans-serif",
  },
  inter: {
    label: 'Inter (English)',
    css: "'Inter', sans-serif",
  },
};

/**
 * Robust Font CSS Resolver with smart fuzzy fallback
 */
export function resolveFontCss(fontKey?: string): string {
  if (!fontKey) return "'Hind Siliguri', 'Anek Bangla', 'Noto Sans Bengali', 'Plus Jakarta Sans', sans-serif";
  const cleanKey = fontKey.toLowerCase().replace(/[-_ ]/g, '');
  if (cleanKey.includes('hind')) return "'Hind Siliguri', 'Anek Bangla', 'Plus Jakarta Sans', sans-serif";
  if (cleanKey.includes('baloo')) return "'Baloo Da 2', sans-serif";
  if (cleanKey.includes('anek')) return "'Anek Bangla', sans-serif";
  if (cleanKey.includes('serif') || cleanKey.includes('notoserif')) return "'Noto Serif Bengali', 'Lora', serif";
  if (cleanKey.includes('tiro')) return "'Tiro Bangla', serif";
  if (cleanKey.includes('notosans')) return "'Noto Sans Bengali', sans-serif";
  if (cleanKey.includes('inter')) return "'Inter', sans-serif";
  if (cleanKey.includes('sans')) return "'Plus Jakarta Sans', sans-serif";
  return FONT_CONFIG_MAP[fontKey]?.css || "'Hind Siliguri', 'Anek Bangla', sans-serif";
}

/**
 * Returns the primary clean font family name suitable for document.fonts.load
 */
export function getPrimaryFontName(fontKey?: string): string {
  if (!fontKey) return 'Hind Siliguri';
  const cleanKey = fontKey.toLowerCase().replace(/[-_ ]/g, '');
  if (cleanKey.includes('hind')) return 'Hind Siliguri';
  if (cleanKey.includes('baloo')) return 'Baloo Da 2';
  if (cleanKey.includes('anek')) return 'Anek Bangla';
  if (cleanKey.includes('serif') || cleanKey.includes('notoserif')) return 'Noto Serif Bengali';
  if (cleanKey.includes('tiro')) return 'Tiro Bangla';
  if (cleanKey.includes('notosans')) return 'Noto Sans Bengali';
  if (cleanKey.includes('inter')) return 'Inter';
  if (cleanKey.includes('sans')) return 'Plus Jakarta Sans';
  return 'Hind Siliguri';
}

// Internal types for page partitioning
interface PageItemSectionHeader {
  type: 'section_header';
  section: Section;
  marksFormula: string;
  heightCost: number;
}

interface PageItemQuestion {
  type: 'question';
  question: Question;
  globalNum: string;
  sectionId: string;
  heightCost: number;
}

type PageItem = PageItemSectionHeader | PageItemQuestion;

interface PageData {
  pageNumber: number;
  items: PageItem[];
  leftColumnItems?: PageItem[];
  rightColumnItems?: PageItem[];
  leftLogicalPageNum?: number;
  rightLogicalPageNum?: number;
}

export interface RenderGroup {
  type: 'section_header' | 'single_question' | 'inline_row';
  headerItem?: PageItemSectionHeader;
  questionItem?: PageItemQuestion;
  inlineItems?: PageItemQuestion[];
}

/**
 * Returns true ONLY for genuine standalone 1-2 word vocabulary/grammar items
 * (e.g. "গাছ", "বন", "সুখ", "পতাকা") that belong side-by-side on a single line.
 * Full questions or sentences (with '?', '।', '!', blanks, >2 words, or >14 chars)
 * must ALWAYS stack vertically one below another.
 */
function isStandaloneShortWord(q: Question): boolean {
  const raw = (q.text || '').trim();
  if (!raw) return false;
  if (q.options && q.options.length > 0) return false;
  if (q.imageUrl) return false;
  if (raw.includes('\n')) return false;
  if (/[?？।!]|_{2,}|\.{3,}/.test(raw)) return false;
  if (raw.length > 14) return false;
  const wordCount = raw.split(/\s+/).filter(Boolean).length;
  if (wordCount > 2) return false;
  return true;
}

/**
 * Intelligent question grouping helper:
 * Combines 2 or more consecutive short vocabulary/grammar questions (e.g. গাছ, বন, সুখ)
 * ONLY when all questions in that section are standalone short words.
 * Normal one-sentence questions (e.g. (ক), (খ), (গ)...) always render stacked vertically.
 */
export function groupItemsForRender(items: PageItem[]): RenderGroup[] {
  const groups: RenderGroup[] = [];

  // Track which sections consist strictly of standalone vocabulary/grammar words
  const sectionInlineEligibility = new Map<string, boolean>();
  for (const it of items) {
    if (it.type !== 'question') continue;
    const prev = sectionInlineEligibility.get(it.sectionId);
    const eligible = isStandaloneShortWord(it.question);
    sectionInlineEligibility.set(it.sectionId, prev === undefined ? eligible : prev && eligible);
  }

  let i = 0;

  while (i < items.length) {
    const item = items[i];

    if (item.type === 'section_header') {
      groups.push({ type: 'section_header', headerItem: item });
      i++;
      continue;
    }

    const canInlineSection = sectionInlineEligibility.get(item.sectionId) === true;

    if (canInlineSection && isStandaloneShortWord(item.question)) {
      const inlineList: PageItemQuestion[] = [item];
      let j = i + 1;
      while (j < items.length) {
        const next = items[j];
        if (next.type !== 'question' || next.sectionId !== item.sectionId) {
          break;
        }
        if (!isStandaloneShortWord(next.question)) break;
        inlineList.push(next);
        j++;
      }

      if (inlineList.length > 1) {
        groups.push({ type: 'inline_row', inlineItems: inlineList });
        i = j;
        continue;
      }
    }

    groups.push({ type: 'single_question', questionItem: item });
    i++;
  }

  return groups;
}

export const PaperPreviewSheet: React.FC<PaperPreviewSheetProps> = ({
  paper: externalPaper,
  containerId = 'question-paper-render-target',
  isWatermarkUnlocked = false,
  onUpdateSettings,
  onUpdatePaper,
}) => {
  const [localPaper, setLocalPaper] = useState<QuestionPaper>(externalPaper);

  useEffect(() => {
    setLocalPaper(externalPaper);
  }, [externalPaper]);

  const paper = localPaper;

  const {
    schoolProfile,
    instructions,
    sections,
    questionsMap,
    settings,
  } = paper;

  const isBn = settings.language === 'bn';

  // Dedicated horizontal scroll viewport ref so wide Landscape/Booklet sheets can scroll cleanly to both Page 2/4 (left) and Page 1/3 (right) on mobile
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const [previewScrollSide, setPreviewScrollSide] = useState<'left' | 'center' | 'right'>('left');

  const scrollPreviewTo = (side: 'left' | 'center' | 'right') => {
    const el = previewScrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetLeft = side === 'left' ? 0 : side === 'right' ? maxScroll : Math.round(maxScroll / 2);
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setPreviewScrollSide(side);
  };

  const handlePreviewHorizontalScroll = () => {
    const el = previewScrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 10) return;
    const ratio = el.scrollLeft / maxScroll;
    if (ratio < 0.3) setPreviewScrollSide('left');
    else if (ratio > 0.7) setPreviewScrollSide('right');
    else setPreviewScrollSide('center');
  };

  // State for Interactive Header Editing Modal
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false);
  const [headerForm, setHeaderForm] = useState<{
    schoolName: string;
    examName: string;
    classLevel: string;
    subject: string;
    duration: string;
    fullMarks: number;
    instructionsText: string;
    address: string;
    headerFormat: HeaderFormatType;
    bannerColorMode: 'bw' | 'color';
  }>({
    schoolName: '',
    examName: '',
    classLevel: '',
    subject: '',
    duration: '',
    fullMarks: 50,
    instructionsText: '',
    address: '',
    headerFormat: 'header_1_floral',
    bannerColorMode: 'bw',
  });

  const handleOpenHeaderModal = () => {
    let currentFormat = (settings.headerFormat || schoolProfile?.headerFormat || 'header_1_floral') as HeaderFormatType;
    if (currentFormat === 'royal_banner' || currentFormat === 'royal_banner_bw' || currentFormat === 'classic') {
      currentFormat = 'header_1_floral';
    }
    setHeaderForm({
      schoolName: schoolProfile?.schoolName || 'LEKHAPORA GIRLS SCHOOL',
      examName: paper.examName || '',
      classLevel: paper.classLevel?.replace(/^[-–—\s:]+/, '').replace(/^Class\s*[-–—:]*\s*/i, '').trim() || '',
      subject: paper.subject || '',
      duration: paper.duration || '',
      fullMarks: paper.fullMarks || 15,
      instructionsText:
        instructions && instructions.length > 0
          ? instructions[0]
          : (isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in right margin indicate marks.'),
      address: schoolProfile?.address || 'Hijaltala,Dhuliyan,Msd',
      headerFormat: currentFormat,
      bannerColorMode: (settings.bannerColorMode || schoolProfile?.bannerColorMode || 'bw') as 'bw' | 'color',
    });
    setIsHeaderModalOpen(true);
  };

  const handleSaveHeaderModal = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updatedProfile: SchoolProfile = {
      ...schoolProfile,
      schoolName: headerForm.schoolName.trim() || schoolProfile?.schoolName || 'LEKHAPORA GIRLS SCHOOL',
      address: headerForm.address.trim(),
      headerFormat: headerForm.headerFormat,
      bannerColorMode: headerForm.bannerColorMode,
    };

    try {
      saveSchoolProfile(updatedProfile);
    } catch (err) {
      // storage safe
    }

    const updatedInstr = headerForm.instructionsText.trim()
      ? [headerForm.instructionsText.trim(), ...(instructions || []).slice(1)]
      : instructions;

    const updatedSettings: PaperSettings = {
      ...settings,
      headerFormat: headerForm.headerFormat,
      bannerColorMode: headerForm.bannerColorMode,
    };

    const updatedPaper: QuestionPaper = {
      ...paper,
      examName: headerForm.examName.trim() || paper.examName,
      classLevel: headerForm.classLevel.trim() || paper.classLevel,
      subject: headerForm.subject.trim() || paper.subject,
      duration: headerForm.duration.trim() || paper.duration,
      fullMarks: Number(headerForm.fullMarks) || paper.fullMarks,
      instructions: updatedInstr,
      schoolProfile: updatedProfile,
      settings: updatedSettings,
      title: `${headerForm.classLevel.trim() || paper.classLevel} - ${headerForm.subject.trim() || paper.subject} - ${headerForm.examName.trim() || paper.examName}`,
      updatedAt: Date.now(),
    };

    setLocalPaper(updatedPaper);
    setIsHeaderModalOpen(false);

    if (onUpdatePaper) {
      onUpdatePaper(updatedPaper);
    }
    if (onUpdateSettings) {
      onUpdateSettings(updatedSettings);
    }
  };

  const [layoutMode, setLayoutMode] = useState<'auto' | 'single' | 'two' | 'custom'>(() => {
    return (
      settings.customPage1QuestionCount ||
      settings.customPage2QuestionCount ||
      settings.customPage3QuestionCount
    )
      ? 'custom'
      : 'auto';
  });
  const [customPage1Count, setCustomPage1Count] = useState<number>(() => {
    return settings.customPage1QuestionCount || 0;
  });
  const [customPage2Count, setCustomPage2Count] = useState<number>(() => {
    return settings.customPage2QuestionCount || 0;
  });
  const [customPage3Count, setCustomPage3Count] = useState<number>(() => {
    return settings.customPage3QuestionCount || 0;
  });

  useEffect(() => {
    const hasAnyCustom =
      (settings.customPage1QuestionCount && settings.customPage1QuestionCount > 0) ||
      (settings.customPage2QuestionCount && settings.customPage2QuestionCount > 0) ||
      (settings.customPage3QuestionCount && settings.customPage3QuestionCount > 0);

    if (settings.customPage1QuestionCount && settings.customPage1QuestionCount > 0) {
      setCustomPage1Count(settings.customPage1QuestionCount);
    } else {
      setCustomPage1Count(0);
    }

    if (settings.customPage2QuestionCount && settings.customPage2QuestionCount > 0) {
      setCustomPage2Count(settings.customPage2QuestionCount);
    } else {
      setCustomPage2Count(0);
    }

    if (settings.customPage3QuestionCount && settings.customPage3QuestionCount > 0) {
      setCustomPage3Count(settings.customPage3QuestionCount);
    } else {
      setCustomPage3Count(0);
    }

    if (hasAnyCustom) {
      setLayoutMode('custom');
    } else {
      setLayoutMode((prev) => (prev === 'custom' ? 'auto' : prev));
    }
  }, [
    settings.customPage1QuestionCount,
    settings.customPage2QuestionCount,
    settings.customPage3QuestionCount,
  ]);

  // Internal font override state for instant preview switching
  const [currentFont, setCurrentFont] = useState<string>(() => {
    return settings.fontFamily || 'hind';
  });

  useEffect(() => {
    if (settings.fontFamily) {
      setCurrentFont(settings.fontFamily);
    }
  }, [settings.fontFamily]);

  // High-contrast, crystal-clear font size styling calibrated for crisp, professional printing
  const fontSizeClass = {
    sm: 'text-[13px] leading-snug',
    md: 'text-[15px] leading-normal',
    lg: 'text-[16.5px] leading-normal',
    xl: 'text-[18px] leading-relaxed',
  }[settings.fontSize || 'md'];

  const qTextSize = {
    sm: 'text-[13px] leading-snug font-medium text-black',
    md: 'text-[15px] leading-normal font-medium text-black',
    lg: 'text-[16.5px] leading-normal font-semibold text-black',
    xl: 'text-[18px] leading-relaxed font-bold text-black',
  }[settings.fontSize || 'md'];

  const optTextSize = {
    sm: 'text-[12.5px] text-black',
    md: 'text-[14px] text-black',
    lg: 'text-[15.5px] text-black',
    xl: 'text-[17px] text-black',
  }[settings.fontSize || 'md'];

  const numTextSize = {
    sm: 'text-[13px] font-bold text-black',
    md: 'text-[15px] font-bold text-black',
    lg: 'text-[16.5px] font-bold text-black',
    xl: 'text-[18px] font-black text-black',
  }[settings.fontSize || 'md'];

  // Resolve exact font CSS string with robust fallback
  const activeFontCss = resolveFontCss(currentFont);

  // School Crest / Logo: ONLY display if user explicitly turned on logo AND actually uploaded one
  const hasUserLogo = Boolean(schoolProfile.logoBase64);
  const showLogo = settings.showLogo === true && hasUserLogo;
  const activeLogo = showLogo ? schoolProfile.logoBase64 : '';
  const showCutLine = settings.showCutLine !== false;
  const showCutScissors = settings.showCutScissors === true;
  const [showInPaperSplitButtons, setShowInPaperSplitButtons] = useState<boolean>(true);

  // Real question height estimation calibrated to true DOM metrics
  const isLandscape = settings.orientation === 'landscape';
  const landscapeMode = settings.landscapeMode || 'continuous';
  const isDuplicate = isLandscape && landscapeMode === 'duplicate';
  const isBooklet = isLandscape && landscapeMode === 'booklet';

  const estimateQuestionHeight = (q: Question): number => {
    const textLen = (q.text || '').length;
    // Calibrated for accurate A4 DOM column rendering with generous academic spacing
    const fontMultiplier =
      settings.fontSize === 'sm' ? 0.90 :
      settings.fontSize === 'lg' ? 1.15 :
      settings.fontSize === 'xl' ? 1.25 : 1.0;

    // Fast path: standalone 1-2 word vocabulary/grammar terms without options or diagrams
    if (isStandaloneShortWord(q)) {
      return Math.round(11 * fontMultiplier);
    }

    // In Landscape duplicate / continuous column (inner text width ~490px),
    // 1 line of Bengali text accommodates ~46 chars.
    // In Portrait single col: ~70 chars. Two-col: ~36 chars.
    const baseCharsPerLine = isLandscape
      ? (isDuplicate ? 46 : 48)
      : settings.twoColumnLayout
      ? 36
      : 70;
    const lineCharCapacity = Math.max(18, Math.round(baseCharsPerLine / (fontMultiplier >= 1 ? fontMultiplier * 0.95 : fontMultiplier)));
    const lines = Math.max(1, Math.ceil(textLen / lineCharCapacity));

    // Base height for question text in DOM with padding & inter-item gap:
    // 1 line: ~32px (font 12-13px + 19px line height + 7px padding + 6px gap)
    // Additional lines: ~19px each
    let base = Math.round((32 * fontMultiplier) + ((lines - 1) * (19 * fontMultiplier)));

    if (q.type === 'mcq' && q.options && q.options.length > 0) {
      const isInlineOpts =
        q.optionsLayout === 'inline' ||
        (!q.optionsLayout && settings.mcqOptionsLayout === 'inline');
      const totalOptsLen = q.options.reduce((s, o) => s + (o || '').length, 0);
      const maxOptLen = Math.max(...q.options.map((o) => (o || '').length));
      if (isInlineOpts) {
        // Options sit beside the question on the same line; only add height if combined text + options wraps
        const combinedLen = textLen + totalOptsLen + q.options.length * 5;
        const combinedLines = Math.max(1, Math.ceil(combinedLen / lineCharCapacity));
        const extraLines = Math.max(0, combinedLines - lines);
        base += Math.round(extraLines * 19 * fontMultiplier);
      } else if (totalOptsLen <= 30 && maxOptLen <= 8) {
        // Fits in 1 single horizontal row: ~26px
        base += Math.round(26 * fontMultiplier);
      } else if (totalOptsLen <= 70 && maxOptLen <= 22) {
        // 2 horizontal rows (typical for Bengali MCQs): ~50px
        base += Math.round(50 * fontMultiplier);
      } else {
        // 4 stacked rows (long options/sentences): ~96px
        base += Math.round(96 * fontMultiplier);
      }
    } else if (q.type === 'long') {
      base += 12;
    }

    // Account for newlines / multi-part sub-questions (e.g. (i), (ii))
    if (q.text && q.text.includes('\n')) {
      const extraNewlines = q.text.split('\n').filter((l) => l.trim().length > 0).length - 1;
      if (extraNewlines > 0) {
        base += Math.round(extraNewlines * 20 * fontMultiplier);
      }
    }

    // Account for math fractions / square roots / equations in question text
    if (q.text && (q.text.includes('/') || q.text.includes('\\frac') || q.text.includes('^') || q.text.includes('√') || q.text.includes('\\sqrt'))) {
      base += 8;
    }

    // Account for tables in questions
    if (q.text && q.text.includes('|') && q.text.includes('\n')) {
      const tableLines = q.text.split('\n').filter((l) => l.trim().startsWith('|') && l.trim().endsWith('|')).length;
      base += Math.max(1, tableLines) * 22 + 16;
    }

    // Account for diagrams in questions
    if (q.imageUrl) {
      base += 105;
    }

    return Math.max(26, Math.round(base));
  };

  // Build sequential list of all renderable items across sections
  const allItems: PageItem[] = [];
  let globalCounter = 0;

  const numberingFormat = settings.numberingFormat || 'sub_numbers';
  const numLang = settings.numberingLanguage || (isBn ? 'bn' : 'en');
  const isNumBn = numLang === 'bn';
  const subStyle = settings.subNumberingStyle || (isNumBn ? 'bengali' : 'alpha');

  sections.forEach((section, secIdx) => {
    const secQuestions = section.questionIds
      .map((id) => questionsMap[id])
      .filter((q): q is Question => Boolean(q));

    if (secQuestions.length === 0) return;

    const marksFormula = getSectionMarksFormula(secQuestions, isNumBn, section);
    const showInstr = shouldShowSectionInstructions(section.title, section.instructions);
    const headerCost = Math.round((28 + (showInstr ? 18 : 0)) * (settings.fontSize === 'sm' ? 0.85 : 1.0));

    allItems.push({
      type: 'section_header',
      section,
      marksFormula,
      heightCost: headerCost,
    });

    secQuestions.forEach((q, qIdx) => {
      globalCounter++;
      const currentNum = formatQuestionNumber(
        secIdx,
        qIdx,
        globalCounter,
        numberingFormat,
        subStyle,
        isBn,
        numLang
      );
      // Clean OCR boilerplate (e.g. 'গাছ এর পদ পরিবর্তন করো' -> 'গাছ')
      const cleanedText = cleanQuestionDisplayText(q.text, section.title);
      const displayQ: Question = cleanedText !== q.text ? { ...q, text: cleanedText } : q;
      const qCost = estimateQuestionHeight(displayQ);

      allItems.push({
        type: 'question',
        question: displayQ,
        globalNum: currentNum,
        sectionId: section.id,
        heightCost: qCost,
      });
    });
  });

  // Capacities calibrated for exact printable frame heights without any text clipping
  // Inner box height is 734px (794px sheet - 32px sheet padding - 4px border - 24px box padding)
  // Minus column footer: 734 - 24 = 710px.
  // Safety headroom buffer of 25px: max clean column capacity = 685px.
  let landscapePage1HeaderCost = 105;
  if (showLogo && activeLogo) landscapePage1HeaderCost += 42;
  if (schoolProfile.address) landscapePage1HeaderCost += 16;
  if (settings.showStudentInfo) landscapePage1HeaderCost += 22;
  if (instructions && instructions.length > 0) landscapePage1HeaderCost += 18;

  // Real available height on Page 1 Left (has School Header):
  const LANDSCAPE_COL_PAGE1_CAP = Math.max(290, 635 - landscapePage1HeaderCost);
  // Real available height on Page 1 Right (Continuous mode, NO school header):
  const LANDSCAPE_PAGE1_RIGHT_CAP = 645;
  // Subsequent pages have compact header (~32px): 645px safe headroom
  const LANDSCAPE_COL_PAGE_SUB_CAP = 645;

  let portraitPage1HeaderCost = 125;
  if (showLogo && activeLogo) portraitPage1HeaderCost += 45;
  if (schoolProfile.address) portraitPage1HeaderCost += 18;
  if (instructions && instructions.length > 0) portraitPage1HeaderCost += 20;

  const portraitSingleColPage1Cap = Math.max(480, 960 - portraitPage1HeaderCost);
  const portraitSingleColSubCap = 965;

  const PORTRAIT_PAGE1_CAP = settings.twoColumnLayout ? Math.round(portraitSingleColPage1Cap * 1.80) : portraitSingleColPage1Cap;
  const PORTRAIT_SUB_CAP = settings.twoColumnLayout ? Math.round(portraitSingleColSubCap * 1.80) : portraitSingleColSubCap;

  const totalCost = allItems.reduce((s, it) => s + it.heightCost, 0);
  const questionCount = allItems.filter((it) => it.type === 'question').length;

  const targetPage1Count =
    layoutMode === 'custom' && customPage1Count > 0
      ? Math.min(questionCount, Math.max(1, customPage1Count))
      : 0;

  const targetPage2Count =
    layoutMode === 'custom' && customPage2Count > 0 && targetPage1Count > 0
      ? Math.min(Math.max(0, questionCount - targetPage1Count), Math.max(1, customPage2Count))
      : 0;

  const targetPage3Count =
    layoutMode === 'custom' &&
    customPage3Count > 0 &&
    targetPage1Count > 0 &&
    targetPage2Count > 0
      ? Math.min(
          Math.max(0, questionCount - targetPage1Count - targetPage2Count),
          Math.max(1, customPage3Count)
        )
      : 0;

  let customSplitIdx = allItems.length;
  if (targetPage1Count > 0 && targetPage1Count < questionCount) {
    let qCounter = 0;
    for (let i = 0; i < allItems.length; i++) {
      if (allItems[i].type === 'question') {
        qCounter++;
        if (qCounter === targetPage1Count) {
          customSplitIdx = i + 1;
          break;
        }
      }
    }
  }

  let customSplit2Idx = allItems.length;
  if (targetPage1Count > 0 && targetPage2Count > 0 && targetPage1Count + targetPage2Count < questionCount) {
    let q2Counter = 0;
    for (let i = customSplitIdx; i < allItems.length; i++) {
      if (allItems[i].type === 'question') {
        q2Counter++;
        if (q2Counter === targetPage2Count) {
          customSplit2Idx = i + 1;
          break;
        }
      }
    }
  }

  let customSplit3Idx = allItems.length;
  if (
    targetPage1Count > 0 &&
    targetPage2Count > 0 &&
    targetPage3Count > 0 &&
    targetPage1Count + targetPage2Count + targetPage3Count < questionCount
  ) {
    let q3Counter = 0;
    for (let i = customSplit2Idx; i < allItems.length; i++) {
      if (allItems[i].type === 'question') {
        q3Counter++;
        if (q3Counter === targetPage3Count) {
          customSplit3Idx = i + 1;
          break;
        }
      }
    }
  }

  const isCompactFit =
    layoutMode === 'single' ||
    (layoutMode === 'custom' && targetPage1Count >= 22) ||
    (isDuplicate && (totalCost > 340 || questionCount > 12)) ||
    (!isDuplicate && (totalCost > 580 || questionCount > 18));

  const pages: PageData[] = [];

  if (isLandscape) {
    if (isBooklet) {
      // FOLDABLE A4 LANDSCAPE 4-PAGE BOOKLET PRINTING FORMAT (IMPOSITION):
      // Total 4 logical booklet pages: Page 1, Page 2, Page 3, Page 4.
      // Imposition Layout for Duplex (Both Sides) Printing & Center Folding:
      // - Sheet 1 (Front Side / প্রথম প্রিন্ট শিটের সামনে): Left = Page 4, Right = Page 1 (with Main School Header)
      // - Sheet 2 (Back Side / প্রথম প্রিন্ট শিটের পিছনে):  Left = Page 2, Right = Page 3
      // When folded down the middle, pages read sequentially: Page 1 -> Page 2 -> Page 3 -> Page 4!

      const takeSliceForLogicalPage = (
        pool: PageItem[],
        targetCost: number,
        maxCap: number,
        remainingLogicalPagesAfterThis: number,
        explicitQuestionTarget?: number
      ): PageItem[] => {
        if (pool.length === 0) return [];
        const slice: PageItem[] = [];
        let cost = 0;
        let qTaken = 0;
        const totalPoolQuestions = pool.filter((it) => it.type === 'question').length;
        // Reserve at least 1 question per remaining logical page when automatic distribution is active
        const autoQuestionShare = Math.max(
          1,
          Math.ceil(totalPoolQuestions / (remainingLogicalPagesAfterThis + 1))
        );
        const maxQuestionsAllowedAuto =
          totalPoolQuestions > remainingLogicalPagesAfterThis
            ? Math.min(totalPoolQuestions - remainingLogicalPagesAfterThis, autoQuestionShare)
            : totalPoolQuestions;

        while (pool.length > 0) {
          const item = pool[0];
          let needed = item.heightCost;
          if (item.type === 'section_header' && pool[1]) {
            needed += pool[1].heightCost;
          }

          if (typeof explicitQuestionTarget === 'number' && explicitQuestionTarget > 0) {
            if (item.type === 'question' && qTaken >= explicitQuestionTarget) {
              break;
            }
            if (item.type === 'section_header' && qTaken >= explicitQuestionTarget) {
              break;
            }
          } else {
            if (qTaken >= maxQuestionsAllowedAuto && maxQuestionsAllowedAuto > 0) {
              break;
            }
            if (slice.length > 0 && qTaken > 0 && cost + needed > Math.min(maxCap, targetCost)) {
              break;
            }
          }

          const shifted = pool.shift()!;
          slice.push(shifted);
          cost += shifted.heightCost;
          if (shifted.type === 'question') {
            qTaken++;
          }
        }

        // Never leave a trailing orphan section_header without its first question
        while (slice.length > 0 && slice[slice.length - 1].type === 'section_header') {
          pool.unshift(slice.pop()!);
        }

        return slice;
      };

      const remainingPool = [...allItems];
      const p1Explicit = targetPage1Count > 0 ? targetPage1Count : undefined;
      const p2Explicit = targetPage2Count > 0 ? targetPage2Count : undefined;
      const p3Explicit = targetPage3Count > 0 ? targetPage3Count : undefined;

      // Logical Page 1 has the full School & Exam Header Banner, so it takes ~22% of total height (up to LANDSCAPE_COL_PAGE1_CAP)
      const p1TargetCost = Math.min(LANDSCAPE_COL_PAGE1_CAP, Math.max(45, Math.round(totalCost * 0.22)));
      const bookletPage1 = takeSliceForLogicalPage(
        remainingPool,
        p1TargetCost,
        LANDSCAPE_COL_PAGE1_CAP,
        3,
        p1Explicit
      );

      const remAfterP1Cost = remainingPool.reduce((s, it) => s + it.heightCost, 0);
      const p2TargetCost = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(45, Math.round(remAfterP1Cost * 0.35)));
      const bookletPage2 = takeSliceForLogicalPage(
        remainingPool,
        p2TargetCost,
        LANDSCAPE_COL_PAGE_SUB_CAP,
        2,
        p2Explicit
      );

      const remAfterP2Cost = remainingPool.reduce((s, it) => s + it.heightCost, 0);
      const p3TargetCost = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(45, Math.round(remAfterP2Cost * 0.52)));
      const bookletPage3 = takeSliceForLogicalPage(
        remainingPool,
        p3TargetCost,
        LANDSCAPE_COL_PAGE_SUB_CAP,
        1,
        p3Explicit
      );

      // Logical Page 4 receives all remaining items
      const bookletPage4 = [...remainingPool];

      // SHEET 1 (Front Side / প্রথম প্রিন্ট শিটের সামনে): Left = Page 4, Right = Page 1
      pages.push({
        pageNumber: 1,
        items: [...bookletPage1, ...bookletPage4],
        leftColumnItems: bookletPage4,
        rightColumnItems: bookletPage1,
        leftLogicalPageNum: 4,
        rightLogicalPageNum: 1,
      });

      // SHEET 2 (Back Side / প্রথম প্রিন্ট শিটের পিছনে - Duplex): Left = Page 2, Right = Page 3
      pages.push({
        pageNumber: 2,
        items: [...bookletPage2, ...bookletPage3],
        leftColumnItems: bookletPage2,
        rightColumnItems: bookletPage3,
        leftLogicalPageNum: 2,
        rightLogicalPageNum: 3,
      });
    } else if (isDuplicate) {
      // DUPLICATE 2-UP MODE: Two identical copies on each page
      if (targetPage1Count > 0) {
        if (targetPage1Count >= questionCount) {
          // Fit all questions onto Page 1 in Duplicate mode
          pages.push({
            pageNumber: 1,
            items: allItems,
            leftColumnItems: [...allItems],
            rightColumnItems: [...allItems],
          });
        } else {
          // User custom question count for Page 1 in Duplicate mode
          const p1Items = allItems.slice(0, customSplitIdx);
          pages.push({
            pageNumber: 1,
            items: p1Items,
            leftColumnItems: [...p1Items],
            rightColumnItems: [...p1Items],
          });

          if (targetPage2Count > 0) {
            const p2Items = allItems.slice(customSplitIdx, customSplit2Idx);
            if (p2Items.length > 0) {
              pages.push({
                pageNumber: 2,
                items: p2Items,
                leftColumnItems: [...p2Items],
                rightColumnItems: [...p2Items],
              });
            }

            if (customSplit2Idx < allItems.length) {
              if (targetPage3Count > 0) {
                const p3Items = allItems.slice(customSplit2Idx, customSplit3Idx);
                if (p3Items.length > 0) {
                  pages.push({
                    pageNumber: 3,
                    items: p3Items,
                    leftColumnItems: [...p3Items],
                    rightColumnItems: [...p3Items],
                  });
                }
                const p4Items = allItems.slice(customSplit3Idx);
                if (p4Items.length > 0) {
                  pages.push({
                    pageNumber: 4,
                    items: p4Items,
                    leftColumnItems: [...p4Items],
                    rightColumnItems: [...p4Items],
                  });
                }
              } else {
                let remaining = allItems.slice(customSplit2Idx);
                let pNum = 3;
                while (remaining.length > 0) {
                  const capacity = LANDSCAPE_COL_PAGE_SUB_CAP;
                  const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
                  const remQuestions = remaining.filter((it) => it.type === 'question').length;
                  const effectiveCap = remQuestions <= 2 && remTotalCost <= capacity + 55 ? remTotalCost : capacity;
                  let subItems: PageItem[] = [];
                  let subHeight = 0;
                  while (remaining.length > 0) {
                    const item = remaining[0];
                    let needed = item.heightCost;
                    if (item.type === 'section_header' && remaining[1]) {
                      needed += remaining[1].heightCost;
                    }
                    if (subItems.length > 0 && subHeight + needed > effectiveCap) {
                      break;
                    }
                    subItems.push(remaining.shift()!);
                    subHeight += item.heightCost;
                  }
                  pages.push({
                    pageNumber: pNum,
                    items: subItems,
                    leftColumnItems: [...subItems],
                    rightColumnItems: [...subItems],
                  });
                  pNum++;
                }
              }
            }
          } else {
            const p2Remainder = allItems.slice(customSplitIdx);
            let remaining = [...p2Remainder];
            let pNum = 2;
            while (remaining.length > 0) {
              const capacity = LANDSCAPE_COL_PAGE_SUB_CAP;
              const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
              let subItems: PageItem[] = [];
              let subHeight = 0;
              while (remaining.length > 0) {
                const item = remaining[0];
                let needed = item.heightCost;
                if (item.type === 'section_header' && remaining[1]) {
                  needed += remaining[1].heightCost;
                }
                const remQAfter = remaining.filter((it) => it.type === 'question').length;
                const allowTailGrace = remQAfter <= 1 && remTotalCost <= capacity + 55;
                if (subItems.length > 0 && !allowTailGrace && subHeight + needed > capacity) {
                  break;
                }
                subItems.push(remaining.shift()!);
                subHeight += item.heightCost;
              }
              pages.push({
                pageNumber: pNum,
                items: subItems,
                leftColumnItems: [...subItems],
                rightColumnItems: [...subItems],
              });
              pNum++;
            }
          }
        }
      } else {
        const isShortExamDup = questionCount <= 14 && (paper.fullMarks <= 25 || totalCost <= (LANDSCAPE_COL_PAGE1_CAP * 1.25));
        const canFitSingle = totalCost <= (LANDSCAPE_COL_PAGE1_CAP - 15) || isShortExamDup;
        const shouldForceSingle =
          layoutMode === 'single' || (layoutMode === 'auto' && canFitSingle);

        if (shouldForceSingle) {
          pages.push({
            pageNumber: 1,
            items: allItems,
            leftColumnItems: allItems,
            rightColumnItems: allItems,
          });
        } else if (layoutMode === 'two') {
          // Balanced 2-page division: divide smoothly between Page 1 and Page 2
          // Page 1 is filled up to safe limit (~50-52% of content), remaining goes to Page 2
          const targetPage1Cost = Math.min(LANDSCAPE_COL_PAGE1_CAP - 30, Math.max(120, Math.round(totalCost * 0.52)));
          let page1Items: PageItem[] = [];
          let page1Cost = 0;
          let splitIdx = 0;

          for (let i = 0; i < allItems.length; i++) {
            const item = allItems[i];
            let needed = item.heightCost;
            if (item.type === 'section_header' && allItems[i + 1]) {
              needed += allItems[i + 1].heightCost;
            }
            if (page1Items.length > 0 && page1Cost + needed > targetPage1Cost) {
              splitIdx = i;
              break;
            }
            page1Items.push(item);
            page1Cost += item.heightCost;
            splitIdx = i + 1;
          }

          const page2Items = allItems.slice(splitIdx);
          pages.push({
            pageNumber: 1,
            items: page1Items,
            leftColumnItems: [...page1Items],
            rightColumnItems: [...page1Items],
          });
          if (page2Items.length > 0) {
            pages.push({
              pageNumber: 2,
              items: page2Items,
              leftColumnItems: [...page2Items],
              rightColumnItems: [...page2Items],
            });
          }
        } else {
          // Auto multi-page mode:
          // Pack items into Page 1 until capacity is reached, then STRICTLY spill remainder to Page 2, Page 3...
          // Every single item is sequentially consumed with remaining.shift(), so NO QUESTION CAN EVER BE DROPPED!
          let remaining = [...allItems];
          let currentPageNum = 1;

          while (remaining.length > 0) {
            const capacity = currentPageNum === 1 ? LANDSCAPE_COL_PAGE1_CAP : LANDSCAPE_COL_PAGE_SUB_CAP;
            const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
            let pageItems: PageItem[] = [];
            let currentHeight = 0;

            while (remaining.length > 0) {
              const item = remaining[0];
              let needed = item.heightCost;
              if (item.type === 'section_header' && remaining[1]) {
                needed += remaining[1].heightCost;
              }
              const remQAfter = remaining.filter((it) => it.type === 'question').length;
              const allowTailGrace = currentPageNum >= 2 && remQAfter <= 1 && remTotalCost <= capacity + 55;
              if (pageItems.length > 0 && !allowTailGrace && currentHeight + needed > capacity) {
                break;
              }
              pageItems.push(remaining.shift()!);
              currentHeight += item.heightCost;
            }

            pages.push({
              pageNumber: currentPageNum,
              items: pageItems,
              leftColumnItems: [...pageItems],
              rightColumnItems: [...pageItems],
            });
            currentPageNum++;
          }
        }
      }
    } else {
      // CONTINUOUS 2-COLUMN MODE (SINGLE UNIFIED QUESTION PAPER):
      // Content flows from Page 1 Left -> Page 1 Right -> Page 2 Left -> Page 2 Right...
      if (targetPage1Count > 0) {
        if (targetPage1Count >= questionCount) {
          // Fit all questions onto 1 single Landscape page, distributed evenly
          const targetLeft = Math.min(LANDSCAPE_COL_PAGE1_CAP, Math.max(100, Math.round(totalCost * 0.44)));
          const leftItems: PageItem[] = [];
          let leftCost = 0;
          let splitIdx = 0;

          for (let i = 0; i < allItems.length; i++) {
            const item = allItems[i];
            let needed = item.heightCost;
            if (item.type === 'section_header' && allItems[i + 1]) {
              needed += allItems[i + 1].heightCost;
            }
            if (leftItems.length > 0 && leftCost + needed > targetLeft) {
              const isFinishingSection = i < allItems.length - 1 && allItems[i + 1].type === 'section_header';
              if (isFinishingSection && leftCost + needed <= LANDSCAPE_COL_PAGE1_CAP) {
                leftItems.push(item);
                leftCost += item.heightCost;
                splitIdx = i + 1;
              }
              break;
            }
            leftItems.push(item);
            leftCost += item.heightCost;
            splitIdx = i + 1;
          }

          const rightItems = allItems.slice(splitIdx);
          pages.push({
            pageNumber: 1,
            items: allItems,
            leftColumnItems: leftItems,
            rightColumnItems: rightItems,
          });
        } else {
          // User custom question count for Page 1 in Continuous mode
          const p1AllItems = allItems.slice(0, customSplitIdx);
          const p2Remainder = allItems.slice(customSplitIdx);

          // Distribute Page 1 items between Left and Right columns
          const p1Cost = p1AllItems.reduce((s, it) => s + it.heightCost, 0);
          const minLeftRequired = Math.max(0, p1Cost - (LANDSCAPE_PAGE1_RIGHT_CAP - 30));
          const targetRatio = p1AllItems.length <= 16 ? 0.48 : 0.43;
          const p1TargetLeft = Math.min(
            LANDSCAPE_COL_PAGE1_CAP,
            Math.max(minLeftRequired, Math.max(60, Math.round(p1Cost * targetRatio)))
          );
          const p1Left: PageItem[] = [];
          let p1LeftCost = 0;
          let p1SubIdx = 0;
          for (let i = 0; i < p1AllItems.length; i++) {
            const it = p1AllItems[i];
            let needed = it.heightCost;
            if (it.type === 'section_header' && p1AllItems[i + 1]) {
              needed += p1AllItems[i + 1].heightCost;
            }
            if (p1Left.length > 0 && p1LeftCost + needed > p1TargetLeft) {
              p1SubIdx = i;
              break;
            }
            p1Left.push(it);
            p1LeftCost += it.heightCost;
            p1SubIdx = i + 1;
          }
          const p1Right = p1AllItems.slice(p1SubIdx);

          pages.push({
            pageNumber: 1,
            items: p1AllItems,
            leftColumnItems: p1Left,
            rightColumnItems: p1Right,
          });

          if (targetPage2Count > 0) {
            const p2AllItems = allItems.slice(customSplitIdx, customSplit2Idx);
            if (p2AllItems.length > 0) {
              const p2Cost = p2AllItems.reduce((s, it) => s + it.heightCost, 0);
              const p2TargetLeft = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(60, Math.round(p2Cost * 0.48)));
              const p2Left: PageItem[] = [];
              let p2LeftCost = 0;
              let p2SubIdx = 0;
              for (let i = 0; i < p2AllItems.length; i++) {
                const it = p2AllItems[i];
                let needed = it.heightCost;
                if (it.type === 'section_header' && p2AllItems[i + 1]) {
                  needed += p2AllItems[i + 1].heightCost;
                }
                if (p2Left.length > 0 && p2LeftCost + needed > p2TargetLeft) {
                  p2SubIdx = i;
                  break;
                }
                p2Left.push(it);
                p2LeftCost += it.heightCost;
                p2SubIdx = i + 1;
              }
              const p2Right = p2AllItems.slice(p2SubIdx);
              pages.push({
                pageNumber: 2,
                items: p2AllItems,
                leftColumnItems: p2Left,
                rightColumnItems: p2Right,
              });
            }

            if (customSplit2Idx < allItems.length) {
              if (targetPage3Count > 0) {
                const p3AllItems = allItems.slice(customSplit2Idx, customSplit3Idx);
                if (p3AllItems.length > 0) {
                  const p3Cost = p3AllItems.reduce((s, it) => s + it.heightCost, 0);
                  const p3TargetLeft = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(60, Math.round(p3Cost * 0.48)));
                  const p3Left: PageItem[] = [];
                  let p3LeftCost = 0;
                  let p3SubIdx = 0;
                  for (let i = 0; i < p3AllItems.length; i++) {
                    const it = p3AllItems[i];
                    let needed = it.heightCost;
                    if (it.type === 'section_header' && p3AllItems[i + 1]) {
                      needed += p3AllItems[i + 1].heightCost;
                    }
                    if (p3Left.length > 0 && p3LeftCost + needed > p3TargetLeft) {
                      p3SubIdx = i;
                      break;
                    }
                    p3Left.push(it);
                    p3LeftCost += it.heightCost;
                    p3SubIdx = i + 1;
                  }
                  const p3Right = p3AllItems.slice(p3SubIdx);
                  pages.push({
                    pageNumber: 3,
                    items: p3AllItems,
                    leftColumnItems: p3Left,
                    rightColumnItems: p3Right,
                  });
                }

                const p4AllItems = allItems.slice(customSplit3Idx);
                if (p4AllItems.length > 0) {
                  const p4Cost = p4AllItems.reduce((s, it) => s + it.heightCost, 0);
                  const p4TargetLeft = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(60, Math.round(p4Cost * 0.48)));
                  const p4Left: PageItem[] = [];
                  let p4LeftCost = 0;
                  let p4SubIdx = 0;
                  for (let i = 0; i < p4AllItems.length; i++) {
                    const it = p4AllItems[i];
                    let needed = it.heightCost;
                    if (it.type === 'section_header' && p4AllItems[i + 1]) {
                      needed += p4AllItems[i + 1].heightCost;
                    }
                    if (p4Left.length > 0 && p4LeftCost + needed > p4TargetLeft) {
                      p4SubIdx = i;
                      break;
                    }
                    p4Left.push(it);
                    p4LeftCost += it.heightCost;
                    p4SubIdx = i + 1;
                  }
                  const p4Right = p4AllItems.slice(p4SubIdx);
                  pages.push({
                    pageNumber: 4,
                    items: p4AllItems,
                    leftColumnItems: p4Left,
                    rightColumnItems: p4Right,
                  });
                }
              } else {
                let remaining = allItems.slice(customSplit2Idx);
                let pNum = 3;
                while (remaining.length > 0) {
                  const leftCap = LANDSCAPE_COL_PAGE_SUB_CAP;
                  const rightCap = LANDSCAPE_COL_PAGE_SUB_CAP;
                  const remCost = remaining.reduce((s, it) => s + it.heightCost, 0);
                  const fitsThisPage = remCost <= (leftCap + rightCap);
                  let targetLeft = leftCap;
                  if (fitsThisPage && remaining.length > 1) {
                    targetLeft = Math.min(leftCap, Math.max(Math.round(remCost * 0.48), 100));
                  }

                  const leftItems: PageItem[] = [];
                  let leftHeight = 0;
                  while (remaining.length > 0) {
                    const it = remaining[0];
                    let needed = it.heightCost;
                    if (it.type === 'section_header' && remaining[1]) {
                      needed += remaining[1].heightCost;
                    }
                    if (leftItems.length > 0 && leftHeight + needed > targetLeft) {
                      break;
                    }
                    leftItems.push(remaining.shift()!);
                    leftHeight += it.heightCost;
                  }

                  const rightItems: PageItem[] = [];
                  let rightHeight = 0;
                  while (remaining.length > 0) {
                    const it = remaining[0];
                    let needed = it.heightCost;
                    if (it.type === 'section_header' && remaining[1]) {
                      needed += remaining[1].heightCost;
                    }
                    const remQAfter = remaining.filter((item) => item.type === 'question').length;
                    const allowTailGrace = remQAfter <= 1 && rightHeight + needed <= rightCap + 55;
                    if (rightItems.length > 0 && !allowTailGrace && rightHeight + needed > rightCap) {
                      break;
                    }
                    rightItems.push(remaining.shift()!);
                    rightHeight += it.heightCost;
                  }

                  pages.push({
                    pageNumber: pNum,
                    items: [...leftItems, ...rightItems],
                    leftColumnItems: leftItems,
                    rightColumnItems: rightItems,
                  });
                  pNum++;
                }
              }
            }
          } else {
            // Distribute remainder across subsequent pages (Page 2, etc.)
            let remaining = [...p2Remainder];
            let pNum = 2;
            while (remaining.length > 0) {
              const leftCap = LANDSCAPE_COL_PAGE_SUB_CAP;
              const rightCap = LANDSCAPE_COL_PAGE_SUB_CAP;

              const remCost = remaining.reduce((s, it) => s + it.heightCost, 0);
              const fitsThisPage = remCost <= (leftCap + rightCap + 55);
              let targetLeft = leftCap;
              if (fitsThisPage && remaining.length > 1) {
                targetLeft = Math.min(leftCap, Math.max(Math.round(remCost * 0.48), 100));
              }

              const leftItems: PageItem[] = [];
              let leftHeight = 0;
              while (remaining.length > 0) {
                const it = remaining[0];
                let needed = it.heightCost;
                if (it.type === 'section_header' && remaining[1]) {
                  needed += remaining[1].heightCost;
                }
                if (leftItems.length > 0 && leftHeight + needed > targetLeft) {
                  break;
                }
                leftItems.push(remaining.shift()!);
                leftHeight += it.heightCost;
              }

              const rightItems: PageItem[] = [];
              let rightHeight = 0;
              while (remaining.length > 0) {
                const it = remaining[0];
                let needed = it.heightCost;
                if (it.type === 'section_header' && remaining[1]) {
                  needed += remaining[1].heightCost;
                }
                const remQAfter = remaining.filter((item) => item.type === 'question').length;
                const allowTailGrace = remQAfter <= 1 && rightHeight + needed <= rightCap + 55;
                if (rightItems.length > 0 && !allowTailGrace && rightHeight + needed > rightCap) {
                  break;
                }
                rightItems.push(remaining.shift()!);
                rightHeight += it.heightCost;
              }

              pages.push({
                pageNumber: pNum,
                items: [...leftItems, ...rightItems],
                leftColumnItems: leftItems,
                rightColumnItems: rightItems,
              });
              pNum++;
            }
          }
        }
    } else {
        const continuousPage1TotalCap = LANDSCAPE_COL_PAGE1_CAP + LANDSCAPE_PAGE1_RIGHT_CAP;
        const isShortExamLandscapeCont = questionCount <= 18 && (paper.fullMarks <= 35 || totalCost <= (continuousPage1TotalCap * 1.35));
        const canFitSingleContinuous = totalCost <= (continuousPage1TotalCap - 25) || isShortExamLandscapeCont;
        const shouldForceSingleContinuous =
          layoutMode === 'single' || (layoutMode === 'auto' && canFitSingleContinuous);

        if (shouldForceSingleContinuous) {
          // Fit all questions onto 1 single Landscape page, distributed evenly
          // Page 1 Left has School Header, so Right column takes slightly more.
          const targetLeft = Math.min(LANDSCAPE_COL_PAGE1_CAP, Math.max(100, Math.round(totalCost * 0.44)));
          const leftItems: PageItem[] = [];
          let leftCost = 0;
          let splitIdx = 0;

          for (let i = 0; i < allItems.length; i++) {
            const item = allItems[i];
            let needed = item.heightCost;
            if (item.type === 'section_header' && allItems[i + 1]) {
              needed += allItems[i + 1].heightCost;
            }
            if (leftItems.length > 0 && leftCost + needed > targetLeft) {
              const isFinishingSection = i < allItems.length - 1 && allItems[i + 1].type === 'section_header';
              if (isFinishingSection && leftCost + needed <= LANDSCAPE_COL_PAGE1_CAP) {
                leftItems.push(item);
                leftCost += item.heightCost;
                splitIdx = i + 1;
              }
              break;
            }
            leftItems.push(item);
            leftCost += item.heightCost;
            splitIdx = i + 1;
          }

          const rightItems = allItems.slice(splitIdx);
          pages.push({
            pageNumber: 1,
            items: allItems,
            leftColumnItems: leftItems,
            rightColumnItems: rightItems,
          });
        } else if (layoutMode === 'two') {
          // 2-page mode: Fill Page 1 cleanly up to safe capacity first (~60-65%)
          // Remaining questions go to Page 2.
          const targetPage1Cost = Math.min(continuousPage1TotalCap - 60, Math.max(180, Math.round(totalCost * 0.62)));
          let page1AllItems: PageItem[] = [];
          let page1Cost = 0;
          let p1SplitIdx = 0;

          for (let i = 0; i < allItems.length; i++) {
            const it = allItems[i];
            let needed = it.heightCost;
            if (it.type === 'section_header' && allItems[i + 1]) {
              needed += allItems[i + 1].heightCost;
            }
            if (page1AllItems.length > 0 && page1Cost + needed > targetPage1Cost) {
              p1SplitIdx = i;
              break;
            }
            page1AllItems.push(it);
            page1Cost += it.heightCost;
            p1SplitIdx = i + 1;
          }

          let page2AllItems = allItems.slice(p1SplitIdx);

          // Distribute Page 1 items between Page 1 Left and Right columns
          const p1TargetLeft = Math.min(LANDSCAPE_COL_PAGE1_CAP, Math.max(80, Math.round(page1Cost * 0.44)));
          const p1Left: PageItem[] = [];
          let p1LeftCost = 0;
          let p1SubIdx = 0;
          for (let i = 0; i < page1AllItems.length; i++) {
            const it = page1AllItems[i];
            if (p1Left.length > 0 && p1LeftCost + it.heightCost > p1TargetLeft) {
              p1SubIdx = i;
              break;
            }
            p1Left.push(it);
            p1LeftCost += it.heightCost;
            p1SubIdx = i + 1;
          }

          // Fill Page 1 Right column strictly up to LANDSCAPE_PAGE1_RIGHT_CAP
          const p1Right: PageItem[] = [];
          let p1RightCost = 0;
          let p1RightSplitIdx = p1SubIdx;
          for (let i = p1SubIdx; i < page1AllItems.length; i++) {
            const it = page1AllItems[i];
            if (p1Right.length > 0 && p1RightCost + it.heightCost > LANDSCAPE_PAGE1_RIGHT_CAP) {
              break;
            }
            p1Right.push(it);
            p1RightCost += it.heightCost;
            p1RightSplitIdx = i + 1;
          }

          // CRUCIAL: Any item from Page 1 that could not fit into Page 1 Right MUST SPILL TO PAGE 2!
          const overflowFromP1 = page1AllItems.slice(p1RightSplitIdx);
          if (overflowFromP1.length > 0) {
            page2AllItems = [...overflowFromP1, ...page2AllItems];
          }

          pages.push({
            pageNumber: 1,
            items: [...p1Left, ...p1Right],
            leftColumnItems: p1Left,
            rightColumnItems: p1Right,
          });

          if (page2AllItems.length > 0) {
            const page2Cost = page2AllItems.reduce((s, it) => s + it.heightCost, 0);
            const p2TargetLeft = Math.min(LANDSCAPE_COL_PAGE_SUB_CAP, Math.max(80, Math.round(page2Cost * 0.50)));
            const p2Left: PageItem[] = [];
            let p2LeftCost = 0;
            let p2SubIdx = 0;
            for (let i = 0; i < page2AllItems.length; i++) {
              const it = page2AllItems[i];
              if (p2Left.length > 0 && p2LeftCost + it.heightCost > p2TargetLeft) {
                p2SubIdx = i;
                break;
              }
              p2Left.push(it);
              p2LeftCost += it.heightCost;
              p2SubIdx = i + 1;
            }
            const p2Right = page2AllItems.slice(p2SubIdx);

            pages.push({
              pageNumber: 2,
              items: page2AllItems,
              leftColumnItems: p2Left,
              rightColumnItems: p2Right,
            });
          }
        } else {
          // Auto mode: Pack Page 1 Left, then Page 1 Right, then spill to Page 2...
          // Strictly using remaining.shift() so NO ITEM CAN EVER BE LOST!
          let remaining = [...allItems];
          let currentPageNum = 1;

          while (remaining.length > 0) {
            const leftCap = currentPageNum === 1 ? LANDSCAPE_COL_PAGE1_CAP : LANDSCAPE_COL_PAGE_SUB_CAP;
            const rightCap = currentPageNum === 1 ? LANDSCAPE_PAGE1_RIGHT_CAP : LANDSCAPE_COL_PAGE_SUB_CAP;

            const remCost = remaining.reduce((s, it) => s + it.heightCost, 0);
            const fitsThisPage = remCost <= (leftCap + rightCap + (currentPageNum >= 2 ? 55 : 0));

            let targetLeft = leftCap;
            if (fitsThisPage && remaining.length > 1) {
              targetLeft = Math.min(leftCap, Math.max(Math.round(remCost * 0.44), 100));
            }

            const leftItems: PageItem[] = [];
            let leftHeight = 0;
            while (remaining.length > 0) {
              const it = remaining[0];
              let needed = it.heightCost;
              if (it.type === 'section_header' && remaining[1]) {
                needed += remaining[1].heightCost;
              }
              if (leftItems.length > 0 && leftHeight + needed > targetLeft) {
                break;
              }
              leftItems.push(remaining.shift()!);
              leftHeight += it.heightCost;
            }

            const rightItems: PageItem[] = [];
            let rightHeight = 0;
            while (remaining.length > 0) {
              const it = remaining[0];
              let needed = it.heightCost;
              if (it.type === 'section_header' && remaining[1]) {
                needed += remaining[1].heightCost;
              }
              const remQAfter = remaining.filter((item) => item.type === 'question').length;
              const allowTailGrace = currentPageNum >= 2 && remQAfter <= 1 && rightHeight + needed <= rightCap + 55;
              if (rightItems.length > 0 && !allowTailGrace && rightHeight + needed > rightCap) {
                break;
              }
              rightItems.push(remaining.shift()!);
              rightHeight += it.heightCost;
            }

            pages.push({
              pageNumber: currentPageNum,
              items: [...leftItems, ...rightItems],
              leftColumnItems: leftItems,
              rightColumnItems: rightItems,
            });
            currentPageNum++;
          }
        }
      }
    }
  } else {
    // PORTRAIT MODE
    if (targetPage1Count > 0) {
      if (targetPage1Count >= questionCount) {
        pages.push({ pageNumber: 1, items: allItems });
      } else {
        // User custom question count for Page 1 in Portrait mode
        const p1Items = allItems.slice(0, customSplitIdx);
        pages.push({ pageNumber: 1, items: p1Items });

        if (targetPage2Count > 0) {
          const p2Items = allItems.slice(customSplitIdx, customSplit2Idx);
          if (p2Items.length > 0) {
            pages.push({ pageNumber: 2, items: p2Items });
          }

          if (customSplit2Idx < allItems.length) {
            if (targetPage3Count > 0) {
              const p3Items = allItems.slice(customSplit2Idx, customSplit3Idx);
              if (p3Items.length > 0) {
                pages.push({ pageNumber: 3, items: p3Items });
              }
              const p4Items = allItems.slice(customSplit3Idx);
              if (p4Items.length > 0) {
                pages.push({ pageNumber: 4, items: p4Items });
              }
            } else {
              let remaining = allItems.slice(customSplit2Idx);
              let pNum = 3;
              while (remaining.length > 0) {
                const capacity = PORTRAIT_SUB_CAP;
                const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
                let subItems: PageItem[] = [];
                let subHeight = 0;
                while (remaining.length > 0) {
                  const item = remaining[0];
                  let needed = item.heightCost;
                  if (item.type === 'section_header' && remaining[1]) {
                    needed += remaining[1].heightCost;
                  }
                  const remQAfter = remaining.filter((it) => it.type === 'question').length;
                  const allowTailGrace = remQAfter <= 1 && remTotalCost <= capacity + 60;
                  if (subItems.length > 0 && !allowTailGrace && subHeight + needed > capacity) {
                    break;
                  }
                  subItems.push(remaining.shift()!);
                  subHeight += item.heightCost;
                }
                pages.push({ pageNumber: pNum, items: subItems });
                pNum++;
              }
            }
          }
        } else {
          const p2Remainder = allItems.slice(customSplitIdx);
          let remaining = [...p2Remainder];
          let pNum = 2;
          while (remaining.length > 0) {
            const capacity = PORTRAIT_SUB_CAP;
            const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
            let subItems: PageItem[] = [];
            let subHeight = 0;
            while (remaining.length > 0) {
              const item = remaining[0];
              let needed = item.heightCost;
              if (item.type === 'section_header' && remaining[1]) {
                needed += remaining[1].heightCost;
              }
              const remQAfter = remaining.filter((it) => it.type === 'question').length;
              const allowTailGrace = remQAfter <= 1 && remTotalCost <= capacity + 60;
              if (subItems.length > 0 && !allowTailGrace && subHeight + needed > capacity) {
                break;
              }
              subItems.push(remaining.shift()!);
              subHeight += item.heightCost;
            }
            pages.push({ pageNumber: pNum, items: subItems });
            pNum++;
          }
        }
      }
    } else {
      const totalItemsHeight = allItems.reduce((sum, item) => sum + item.heightCost, 0);
      const isShortExamPortrait = questionCount <= 18 && (paper.fullMarks <= 35 || totalItemsHeight <= (PORTRAIT_PAGE1_CAP * 1.35));
      const canFitSinglePage = totalItemsHeight <= (PORTRAIT_PAGE1_CAP - 25) || isShortExamPortrait;
      const shouldForceSingle = layoutMode === 'single' || (layoutMode === 'auto' && canFitSinglePage);

      if (shouldForceSingle) {
        pages.push({ pageNumber: 1, items: allItems });
      } else if (layoutMode === 'two') {
        const targetPage1Cost = Math.min(PORTRAIT_PAGE1_CAP - 40, Math.max(150, Math.round(totalItemsHeight * 0.55)));
        let page1Items: PageItem[] = [];
        let page1Cost = 0;
        let splitIdx = 0;

        for (let i = 0; i < allItems.length; i++) {
          const item = allItems[i];
          if (page1Items.length > 0 && page1Cost + item.heightCost > targetPage1Cost) {
            splitIdx = i;
            break;
          }
          page1Items.push(item);
          page1Cost += item.heightCost;
          splitIdx = i + 1;
        }

        const page2Items = allItems.slice(splitIdx);
        pages.push({ pageNumber: 1, items: page1Items });
        if (page2Items.length > 0) {
          pages.push({ pageNumber: 2, items: page2Items });
        }
      } else {
        let remaining = [...allItems];
        let currentPageNum = 1;

        while (remaining.length > 0) {
          const capacity = currentPageNum === 1 ? PORTRAIT_PAGE1_CAP : PORTRAIT_SUB_CAP;
          const remTotalCost = remaining.reduce((s, it) => s + it.heightCost, 0);
          let pageItems: PageItem[] = [];
          let currentHeight = 0;

          while (remaining.length > 0) {
            const item = remaining[0];
            let needed = item.heightCost;
            if (item.type === 'section_header' && remaining[1]) {
              needed += remaining[1].heightCost;
            }
            const remQAfter = remaining.filter((it) => it.type === 'question').length;
            const allowTailGrace = currentPageNum >= 2 && remQAfter <= 1 && remTotalCost <= capacity + 60;
            if (pageItems.length > 0 && !allowTailGrace && currentHeight + needed > capacity) {
              break;
            }
            pageItems.push(remaining.shift()!);
            currentHeight += item.heightCost;
          }

          pages.push({ pageNumber: currentPageNum, items: pageItems });
          currentPageNum++;
        }
      }
    }
  }

  const totalPages = pages.length;

  // Calculate document-wide maximum column question count so that ALL pages and columns have 100% UNIFORM font size and line spacing
  const maxDocColCount = useMemo(() => {
    let maxCount = 0;
    for (const page of pages) {
      const leftCount = (page.leftColumnItems || page.items || []).filter((it) => it.type === 'question').length;
      const rightCount = (page.rightColumnItems || []).filter((it) => it.type === 'question').length;
      maxCount = Math.max(maxCount, leftCount, rightCount);
    }
    return Math.max(maxCount, 1);
  }, [pages]);

  // Logical question counts for Page 1, Page 2, Page 3, Page 4
  const page1QCount = isBooklet
    ? (pages[0]?.rightColumnItems || []).filter((it) => it.type === 'question').length
    : (pages[0]?.items || []).filter((it) => it.type === 'question').length;
  const page2QCount = isBooklet
    ? (pages[1]?.leftColumnItems || []).filter((it) => it.type === 'question').length
    : (pages[1]?.items || []).filter((it) => it.type === 'question').length;
  const page3QCount = isBooklet
    ? (pages[1]?.rightColumnItems || []).filter((it) => it.type === 'question').length
    : (pages[2]?.items || []).filter((it) => it.type === 'question').length;
  const page4QCount = isBooklet
    ? (pages[0]?.leftColumnItems || []).filter((it) => it.type === 'question').length
    : (pages[3]?.items || []).filter((it) => it.type === 'question').length;

  const effectiveP1 = page1QCount;
  const effectiveP2 = page2QCount;
  const effectiveP3 = page3QCount;
  const effectiveP4 = page4QCount;

  const handleUpdateCustomCount = (newCount: number) => {
    const clamped = Math.max(1, Math.min(questionCount, newCount));
    setCustomPage1Count(clamped);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: clamped,
      });
    }
  };

  const handleUpdatePage2Count = (newCount: number) => {
    const safeP1 = Math.max(1, effectiveP1);
    const maxP2 = Math.max(1, questionCount - safeP1);
    const clamped = Math.max(1, Math.min(maxP2, newCount));
    const remAfterP2 = Math.max(0, questionCount - safeP1 - clamped);
    const nextP3 = remAfterP2 > 0 ? Math.min(remAfterP2, Math.max(1, effectiveP3)) : 0;
    setCustomPage1Count(safeP1);
    setCustomPage2Count(clamped);
    setCustomPage3Count(nextP3);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: safeP1,
        customPage2QuestionCount: clamped,
        customPage3QuestionCount: nextP3,
      });
    }
  };

  const handleUpdatePage3Count = (newCount: number) => {
    const safeP1 = Math.max(1, effectiveP1);
    const safeP2 = Math.max(1, effectiveP2);
    const maxP3 = Math.max(1, questionCount - safeP1 - safeP2);
    const clamped = Math.max(1, Math.min(maxP3, newCount));
    setCustomPage1Count(safeP1);
    setCustomPage2Count(safeP2);
    setCustomPage3Count(clamped);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: safeP1,
        customPage2QuestionCount: safeP2,
        customPage3QuestionCount: clamped,
      });
    }
  };

  const handleMoveToPage1 = (qGlobalIdx: number) => {
    const newP1 = Math.max(1, Math.min(questionCount, qGlobalIdx + 1));
    const diff = newP1 - effectiveP1;
    const remAfterP1 = Math.max(0, questionCount - newP1);
    const newP2 =
      remAfterP1 === 0
        ? 0
        : effectiveP3 === 0 && customPage3Count === 0
        ? remAfterP1
        : Math.max(1, Math.min(remAfterP1, effectiveP2 - diff));
    setCustomPage1Count(newP1);
    setCustomPage2Count(newP2);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: newP1,
        customPage2QuestionCount: newP2,
      });
    }
  };

  const handleSplitPage2 = (qGlobalIdx: number) => {
    const safeP1 = Math.max(1, effectiveP1);
    const newP2 = Math.max(1, (qGlobalIdx + 1) - safeP1);
    const remAfterP2 = Math.max(0, questionCount - safeP1 - newP2);
    const newP3 = remAfterP2 > 0 ? Math.max(1, Math.min(remAfterP2, effectiveP3 + (effectiveP2 - newP2))) : 0;
    setCustomPage1Count(safeP1);
    setCustomPage2Count(newP2);
    setCustomPage3Count(newP3);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: safeP1,
        customPage2QuestionCount: newP2,
        customPage3QuestionCount: newP3,
      });
    }
  };

  const handleMoveToPage2 = (qGlobalIdx: number) => {
    const safeP1 = Math.max(1, effectiveP1);
    const maxP2 = Math.max(1, questionCount - safeP1);
    const newP2 = Math.max(1, Math.min(maxP2, (qGlobalIdx + 1) - safeP1));
    const diff = newP2 - effectiveP2;
    const remAfterP2 = Math.max(0, questionCount - safeP1 - newP2);
    const newP3 = remAfterP2 > 0 ? Math.max(1, Math.min(remAfterP2, effectiveP3 - diff)) : 0;
    setCustomPage1Count(safeP1);
    setCustomPage2Count(newP2);
    setCustomPage3Count(newP3);
    setLayoutMode('custom');
    if (onUpdateSettings) {
      onUpdateSettings({
        ...settings,
        customPage1QuestionCount: safeP1,
        customPage2QuestionCount: newP2,
        customPage3QuestionCount: newP3,
      });
    }
  };

  const handleSplitPage3 = (qGlobalIdx: number) => {
    const newP3 = Math.max(1, (qGlobalIdx + 1) - effectiveP1 - effectiveP2);
    handleUpdatePage3Count(newP3);
  };

  const handleMoveToPage3 = (qGlobalIdx: number) => {
    const newP3 = Math.max(1, (qGlobalIdx + 1) - effectiveP1 - effectiveP2);
    handleUpdatePage3Count(newP3);
  };

  const handleMoveToPrevPage = (pNum: number, qGlobalIdx: number) => {
    if (pNum === 2) {
      handleMoveToPage1(qGlobalIdx);
    } else if (pNum === 3) {
      handleMoveToPage2(qGlobalIdx);
    } else if (pNum === 4) {
      handleMoveToPage3(qGlobalIdx);
    }
  };

  const renderPageTransferHeader = (pNum: number) => {
    if (!showInPaperSplitButtons) return null;
    if (pNum === 2) {
      return (
        <div data-no-print="true" className="no-print print:hidden mb-1.5 p-1.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between gap-1 shadow-2xs text-[9.5px]">
          <div className="flex items-center gap-1 font-bold text-blue-900 truncate">
            <span className="w-4 h-4 rounded-md bg-blue-600 text-white flex items-center justify-center text-[8.5px] shrink-0 font-mono">✂️</span>
            <span className="truncate">{isBn ? '২য় পেজ প্রশ্ন স্থানান্তর:' : 'Page 2 Transfer:'}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 font-bold flex-wrap">
            <button
              type="button"
              onClick={() => handleUpdateCustomCount(effectiveP1 + 1)}
              disabled={effectiveP1 >= questionCount}
              className="px-1.5 py-0.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '২য় পেজের প্রথম প্রশ্নটি ১ম পেজে পাঠান' : 'Move first Q of P2 to P1'}
            >
              ⬆️ {isBn ? '১ম পেজে পাঠাও' : 'To P.1'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdateCustomCount(Math.max(1, effectiveP1 - 1))}
              disabled={effectiveP1 <= 1}
              className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-800 border border-slate-300 rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '১ম পেজের শেষ প্রশ্নটি ২য় পেজে আনুন' : 'Pull last Q of P1 to P2'}
            >
              ⬇️ {isBn ? '১ম থেকে আনো' : 'From P.1'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdatePage2Count(Math.max(1, effectiveP2 - 1))}
              disabled={effectiveP2 <= 1}
              className="px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '২য় পেজের শেষ প্রশ্নটি ৩য় পেজে পাঠান' : 'Send last Q of P2 to P3'}
            >
              ➡️ {isBn ? '৩য় পেজে পাঠাও' : 'To P.3'}
            </button>
          </div>
        </div>
      );
    }
    if (pNum === 3) {
      return (
        <div data-no-print="true" className="no-print print:hidden mb-1.5 p-1.5 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg flex flex-wrap items-center justify-between gap-1 shadow-2xs text-[9.5px]">
          <div className="flex items-center gap-1 font-bold text-indigo-900 truncate">
            <span className="w-4 h-4 rounded-md bg-indigo-600 text-white flex items-center justify-center text-[8.5px] shrink-0 font-mono">✂️</span>
            <span className="truncate">{isBn ? '৩য় পেজ প্রশ্ন স্থানান্তর:' : 'Page 3 Transfer:'}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 font-bold flex-wrap">
            <button
              type="button"
              onClick={() => handleUpdatePage2Count(effectiveP2 + 1)}
              disabled={effectiveP1 + effectiveP2 >= questionCount}
              className="px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '৩য় পেজের প্রথম প্রশ্নটি ২য় পেজে পাঠান' : 'Move first Q of P3 to P2'}
            >
              ⬆️ {isBn ? '২য় পেজে পাঠাও' : 'To P.2'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdatePage2Count(Math.max(1, effectiveP2 - 1))}
              disabled={effectiveP2 <= 1}
              className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-800 border border-slate-300 rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '২য় পেজের শেষ প্রশ্নটি ৩য় পেজে আনুন' : 'Pull last Q of P2 to P3'}
            >
              ⬇️ {isBn ? '২য় থেকে আনো' : 'From P.2'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdatePage3Count(Math.max(1, effectiveP3 - 1))}
              disabled={effectiveP3 <= 1}
              className="px-1.5 py-0.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '৩য় পেজের শেষ প্রশ্নটি ৪র্থ পেজে পাঠান' : 'Send last Q of P3 to P4'}
            >
              ➡️ {isBn ? '৪র্থ পেজে পাঠাও' : 'To P.4'}
            </button>
          </div>
        </div>
      );
    }
    if (pNum === 4) {
      return (
        <div data-no-print="true" className="no-print print:hidden mb-1.5 p-1.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-lg flex flex-wrap items-center justify-between gap-1 shadow-2xs text-[9.5px]">
          <div className="flex items-center gap-1 font-bold text-amber-950 truncate">
            <span className="w-4 h-4 rounded-md bg-amber-600 text-white flex items-center justify-center text-[8.5px] shrink-0 font-mono">✂️</span>
            <span className="truncate">{isBn ? '৪র্থ পেজ প্রশ্ন স্থানান্তর:' : 'Page 4 Transfer:'}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0 font-bold flex-wrap">
            <button
              type="button"
              onClick={() => handleUpdatePage3Count(effectiveP3 + 1)}
              disabled={effectiveP1 + effectiveP2 + effectiveP3 >= questionCount}
              className="px-1.5 py-0.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '৪র্থ পেজের প্রথম প্রশ্নটি ৩য় পেজে পাঠান' : 'Move first Q of P4 to P3'}
            >
              ⬆️ {isBn ? '৩য় পেজে পাঠাও (+১)' : 'To P.3 (+1)'}
            </button>
            <button
              type="button"
              onClick={() => handleUpdatePage3Count(Math.max(1, effectiveP3 - 1))}
              disabled={effectiveP3 <= 1}
              className="px-1.5 py-0.5 bg-white hover:bg-amber-100 disabled:opacity-40 text-amber-950 border border-amber-400 rounded text-[9px] font-bold cursor-pointer transition active:scale-95 shadow-2xs"
              title={isBn ? '৩য় পেজের শেষ প্রশ্নটি ৪র্থ পেজে আনুন' : 'Pull last Q of P3 to P4'}
            >
              ⬇️ {isBn ? '৩য় পেজ থেকে আনো (+১)' : 'From P.3 (+1)'}
            </button>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderQuestionScissors = (
    item: PageItem,
    pNum: number,
    thisQGlobalIdx: number
  ) => {
    if (!showInPaperSplitButtons) return null;
    const qNum = 'globalNum' in item ? (item as any).globalNum : thisQGlobalIdx + 1;
    const isCutoffQuestionP1 =
      pNum === 1 &&
      effectiveP1 > 0 &&
      effectiveP1 < questionCount &&
      thisQGlobalIdx + 1 === effectiveP1;

    const isCutoffQuestionP2 =
      pNum === 2 &&
      effectiveP1 + effectiveP2 < questionCount &&
      thisQGlobalIdx + 1 === (effectiveP1 + effectiveP2);

    const isCutoffQuestionP3 =
      pNum === 3 &&
      effectiveP1 + effectiveP2 + effectiveP3 < questionCount &&
      thisQGlobalIdx + 1 === (effectiveP1 + effectiveP2 + effectiveP3);

    const qObj: Question | undefined = 'question' in item ? (item as any).question : undefined;
    const isMcqItem = Boolean(qObj && qObj.type === 'mcq' && qObj.options && qObj.options.length > 0);
    const currentMcqLayout: 'below' | 'inline' =
      qObj?.optionsLayout === 'inline' || qObj?.optionsLayout === 'below'
        ? qObj.optionsLayout
        : settings.mcqOptionsLayout === 'inline'
        ? 'inline'
        : 'below';

    return (
      <div data-no-print="true" className="no-print print:hidden shrink-0 flex items-center gap-1 select-none flex-wrap justify-end">
        {isMcqItem && qObj && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const nextLayout: 'below' | 'inline' = currentMcqLayout === 'inline' ? 'below' : 'inline';
              if (onUpdatePaper) {
                onUpdatePaper({
                  ...paper,
                  questionsMap: {
                    ...paper.questionsMap,
                    [qObj.id]: {
                      ...qObj,
                      optionsLayout: nextLayout,
                    },
                  },
                });
              } else if (onUpdateSettings) {
                onUpdateSettings({
                  ...settings,
                  mcqOptionsLayout: nextLayout,
                });
              }
            }}
            className={`shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 border ${
              currentMcqLayout === 'inline'
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
            }`}
            title={
              currentMcqLayout === 'inline'
                ? isBn
                  ? 'এই প্রশ্নের অপশনগুলো নিচে (ছবির মতো) নামান'
                  : 'Move options below question'
                : isBn
                ? 'এই প্রশ্নের অপশনগুলো প্রশ্নের পাশাপাশি (একই লাইনে) আনুন'
                : 'Place options inline beside question'
            }
          >
            <span>{currentMcqLayout === 'inline' ? '⤵️' : '↔️'}</span>
            <span className="text-[8px] sm:text-[8.5px]">
              {currentMcqLayout === 'inline'
                ? isBn
                  ? 'নিচে নামান'
                  : 'Below'
                : isBn
                ? 'পাশাপাশি করুন'
                : 'Beside'}
            </span>
          </button>
        )}
        {pNum === 1 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (thisQGlobalIdx >= 0) {
                handleUpdateCustomCount(thisQGlobalIdx + 1);
              }
            }}
            className={`shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 ${
              isCutoffQuestionP1
                ? 'bg-violet-700 text-white shadow-xs ring-1 ring-violet-400'
                : 'bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-300/80 sm:opacity-85 sm:hover:opacity-100'
            }`}
            title={isBn ? `১ম পেজে এই প্রশ্ন (${qNum}) পর্যন্ত রাখুন, বাকিগুলো ২য় পেজে পাঠান` : `Finish Page 1 here`}
          >
            <span>✂️</span>
            <span className="text-[8px] sm:text-[8.5px]">
              {isCutoffQuestionP1 ? (isBn ? '১ম পেজের শেষ' : 'End P.1') : (isBn ? '১ম পেজ ভাগ (২য় পেজে ➔)' : 'Split P.1')}
            </span>
          </button>
        ) : pNum === 2 ? (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (thisQGlobalIdx >= 0) {
                  handleMoveToPage1(thisQGlobalIdx);
                }
              }}
              className="shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300/80 active:scale-95 shadow-2xs"
              title={isBn ? `এই প্রশ্ন (${qNum}) ১ম পেজে নিয়ে যান` : `Move to Page 1`}
            >
              <span>⬆️</span>
              <span className="text-[8px] sm:text-[8.5px]">
                {isBn ? '১ম পেজে নিন' : 'To P.1'}
              </span>
            </button>
            {thisQGlobalIdx < questionCount - 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (thisQGlobalIdx >= 0) {
                    handleSplitPage2(thisQGlobalIdx);
                  }
                }}
                className={`shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 ${
                  isCutoffQuestionP2
                    ? 'bg-indigo-700 text-white shadow-xs ring-1 ring-indigo-400'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300/80 sm:opacity-85 sm:hover:opacity-100'
                }`}
                title={isBn ? `২য় পেজে এই প্রশ্ন (${qNum}) পর্যন্ত রাখুন, বাকিগুলো ৩য় পেজে পাঠান` : `Finish Page 2 here & send rest to Page 3`}
              >
                <span>✂️</span>
                <span className="text-[8px] sm:text-[8.5px]">
                  {isCutoffQuestionP2 ? (isBn ? '২য় পেজের শেষ' : 'End P.2') : (isBn ? '৩য় পেজে পাঠান ➔' : 'To P.3 ➔')}
                </span>
              </button>
            )}
          </div>
        ) : pNum === 3 ? (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (thisQGlobalIdx >= 0) {
                  handleMoveToPage2(thisQGlobalIdx);
                }
              }}
              className="shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300/80 active:scale-95 shadow-2xs"
              title={isBn ? `এই প্রশ্ন (${qNum}) ২য় পেজে নিয়ে যান` : `Move to Page 2`}
            >
              <span>⬆️</span>
              <span className="text-[8px] sm:text-[8.5px]">
                {isBn ? '২য় পেজে নিন' : 'To P.2'}
              </span>
            </button>
            {thisQGlobalIdx < questionCount - 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (thisQGlobalIdx >= 0) {
                    handleSplitPage3(thisQGlobalIdx);
                  }
                }}
                className={`shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 ${
                  isCutoffQuestionP3
                    ? 'bg-amber-700 text-white shadow-xs ring-1 ring-amber-400'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 sm:opacity-85 sm:hover:opacity-100'
                }`}
                title={isBn ? `৩য় পেজে এই প্রশ্ন (${qNum}) পর্যন্ত রাখুন, বাকিগুলো ৪র্থ পেজে পাঠান` : `Finish Page 3 here & send rest to Page 4`}
              >
                <span>✂️</span>
                <span className="text-[8px] sm:text-[8.5px]">
                  {isCutoffQuestionP3 ? (isBn ? '৩য় পেজের শেষ' : 'End P.3') : (isBn ? '৪র্থ পেজে পাঠান ➔' : 'To P.4 ➔')}
                </span>
              </button>
            )}
          </div>
        ) : pNum === 4 ? (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (thisQGlobalIdx >= 0) {
                  handleMoveToPage3(thisQGlobalIdx);
                }
              }}
              className="shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 active:scale-95 shadow-2xs"
              title={isBn ? `এই প্রশ্ন (${qNum}) ৩য় পেজে নিয়ে যান` : `Move to Page 3`}
            >
              <span>⬆️</span>
              <span className="text-[8px] sm:text-[8.5px]">
                {isBn ? '৩য় পেজে নিন' : 'To P.3'}
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleMoveToPrevPage(pNum, thisQGlobalIdx);
            }}
            className="shrink-0 text-[8.5px] px-1.5 py-0.5 rounded transition-all cursor-pointer font-bold select-none flex items-center gap-0.5 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 active:scale-95 shadow-2xs"
            title={isBn ? `এই প্রশ্নটি আগের পাতায় নিয়ে যান` : `Move to previous page`}
          >
            <span>⬆️</span>
            <span className="text-[8px] sm:text-[8.5px]">
              {isBn ? `পাতা ${pNum - 1}-এ নিন` : `To P.${pNum - 1}`}
            </span>
          </button>
        )}
      </div>
    );
  };

  const renderQuestionCutoff = (thisQGlobalIdx: number, pNum: number) => {
    if (!showInPaperSplitButtons) return null;
    const isCutoffQuestionP1 =
      pNum === 1 &&
      effectiveP1 > 0 &&
      effectiveP1 < questionCount &&
      thisQGlobalIdx + 1 === effectiveP1;

    const isCutoffQuestionP2 =
      pNum === 2 &&
      effectiveP1 + effectiveP2 < questionCount &&
      thisQGlobalIdx + 1 === (effectiveP1 + effectiveP2);

    const isCutoffQuestionP3 =
      pNum === 3 &&
      effectiveP1 + effectiveP2 + effectiveP3 < questionCount &&
      thisQGlobalIdx + 1 === (effectiveP1 + effectiveP2 + effectiveP3);

    if (isCutoffQuestionP1) {
      return (
        <div data-no-print="true" className="no-print print:hidden my-1.5 p-1.5 bg-violet-100/90 border border-dashed border-violet-500 rounded-lg text-[10px] text-violet-950 font-bold flex items-center justify-between gap-1 shadow-2xs">
          <span className="flex items-center gap-1">
            <span>✂️</span>
            <span>
              {isBn
                ? `১ম পেজ শেষ (${formatNumber(effectiveP1, isBn)}টি প্রশ্ন) • বাকিগুলো ২য় পেজে ➡️`
                : `Page 1 Ends Here (${effectiveP1} questions) • Rest on Page 2 ➡️`}
            </span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateCustomCount(Math.max(1, effectiveP1 - 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-violet-50 rounded border border-violet-300 text-[9px] font-black cursor-pointer text-violet-900"
              title={isBn ? '১টি প্রশ্ন ২য় পেজে পাঠান' : 'Push 1 to Page 2'}
            >
              ⬆️ −১
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateCustomCount(Math.min(questionCount, effectiveP1 + 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-violet-50 rounded border border-violet-300 text-[9px] font-black cursor-pointer text-violet-900"
              title={isBn ? '২য় পেজ থেকে ১ম পেজে ১টি প্রশ্ন আনুন' : 'Pull 1 to Page 1'}
            >
              ⬇️ +১
            </button>
          </div>
        </div>
      );
    }

    if (isCutoffQuestionP2) {
      return (
        <div data-no-print="true" className="no-print print:hidden my-1.5 p-1.5 bg-indigo-100/90 border border-dashed border-indigo-500 rounded-lg text-[10px] text-indigo-950 font-bold flex items-center justify-between gap-1 shadow-2xs">
          <span className="flex items-center gap-1">
            <span>✂️</span>
            <span>
              {isBn
                ? `২য় পেজ শেষ (${formatNumber(effectiveP2, isBn)}টি প্রশ্ন) • বাকিগুলো ৩য় পেজে ➡️`
                : `Page 2 Ends Here (${effectiveP2} questions) • Rest on Page 3 ➡️`}
            </span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePage2Count(Math.max(1, effectiveP2 - 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-indigo-50 rounded border border-indigo-300 text-[9px] font-black cursor-pointer text-indigo-900"
              title={isBn ? '১টি প্রশ্ন ৩য় পেজে পাঠান' : 'Push 1 to Page 3'}
            >
              ⬆️ −১
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePage2Count(Math.min(questionCount - effectiveP1, effectiveP2 + 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-indigo-50 rounded border border-indigo-300 text-[9px] font-black cursor-pointer text-indigo-900"
              title={isBn ? '৩য় পেজ থেকে ২য় পেজে ১টি প্রশ্ন আনুন' : 'Pull 1 to Page 2'}
            >
              ⬇️ +১
            </button>
          </div>
        </div>
      );
    }

    if (isCutoffQuestionP3) {
      return (
        <div data-no-print="true" className="no-print print:hidden my-1.5 p-1.5 bg-amber-100/90 border border-dashed border-amber-500 rounded-lg text-[10px] text-amber-950 font-bold flex items-center justify-between gap-1 shadow-2xs">
          <span className="flex items-center gap-1">
            <span>✂️</span>
            <span>
              {isBn
                ? `৩য় পেজ শেষ (${formatNumber(effectiveP3, isBn)}টি প্রশ্ন) • বাকিগুলো ৪র্থ পেজে ➡️`
                : `Page 3 Ends Here (${effectiveP3} questions) • Rest on Page 4 ➡️`}
            </span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePage3Count(Math.max(1, effectiveP3 - 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-amber-50 rounded border border-amber-300 text-[9px] font-black cursor-pointer text-amber-900"
              title={isBn ? '১টি প্রশ্ন ৪র্থ পেজে পাঠান' : 'Push 1 to Page 4'}
            >
              ⬆️ −১
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleUpdatePage3Count(Math.min(questionCount - effectiveP1 - effectiveP2, effectiveP3 + 1));
              }}
              className="px-1.5 py-0.5 bg-white hover:bg-amber-50 rounded border border-amber-300 text-[9px] font-black cursor-pointer text-amber-900"
              title={isBn ? '৪র্থ পেজ থেকে ৩য় পেজে ১টি প্রশ্ন আনুন' : 'Pull 1 to Page 3'}
            >
              ⬇️ +১
            </button>
          </div>
        </div>
      );
    }

    return null;
  };

  const getQuestionMcqLayout = (q: Question): 'below' | 'inline' => {
    if (q.optionsLayout === 'inline' || q.optionsLayout === 'below') {
      return q.optionsLayout;
    }
    return settings.mcqOptionsLayout === 'inline' ? 'inline' : 'below';
  };

  const getFormattedMcqOptionLabel = (oIdx: number): string => {
    if (isNumBn) {
      if (subStyle === 'bengali') {
        return `(${BENGALI_ALPHA[oIdx] || String(oIdx + 1)})`;
      } else if (subStyle === 'numeric') {
        return `(${formatNumber(oIdx + 1, true)})`;
      } else {
        return `(${ROMAN_NUMERALS[oIdx] || oIdx + 1})`;
      }
    } else {
      if (subStyle === 'numeric') {
        return `(${oIdx + 1})`;
      } else if (subStyle === 'roman') {
        return `(${ROMAN_NUMERALS[oIdx] || oIdx + 1})`;
      } else {
        return `(${ENGLISH_ALPHA[oIdx] || String.fromCharCode(97 + oIdx)})`;
      }
    }
  };

  const renderMcqOptionsInline = (q: Question, optSizeClass: string) => {
    if (q.type !== 'mcq' || !q.options || q.options.length === 0) return null;
    if (getQuestionMcqLayout(q) !== 'inline') return null;

    const cleanedOptions = q.options.map((opt) =>
      (opt || '')
        .replace(/[\r\n]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+\)/g, ')')
        .replace(/\(\s+/g, '(')
        .trim()
    );

    return (
      <span
        className={`mcq-options-inline inline ml-2 ${optSizeClass} text-black font-semibold`}
        style={{ overflowWrap: 'normal', wordBreak: 'normal' }}
      >
        {cleanedOptions.map((cleanOpt, oIdx) => {
          const optLabel = getFormattedMcqOptionLabel(oIdx);
          const isLongOption = cleanOpt.length > 42;
          return (
            <span
              key={oIdx}
              className={`mcq-option-item inline-flex items-baseline gap-1 mr-2.5 last:mr-0 shrink-0 ${
                isLongOption ? 'mcq-option-long whitespace-normal' : 'whitespace-nowrap'
              }`}
              style={{
                whiteSpace: isLongOption ? 'normal' : 'nowrap',
                overflowWrap: 'normal',
                wordBreak: 'normal',
              }}
            >
              <span className="mcq-option-label font-black text-black shrink-0 whitespace-nowrap">
                {optLabel}
              </span>
              <span
                className={`mcq-option-text inline text-black ${
                  isLongOption ? 'whitespace-normal' : 'whitespace-nowrap'
                }`}
                style={{
                  whiteSpace: isLongOption ? 'normal' : 'nowrap',
                  overflowWrap: 'normal',
                  wordBreak: 'normal',
                }}
              >
                <MathFormattedText text={cleanOpt} />
              </span>
            </span>
          );
        })}
      </span>
    );
  };

  const renderMcqOptionsBlock = (q: Question, optSizeClass: string, isNarrowCol: boolean) => {
    if (q.type !== 'mcq' || !q.options || q.options.length === 0) return null;
    if (getQuestionMcqLayout(q) === 'inline') return null;

    const cleanedOptions = q.options.map((opt) =>
      (opt || '')
        .replace(/[\r\n]+/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+\)/g, ')')
        .replace(/\(\s+/g, '(')
        .trim()
    );

    return (
      <div
        className={`mcq-options-container flex flex-wrap items-baseline gap-x-3.5 gap-y-1 pt-1 ${
          isNarrowCol ? 'pl-4 sm:pl-5' : 'pl-6 sm:pl-7'
        } ${optSizeClass} text-black font-semibold leading-normal`}
        style={{ overflowWrap: 'normal', wordBreak: 'normal' }}
      >
        {cleanedOptions.map((cleanOpt, oIdx) => {
          const optLabel = getFormattedMcqOptionLabel(oIdx);
          const isLongOption = cleanOpt.length > 42;

          return (
            <div
              key={oIdx}
              className={`mcq-option-item inline-flex items-baseline gap-1 shrink-0 ${
                isLongOption ? 'mcq-option-long whitespace-normal' : 'whitespace-nowrap'
              }`}
              style={{
                whiteSpace: isLongOption ? 'normal' : 'nowrap',
                overflowWrap: 'normal',
                wordBreak: 'normal',
              }}
            >
              <span className="mcq-option-label font-black text-black shrink-0 whitespace-nowrap">
                {optLabel}
              </span>
              <span
                className={`mcq-option-text inline text-black ${
                  isLongOption ? 'whitespace-normal' : 'whitespace-nowrap'
                }`}
                style={{
                  whiteSpace: isLongOption ? 'normal' : 'nowrap',
                  overflowWrap: 'normal',
                  wordBreak: 'normal',
                }}
              >
                <MathFormattedText text={cleanOpt} />
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  // Helper to render an individual academic column in Landscape 2-Up / Continuous / Booklet mode
  const renderLandscapeColumn = (
    items: PageItem[],
    isFirstPage: boolean,
    pageNumber: number,
    totalPages: number,
    colIndex: 1 | 2,
    logicalPageNum?: number,
    logicalTotalPages?: number
  ) => {
    const isBookletCol = isBooklet && typeof logicalPageNum === 'number';
    const displayPageNum = isBookletCol ? logicalPageNum! : pageNumber;
    const displayTotalPages = isBookletCol ? (logicalTotalPages || 4) : totalPages;

    // Document-wide uniform density scaling so Page 1 and Page 2 NEVER differ in font size:
    const count = maxDocColCount;
    const isUltraDense = count >= 28;
    const isVeryDense = count >= 23;
    const isDense = count >= 17;
    const isMediumDense = count >= 12;

    const columnSpacingClass = isUltraDense
      ? 'space-y-1'
      : isVeryDense
      ? 'space-y-1.5'
      : isDense
      ? 'space-y-1.5'
      : isMediumDense
      ? 'space-y-2'
      : 'space-y-2 sm:space-y-2.5';

    const questionPaddingClass = isUltraDense
      ? 'py-0.5'
      : isVeryDense
      ? 'py-0.5 sm:py-1'
      : isDense
      ? 'py-1'
      : isMediumDense
      ? 'py-1'
      : 'py-1 sm:py-1.5';

    const questionLeadingClass = isUltraDense
      ? 'leading-[1.40]'
      : isVeryDense
      ? 'leading-[1.44]'
      : isDense
      ? 'leading-[1.48]'
      : 'leading-normal';

    const effectiveQTextSize = isUltraDense
      ? (settings.fontSize === 'xl' ? 'text-[12px]' : settings.fontSize === 'lg' ? 'text-[11.5px]' : settings.fontSize === 'sm' ? 'text-[10.5px]' : 'text-[11px]')
      : isVeryDense
      ? (settings.fontSize === 'xl' ? 'text-[12.5px]' : settings.fontSize === 'lg' ? 'text-[12px]' : settings.fontSize === 'sm' ? 'text-[11px]' : 'text-[11.5px]')
      : isDense
      ? (settings.fontSize === 'xl' ? 'text-[13px]' : settings.fontSize === 'lg' ? 'text-[12.5px]' : settings.fontSize === 'sm' ? 'text-[11.5px]' : 'text-[12px]')
      : isMediumDense
      ? (settings.fontSize === 'xl' ? 'text-[14px]' : settings.fontSize === 'lg' ? 'text-[13px]' : settings.fontSize === 'sm' ? 'text-[12px]' : 'text-[12.5px]')
      : (settings.fontSize === 'sm' ? 'text-[12px]' : settings.fontSize === 'lg' ? 'text-[14px]' : settings.fontSize === 'xl' ? 'text-[15.5px]' : 'text-[13px]');

    const effectiveNumTextSize = isUltraDense
      ? (settings.fontSize === 'xl' ? 'text-[12px]' : settings.fontSize === 'lg' ? 'text-[11.5px]' : 'text-[11px]')
      : isVeryDense
      ? (settings.fontSize === 'xl' ? 'text-[12.5px]' : settings.fontSize === 'lg' ? 'text-[12px]' : 'text-[11.5px]')
      : isDense
      ? (settings.fontSize === 'xl' ? 'text-[13px]' : settings.fontSize === 'lg' ? 'text-[12.5px]' : 'text-[12px]')
      : isMediumDense
      ? (settings.fontSize === 'xl' ? 'text-[14px]' : settings.fontSize === 'lg' ? 'text-[13px]' : 'text-[12.5px]')
      : (settings.fontSize === 'sm' ? 'text-[12px]' : settings.fontSize === 'lg' ? 'text-[14px]' : settings.fontSize === 'xl' ? 'text-[15.5px]' : 'text-[13px]');

    const effectiveOptTextSize = isUltraDense
      ? (settings.fontSize === 'xl' ? 'text-[11px]' : 'text-[10px]')
      : isVeryDense
      ? (settings.fontSize === 'xl' ? 'text-[11.5px]' : 'text-[10.5px]')
      : isDense
      ? (settings.fontSize === 'xl' ? 'text-[12px]' : 'text-[11px]')
      : isMediumDense
      ? (settings.fontSize === 'xl' ? 'text-[12.5px]' : 'text-[11.5px]')
      : (settings.fontSize === 'sm' ? 'text-[11.5px]' : settings.fontSize === 'lg' ? 'text-[13px]' : settings.fontSize === 'xl' ? 'text-[14px]' : 'text-[12px]');

    const shouldShowMainHeader = isBookletCol
      ? logicalPageNum === 1
      : isFirstPage && (isDuplicate || colIndex === 1);

    const shouldShowContinuationHeader = isBookletCol
      ? logicalPageNum !== 1
      : !isFirstPage && (isDuplicate || colIndex === 1);

    return (
      <div className="flex-1 flex flex-col justify-between h-full w-full min-h-0 box-border">
        <div className="w-full flex-1 min-h-0 flex flex-col justify-start">
          {/* Column Academic Header */}
          {shouldShowMainHeader ? (
            <div className="shrink-0 mb-1">
              {isBookletCol && (
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-800 pb-0.5 mb-0.5 border-b border-slate-300">
                  <span>{isBn ? 'প্রথম পাতা (Booklet Page 1)' : 'Booklet Page 1'}</span>
                  <span className="bg-slate-100 px-1.5 py-0.2 rounded border border-slate-400 font-black text-black">
                    {isBn ? `পাতা ${formatNumber(1, true)} / ${formatNumber(displayTotalPages, true)}` : `Page 1 of ${displayTotalPages}`}
                  </span>
                </div>
              )}
              <RoyalHeaderBanner
                schoolProfile={schoolProfile}
                paper={paper}
                lang={settings.language || 'bn'}
                isLandscape={true}
                onEditHeader={handleOpenHeaderModal}
                formatOverride={settings.headerFormat}
              />
              {settings.showStudentInfo && (
                <div className="pt-0.5 pb-1 mb-1 border-b border-slate-300 text-[10px] text-slate-800 flex items-center justify-between gap-1">
                  <span>{isBn ? 'নাম: ' : 'Name: '}<span className="inline-block border-b border-slate-600 w-24"></span></span>
                  <span>{isBn ? 'রোল: ' : 'Roll: '}<span className="inline-block border-b border-slate-600 w-10"></span></span>
                  <span>{isBn ? 'শাখা: ' : 'Sec: '}<span className="inline-block border-b border-slate-600 w-8"></span></span>
                </div>
              )}
            </div>
          ) : shouldShowContinuationHeader ? (
            /* Compact Header for Booklet Pages 2, 3, 4 or Landscape Page 2+ */
            <div className="flex items-center justify-between pb-1 border-b-2 border-slate-900 mb-1.5 text-[11px] font-bold text-black shrink-0">
              <div className="text-[#1e3a8a] uppercase font-black truncate max-w-[72%]">
                {schoolProfile.schoolName || 'MATHMATE HIGH SCHOOL'} • {paper.subject}
              </div>
              <div className="text-[10px] text-black bg-slate-100 px-1.5 py-0.5 rounded border border-slate-400 shrink-0 font-black">
                {isBn
                  ? `পাতা ${formatNumber(displayPageNum, true)} / ${formatNumber(displayTotalPages, true)}`
                  : `Page ${displayPageNum} of ${displayTotalPages}`}
              </div>
            </div>
          ) : null}

          {/* Transfer banner for Page 2 / Page 3 / Page 4 in Landscape & Booklet */}
          {(isBookletCol || colIndex === 1 || isDuplicate) && renderPageTransferHeader(displayPageNum)}

          {/* Column Questions & Sections */}
          <div className={`w-full min-h-0 ${columnSpacingClass}`}>
            {groupItemsForRender(items).map((group, idx) => {
              if (group.type === 'section_header') {
                const item = group.headerItem!;
                const showSecInstr = shouldShowSectionInstructions(item.section.title, item.section.instructions);
                const isAcademic = settings.exactExamMode !== false;
                const showUnderline = Boolean(settings.showSectionUnderline);
                return (
                  <div key={`col-${colIndex}-sec-${item.section.id}-${idx}`} className={isVeryDense ? 'pt-0 pb-0.25' : isDense ? 'pt-0.5 pb-0.5' : 'pt-1 pb-1'}>
                    <div className={`${isAcademic ? `bg-transparent ${showUnderline ? 'border-b-2 border-slate-900 pb-0.5' : 'pb-0.5'} px-0` : 'bg-[#e0f2fe] text-[#0369a1] border border-[#bae6fd] py-0.75 px-2 rounded-xs'} flex items-center justify-between`}>
                      <div className={`font-black text-black flex-1 ${effectiveQTextSize}`}>
                        {formatSectionTitleNumbering(item.section.title, numLang)}
                      </div>
                      <div className={`font-black ${isAcademic ? 'text-black' : 'text-[#0369a1]'} shrink-0 ml-2 ${effectiveQTextSize}`}>
                        [{item.marksFormula}]
                      </div>
                    </div>
                    {showSecInstr && (
                      <div className="text-[10.5px] text-black font-semibold text-center my-0.5 px-1">
                        <MathFormattedText text={item.section.instructions || ''} />
                      </div>
                    )}
                  </div>
                );
              }

              if (group.type === 'inline_row') {
                return (
                  <div
                    key={`col-${colIndex}-inline-${idx}`}
                    className={`flex flex-wrap items-baseline gap-x-6 sm:gap-x-8 gap-y-1.5 ${questionPaddingClass} ${effectiveQTextSize} text-black ${questionLeadingClass}`}
                  >
                    {group.inlineItems?.map((subItem) => {
                      const subQ = subItem.question;
                      const allQItems = allItems.filter((it) => it.type === 'question');
                      const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === subQ.id);
                      const shouldShowIndividualMark = subQ.marks && subQ.marks > 1;

                      return (
                        <div key={`col-${colIndex}-inline-q-${subQ.id}`} className="group/item relative inline-flex items-baseline gap-1 shrink-0 max-w-full">
                          <span className={`font-black text-black shrink-0 ${effectiveNumTextSize}`}>
                            {subItem.globalNum.endsWith('.') || subItem.globalNum.endsWith(')') ? subItem.globalNum : `${subItem.globalNum}.`}
                          </span>
                          <span className="font-semibold text-black">
                            <MathFormattedText text={subQ.text} />
                          </span>
                          {shouldShowIndividualMark && (
                            <span className="text-[10px] font-black text-black ml-1 whitespace-nowrap">
                              [{formatNumber(subQ.marks, isNumBn)}]
                            </span>
                          )}
                          {/* Interactive Scissors Controls */}
                          {renderQuestionScissors(subItem, displayPageNum, thisQGlobalIdx)}
                        </div>
                      );
                    })}
                  </div>
                );
              }

              const item = group.questionItem!;
              const q = item.question;
              const allQItems = allItems.filter((it) => it.type === 'question');
              const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === q.id);
              const sec = sections.find((s) => s.id === item.sectionId);
              const isAcademic = settings.exactExamMode !== false;
              const shouldHideIndividualMark = isAcademic && q.marks === 1 && sec && Boolean(sec.attemptCount);

              return (
                <div key={`col-${colIndex}-q-${q.id}-${idx}`} className={`group/item relative shrink-0 ${questionPaddingClass} ${effectiveQTextSize} text-black ${questionLeadingClass} break-words`}>
                  <div className="flex items-start gap-1 justify-between">
                    <div className="flex items-start gap-1 flex-1">
                      <span className={`font-black text-black shrink-0 min-w-[20px] text-left ${effectiveNumTextSize}`}>
                        {item.globalNum.endsWith('.') || item.globalNum.endsWith(')') ? item.globalNum : `${item.globalNum}.`}
                      </span>
                      <div className="flex-1 text-black font-semibold text-justify">
                        <span className="inline">
                          <MathFormattedText text={q.text} />
                        </span>
                        {renderMcqOptionsInline(q, effectiveOptTextSize)}
                        {!shouldHideIndividualMark && q.marks && (
                          <span className="text-[10px] font-black text-black ml-1 whitespace-nowrap">
                            [{formatNumber(q.marks, isNumBn)}]
                          </span>
                        )}
                        {q.imageUrl && (
                          <div className="my-0.5 flex justify-center">
                            <img
                              src={q.imageUrl}
                              alt="Question Diagram"
                              crossOrigin="anonymous"
                              className="max-h-20 max-w-[80%] object-contain border border-slate-400 rounded-sm bg-white p-0.5"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Interactive Scissors Controls */}
                    {renderQuestionScissors(item, displayPageNum, thisQGlobalIdx)}
                  </div>

                  {/* MCQ Options: Clean non-breaking flow */}
                  {renderMcqOptionsBlock(q, effectiveOptTextSize, true)}

                  {/* Cutoff Marker Divider Banner */}
                  {renderQuestionCutoff(thisQGlobalIdx, displayPageNum)}
                </div>
              );
            })}
          </div>
        </div>

        {/* Column Footer */}
        <div className="shrink-0 pt-0.5 border-t border-slate-400 mt-auto flex items-center justify-between text-[10px] text-black font-semibold italic">
          {isBookletCol ? (
            <>
              <span>{paper.examName}</span>
              <span className="font-bold not-italic">
                {logicalPageNum === 4
                  ? (isBn ? `———— সমাপ্ত • All the best ———— [পাতা ৪ / ৪]` : `———— All the best ———— [Page 4 of 4]`)
                  : logicalPageNum === 2
                  ? (isBn ? `[পাতা ২ / ৪ • ডান পাতায় দেখুন (পাতা ৩) ➔]` : `[Page 2 of 4 • See Page 3 ➔]`)
                  : (isBn
                      ? `[পাতা ${formatNumber(logicalPageNum!, true)} / ৪ • পরের পাতায় দেখুন (P.T.O.) ➔]`
                      : `[Page ${logicalPageNum} of 4 • P.T.O. ➔]`)}
              </span>
            </>
          ) : colIndex === 1 && !isDuplicate ? (
            <>
              <span className="font-medium text-slate-500">{paper.examName}</span>
              <span className="font-semibold text-slate-700 not-italic">
                {isBn ? '(পরের কলামে দ্রষ্টব্য ➔)' : '(Next Col ➔)'}
              </span>
            </>
          ) : (
            <>
              <span>{paper.examName}</span>
              <span className="font-semibold not-italic">
                {pageNumber === totalPages
                  ? (isBn ? '———— All the best ————' : '———— All the best ————')
                  : (isBn ? `[পাতা ${formatNumber(pageNumber, isBn)} / ${formatNumber(totalPages, isBn)}]` : `[Page ${pageNumber} of ${totalPages}]`)}
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  const handleSetLayoutMode = (mode: 'auto' | 'single' | 'two' | 'custom') => {
    setLayoutMode(mode);
    if (mode === 'custom') {
      const initialCount = customPage1Count > 0 ? customPage1Count : (effectiveP1 || Math.ceil(questionCount / 2));
      setCustomPage1Count(initialCount);
      if (onUpdateSettings) {
        onUpdateSettings({ ...settings, customPage1QuestionCount: initialCount });
      }
    } else {
      setCustomPage1Count(0);
      setCustomPage2Count(0);
      setCustomPage3Count(0);
      if (onUpdateSettings) {
        onUpdateSettings({
          ...settings,
          customPage1QuestionCount: undefined,
          customPage2QuestionCount: undefined,
          customPage3QuestionCount: undefined,
        });
      }
    }
  };

  return (
    <div className="w-full flex flex-col items-stretch py-3 bg-slate-200/80 p-2 sm:p-4 rounded-2xl">
      {/* Strict CSS font enforcement and print @page rules ensuring Chrome / Edge auto-select landscape or portrait */}
      <style>{`
        #${containerId} .a4-page-sheet,
        #${containerId} .a4-page-sheet * {
          font-family: ${activeFontCss} !important;
        }
        #${containerId} .mcq-options-container:not(.mcq-options-inline) {
          width: 100% !important;
          inline-size: 100% !important;
        }
        #${containerId} .mcq-options-inline {
          width: auto !important;
          inline-size: auto !important;
          display: inline !important;
        }
        #${containerId} .mcq-option-item {
          width: auto !important;
          inline-size: auto !important;
          max-width: 100% !important;
          overflow-wrap: normal !important;
          word-break: normal !important;
        }
        #${containerId} .mcq-option-item:not(.mcq-option-long),
        #${containerId} .mcq-option-item:not(.mcq-option-long) .mcq-option-label,
        #${containerId} .mcq-option-item:not(.mcq-option-long) .mcq-option-text,
        #${containerId} .mcq-option-item:not(.mcq-option-long) .mcq-option-text * {
          width: auto !important;
          inline-size: auto !important;
          white-space: nowrap !important;
          overflow-wrap: normal !important;
          word-break: normal !important;
        }

        @media print {
          @page {
            size: ${isLandscape ? 'A4 landscape' : 'A4 portrait'} !important;
            margin: 0mm !important;
          }
          html, body {
            width: ${isLandscape ? '297mm' : '210mm'} !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #${containerId} {
            width: ${isLandscape ? '297mm' : '210mm'} !important;
            margin: 0 !important;
            padding: 0 !important;
            display: block !important;
          }
          #${containerId} .a4-page-sheet {
            width: ${isLandscape ? '297mm' : '210mm'} !important;
            min-width: ${isLandscape ? '297mm' : '210mm'} !important;
            max-width: ${isLandscape ? '297mm' : '210mm'} !important;
            height: ${isLandscape ? '210mm' : '297mm'} !important;
            min-height: ${isLandscape ? '210mm' : '297mm'} !important;
            max-height: ${isLandscape ? '210mm' : '297mm'} !important;
            page-break-before: auto !important;
            page-break-after: always !important;
            break-after: page !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            box-sizing: border-box !important;
            overflow: hidden !important;
          }
          #${containerId} .a4-page-sheet:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }
        }
      `}</style>

      {/* Hidden Font Warmer to force browser to preload and decode Bengali unicode glyphs of active font */}
      <div
        aria-hidden="true"
        className="fixed left-[-9999px] top-[-9999px] opacity-0 pointer-events-none select-none text-xs"
        style={{ fontFamily: `${activeFontCss}, 'Noto Serif Bengali', 'Lora', serif` }}
      >
        ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯ ০ ক খ গ ঘ ঙ চ ছ জ ঝ ঞ ট ঠ ড ঢ ণ ত থ দ ধ ন প ফ ব ভ ম য র ল শ ষ স হ ড় ঢ় য়
        পশ্চিমবঙ্গের সর্বোচ্চ শৃঙ্গের নাম কী? ভারতীয় সংবিধান কবে কার্যকরী হয়? ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।
      </div>

      {/* Interactive Page & Typography Controls Badge */}
      <div className="relative z-20 mb-2.5 flex flex-wrap items-center justify-between w-full max-w-full px-2 gap-2 text-[11px] text-slate-700 font-semibold no-print">
        <span className="flex items-center gap-1.5 bg-white/95 py-1 px-3 rounded-full border border-slate-300 shadow-2xs">
          <span className={`w-2 h-2 rounded-full ${isBooklet ? 'bg-amber-600' : totalPages === 1 ? 'bg-emerald-500' : 'bg-blue-600'}`} />
          <span>
            {isBooklet
              ? isBn
                ? '📖 A4 বুকলেট ফরম্যাট (৪ পৃষ্ঠা: [Page 4 | Page 1] এবং [Page 2 | Page 3] • মাঝখানে ভাঁজযোগ্য বই)'
                : '📖 Foldable A4 Booklet (4 Pages on 2 Duplex Sheets: [P.4 | P.1] & [P.2 | P.3])'
              : totalPages === 1
              ? isBn
                ? isLandscape
                  ? 'A4 ল্যান্ডস্কেপ • ১ টি পেপার শিটে ২টি সমান কলামে সম্পূর্ণ'
                  : 'আদর্শ A4 পেপার • ১ টি পৃষ্ঠাতেই সমস্ত প্রশ্ন সম্পূর্ণ'
                : 'Standard A4 Paper • All in 1 Single Page'
              : isBn
                ? `আদর্শ A4 পেপার • মোট ${formatNumber(totalPages, isBn)} পৃষ্ঠা`
                : `Standard A4 Paper • Total ${totalPages} Pages`}
          </span>
        </span>

        {/* 🎯 Exact 1:1 Real Exam Mode Toggle Button (হুবহু প্রশ্নপত্র অপশন) */}
        <button
          type="button"
          onClick={() => {
            if (!onUpdateSettings) return;
            const willEnable = settings.exactExamMode !== true;
            if (willEnable) {
              onUpdateSettings({
                ...settings,
                exactExamMode: true,
                fontFamily: 'hind',
                fontSize: 'md',
                margin: 'compact',
                questionSpacing: 'compact',
                twoColumnLayout: true,
                numberingLanguage: 'bn',
                numberingFormat: 'sub_numbers',
                subNumberingStyle: 'bengali',
                showCutLine: true,
                showCutScissors: false,
                showMarksInMargin: true,
                showStudentInfo: false,
              });
              setCurrentFont('hind');
            } else {
              onUpdateSettings({
                ...settings,
                exactExamMode: false,
              });
            }
          }}
          className={`flex items-center gap-1.5 py-1 px-3 rounded-full border shadow-2xs font-bold text-[11px] transition-all cursor-pointer ${
            settings.exactExamMode !== false
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-700 shadow-emerald-500/20'
              : 'bg-white text-slate-700 hover:text-slate-900 border-slate-300'
          }`}
          title={
            settings.exactExamMode !== false
              ? 'হুবহু আসল প্রশ্নপত্র মোড চালু আছে: আসল ফন্ট, দাগ নম্বর, ডানপাশে নম্বর ও সমান ফন্ট সাইজ'
              : 'হুবহু আসল প্রশ্নপত্র মোড চালু করুন'
          }
        >
          <span>🎯</span>
          <span>{isBn ? 'হুবহু আসল প্রশ্নপত্র মোড' : '1:1 Real Exam Mode'}</span>
          {settings.exactExamMode !== false ? (
            <span className="bg-white/25 text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
              {isBn ? 'চালু' : 'ON'}
            </span>
          ) : (
            <span className="bg-slate-200 text-slate-700 text-[9px] px-1.5 py-0.2 rounded-full font-black">
              {isBn ? 'বন্ধ' : 'OFF'}
            </span>
          )}
        </button>

        {/* Layout Mode Switcher */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-slate-300 shadow-2xs">
          <button
            type="button"
            onClick={() => handleSetLayoutMode('auto')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer ${
              layoutMode === 'auto'
                ? 'bg-blue-600 text-white font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isBn ? 'স্বয়ংক্রিয়' : 'Auto'}
          </button>
          <button
            type="button"
            onClick={() => handleSetLayoutMode('single')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer ${
              layoutMode === 'single'
                ? 'bg-emerald-600 text-white font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="সবগুলো প্রশ্ন ১টি পেজে আঁটান"
          >
            {isBn ? '১ পেজে আঁটান' : 'Fit to 1 Page'}
          </button>
          <button
            type="button"
            onClick={() => handleSetLayoutMode('two')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer ${
              layoutMode === 'two'
                ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="২ পেজে বিভক্ত করুন"
          >
            {isBn ? '২ পেজে ভাগ' : '2 Pages'}
          </button>
          <button
            type="button"
            onClick={() => handleSetLayoutMode('custom')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer flex items-center gap-1 ${
              layoutMode === 'custom'
                ? 'bg-violet-600 text-white font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="নিজের ইচ্ছামতো প্রতি পেজে প্রশ্নের সংখ্যা নির্ধারণ করুন"
          >
            <span>🎯</span>
            <span>{isBn ? 'ইচ্ছামতো ভাগ' : 'Custom'}</span>
          </button>
        </div>

        {/* Custom Page 1 Question Stepper Controller */}
        {layoutMode === 'custom' && (
          <div className="flex items-center gap-1.5 bg-violet-50 text-violet-950 px-2.5 py-1 rounded-full border-2 border-violet-400 shadow-xs animate-in fade-in flex-wrap">
            <span className="font-bold text-[11px] text-violet-900">
              {isBn ? '১ম পেজে:' : 'Page 1:'}
            </span>
            <button
              type="button"
              disabled={customPage1Count <= 1}
              onClick={() => handleUpdateCustomCount(Math.max(1, (customPage1Count || 24) - 1))}
              className="w-5 h-5 rounded-full bg-violet-200 hover:bg-violet-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-violet-900"
              title="১ম পেজ থেকে ১টি প্রশ্ন কমান"
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={questionCount}
              value={customPage1Count || ''}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  handleUpdateCustomCount(Math.min(questionCount, Math.max(1, val)));
                }
              }}
              className="w-11 text-center font-black bg-white rounded border border-violet-300 py-0.5 text-xs text-violet-900 focus:outline-hidden focus:ring-1 focus:ring-violet-500"
            />
            <button
              type="button"
              disabled={customPage1Count >= questionCount}
              onClick={() => handleUpdateCustomCount(Math.min(questionCount, (customPage1Count || 24) + 1))}
              className="w-5 h-5 rounded-full bg-violet-200 hover:bg-violet-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-violet-900"
              title="১ম পেজে আরও ১টি প্রশ্ন বাড়ান"
            >
              +
            </button>
            <span className="text-[10px] text-violet-700 font-bold whitespace-nowrap">
              {isBn
                ? `টি (বাকি ${formatNumber(Math.max(0, questionCount - (customPage1Count || 0)), isBn)}টি ২য় পেজে)`
                : `qs (rest ${Math.max(0, questionCount - (customPage1Count || 0))} on p.2)`}
            </span>

            {/* Quick chips in toolbar */}
            <div className="hidden sm:flex items-center gap-1 border-l border-violet-300 pl-1.5 ml-0.5">
              {[10, 15, 20, 25, 30].filter((n) => n < questionCount).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handleUpdateCustomCount(cnt)}
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold cursor-pointer transition ${
                    customPage1Count === cnt
                      ? 'bg-violet-700 text-white'
                      : 'bg-white text-violet-800 border border-violet-200 hover:bg-violet-100'
                  }`}
                >
                  {isBn ? `${formatNumber(cnt, isBn)}` : `${cnt}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleUpdateCustomCount(Math.ceil(questionCount / 2))}
                className="px-1.5 py-0.2 rounded text-[10px] font-bold cursor-pointer bg-white text-indigo-800 border border-indigo-200 hover:bg-indigo-100"
              >
                {isBn ? 'অর্ধেক' : 'Half'}
              </button>
            </div>
          </div>
        )}

        {/* Custom Page 2 Question Stepper Controller */}
        {(layoutMode === 'custom' || isBooklet) && (totalPages >= 2 || isBooklet) && questionCount > effectiveP1 && (
          <div className="flex items-center gap-1.5 bg-indigo-50 text-indigo-950 px-2.5 py-1 rounded-full border-2 border-indigo-400 shadow-xs animate-in fade-in flex-wrap">
            <span className="font-bold text-[11px] text-indigo-900">
              {isBn ? '২য় পেজে:' : 'Page 2:'}
            </span>
            <button
              type="button"
              disabled={effectiveP2 <= 1}
              onClick={() => handleUpdatePage2Count(Math.max(1, effectiveP2 - 1))}
              className="w-5 h-5 rounded-full bg-indigo-200 hover:bg-indigo-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-indigo-900"
              title={isBn ? '২য় পেজ থেকে ১টি প্রশ্ন কমান (৩য় পেজে পাঠান)' : 'Push 1 to Page 3'}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={Math.max(1, questionCount - effectiveP1)}
              value={effectiveP2 || ''}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  handleUpdatePage2Count(Math.min(questionCount - effectiveP1, Math.max(1, val)));
                }
              }}
              className="w-11 text-center font-black bg-white rounded border border-indigo-300 py-0.5 text-xs text-indigo-900 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="button"
              disabled={effectiveP1 + effectiveP2 >= questionCount}
              onClick={() => handleUpdatePage2Count(Math.min(questionCount - effectiveP1, effectiveP2 + 1))}
              className="w-5 h-5 rounded-full bg-indigo-200 hover:bg-indigo-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-indigo-900"
              title={isBn ? '২য় পেজে আরও ১টি প্রশ্ন বাড়ান (৩য় পেজ থেকে আনুন)' : 'Pull 1 to Page 2'}
            >
              +
            </button>
            <span className="text-[10px] text-indigo-700 font-bold whitespace-nowrap">
              {isBn
                ? `টি (৩য় পেজে: ${formatNumber(effectiveP3, isBn)}টি)`
                : `qs (P.3: ${effectiveP3})`}
            </span>
          </div>
        )}

        {/* Custom Page 3 & Page 4 Question Stepper Controller */}
        {(layoutMode === 'custom' || isBooklet) && questionCount > effectiveP1 + effectiveP2 && (
          <div className="flex items-center gap-1.5 bg-amber-50 text-amber-950 px-2.5 py-1 rounded-full border-2 border-amber-400 shadow-xs animate-in fade-in flex-wrap">
            <span className="font-bold text-[11px] text-amber-900">
              {isBn ? '৩য় পেজে:' : 'Page 3:'}
            </span>
            <button
              type="button"
              disabled={effectiveP3 <= 1}
              onClick={() => handleUpdatePage3Count(Math.max(1, effectiveP3 - 1))}
              className="w-5 h-5 rounded-full bg-amber-200 hover:bg-amber-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-amber-900"
              title={isBn ? '৩য় পেজ থেকে ১টি প্রশ্ন কমান (৪র্থ পেজে পাঠান)' : 'Push 1 to Page 4'}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={Math.max(1, questionCount - effectiveP1 - effectiveP2)}
              value={effectiveP3 || ''}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  handleUpdatePage3Count(
                    Math.min(questionCount - effectiveP1 - effectiveP2, Math.max(1, val))
                  );
                }
              }}
              className="w-11 text-center font-black bg-white rounded border border-amber-300 py-0.5 text-xs text-amber-900 focus:outline-hidden focus:ring-1 focus:ring-amber-500"
            />
            <button
              type="button"
              disabled={effectiveP1 + effectiveP2 + effectiveP3 >= questionCount}
              onClick={() =>
                handleUpdatePage3Count(
                  Math.min(questionCount - effectiveP1 - effectiveP2, effectiveP3 + 1)
                )
              }
              className="w-5 h-5 rounded-full bg-amber-200 hover:bg-amber-300 disabled:opacity-40 flex items-center justify-center font-black text-xs cursor-pointer active:scale-95 transition-all text-amber-900"
              title={isBn ? '৩য় পেজে আরও ১টি প্রশ্ন বাড়ান (৪র্থ পেজ থেকে আনুন)' : 'Pull 1 to Page 3'}
            >
              +
            </button>
            <span className="text-[10px] text-amber-800 font-bold whitespace-nowrap">
              {isBn
                ? `টি (৪র্থ পেজে বাকি: ${formatNumber(effectiveP4, isBn)}টি)`
                : `qs (rest ${effectiveP4} on P.4)`}
            </span>
          </div>
        )}

        {/* Landscape Mode Switcher */}
        {isLandscape && (
          <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-emerald-400 shadow-2xs flex-wrap">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings &&
                onUpdateSettings({ ...settings, landscapeMode: 'continuous' })
              }
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                (settings.landscapeMode || 'continuous') === 'continuous'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="১টি একক প্রশ্নপত্র: বাম কলাম থেকে ডান কলামে ধারাবাহিক প্রশ্ন বয়ে যাবে"
            >
              {isBn ? '১টি একক প্রশ্নপত্র (২ কলাম)' : '1 Single Paper (Continuous)'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings &&
                onUpdateSettings({ ...settings, landscapeMode: 'booklet' })
              }
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                settings.landscapeMode === 'booklet'
                  ? 'bg-amber-600 text-white shadow-2xs ring-2 ring-amber-300'
                  : 'text-amber-900 bg-amber-50 hover:bg-amber-100'
              }`}
              title="Foldable A4 Landscape Booklet Format: মোট ৪ পৃষ্ঠা ([Page 4 | Page 1] এবং [Page 2 | Page 3]), মাঝখান দিয়ে ভাঁজ করে বইয়ের মতো ব্যবহারের জন্য"
            >
              {isBn ? '📖 ৪-পৃষ্ঠার বুকলেট (Booklet)' : '📖 4-Page Booklet'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings &&
                onUpdateSettings({ ...settings, landscapeMode: 'duplicate' })
              }
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                settings.landscapeMode === 'duplicate'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
              title="২টি ডবল কপি: ১ পেজে ২টি কপি, মাঝখানে কাটার লাইন"
            >
              {isBn ? '২টি ডবল কপি' : '2-Up Duplicate'}
            </button>
          </div>
        )}

        {/* Quick Instant Font Switcher */}
        <div className="flex items-center gap-1.5 bg-white/95 py-1 px-3 rounded-full border border-slate-300 shadow-2xs">
          <span className="text-slate-600 font-bold">{isBn ? 'ফন্ট:' : 'Font:'}</span>
          <select
            value={currentFont}
            onChange={(e) => {
              const val = e.target.value;
              setCurrentFont(val);
              if (onUpdateSettings) {
                onUpdateSettings({ ...settings, fontFamily: val as any });
              }
            }}
            className="bg-transparent text-slate-900 font-bold text-[11px] focus:outline-hidden cursor-pointer"
          >
            <option value="hind">হিন্দ শিলিগুড়ি (Hind Siliguri - আদর্শ প্রশ্নপত্র)</option>
            <option value="anek">অনেক বাংলা (Anek Bangla - আধুনিক)</option>
            <option value="baloo">বালু দা ২ (Baloo Da 2 - স্পষ্ট)</option>
            <option value="serif">নোতো সেরিফ (Noto Serif - ক্লাসিক বই)</option>
            <option value="noto_sans">নোতো সান্স (Noto Sans)</option>
            <option value="tiro">তিরো বাংলা (Tiro Bangla)</option>
          </select>
        </div>

        {/* Quick Dag Nong Language & Format Switcher */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-blue-400 shadow-2xs">
          <span className="text-blue-900 font-bold px-1 text-[11px] flex items-center gap-1">
            <span>🔢</span>
            <span>{isBn ? 'দাগ নং:' : 'Num:'}</span>
          </span>

          {/* Bengali Language Option */}
          <button
            type="button"
            onClick={() => {
              if (!onUpdateSettings) return;
              const nextSubStyle = (settings.subNumberingStyle === 'alpha' ? 'bengali' : settings.subNumberingStyle) || 'bengali';
              onUpdateSettings({
                ...settings,
                numberingLanguage: 'bn',
                subNumberingStyle: nextSubStyle,
              });
            }}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
              (settings.numberingLanguage || 'bn') === 'bn'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="বাংলা দাগ নম্বর: ১, ২, ৩... অথবা (ক), (খ), (গ)..."
          >
            <span>🇮🇳</span>
            <span>{isBn ? 'বাংলা' : 'Bangla'}</span>
          </button>

          {/* English Language Option */}
          <button
            type="button"
            onClick={() => {
              if (!onUpdateSettings) return;
              const nextSubStyle = (settings.subNumberingStyle === 'bengali' ? 'alpha' : settings.subNumberingStyle) || 'alpha';
              onUpdateSettings({
                ...settings,
                numberingLanguage: 'en',
                subNumberingStyle: nextSubStyle,
              });
            }}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
              settings.numberingLanguage === 'en'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="English question numbers: 1, 2, 3... or (a), (b), (c)..."
          >
            <span>🇬🇧</span>
            <span>{isBn ? 'ইংরেজি (English)' : 'English'}</span>
          </button>

          <span className="text-slate-300 font-thin px-0.5">|</span>

          {/* Format Sub-numbers */}
          <button
            type="button"
            onClick={() =>
              onUpdateSettings &&
              onUpdateSettings({ ...settings, numberingFormat: 'sub_numbers' })
            }
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              (settings.numberingFormat || 'sub_numbers') === 'sub_numbers'
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title={
              (settings.numberingLanguage || 'bn') === 'bn'
                ? 'বিভাগভিত্তিক উপ-দাগ নং: (ক), (খ), (গ)...'
                : 'Section sub-numbers: (a), (b), (c)...'
            }
          >
            {(settings.numberingLanguage || 'bn') === 'bn' ? '(ক), (খ) ছবির মতো' : '(a), (b) Sub'}
          </button>

          {/* Format Continuous */}
          <button
            type="button"
            onClick={() =>
              onUpdateSettings &&
              onUpdateSettings({ ...settings, numberingFormat: 'continuous' })
            }
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.numberingFormat === 'continuous'
                ? 'bg-slate-800 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title={
              (settings.numberingLanguage || 'bn') === 'bn'
                ? 'ধারাবাহিক দাগ নং: ১, ২, ৩... ১৪'
                : 'Continuous numbers: 1, 2, 3... 14'
            }
          >
            {(settings.numberingLanguage || 'bn') === 'bn' ? '১, ২, ৩ ধারাবাহিক' : '1, 2, 3 Continuous'}
          </button>
        </div>

        {/* Quick MCQ Options Placement Switcher (প্রশ্নের নিচে vs প্রশ্নের পাশাপাশি) */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border-2 border-emerald-500 shadow-2xs">
          <span className="text-emerald-950 font-bold px-1.5 text-[11px] flex items-center gap-1">
            <span>🔘</span>
            <span>{isBn ? 'অপশন (ক, খ, গ):' : 'MCQ Options:'}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              if (onUpdateSettings) {
                onUpdateSettings({ ...settings, mcqOptionsLayout: 'below' });
              }
              if (onUpdatePaper) {
                const updatedMap: Record<string, Question> = {};
                Object.entries(paper.questionsMap || {}).forEach(([k, v]) => {
                  updatedMap[k] = { ...v, optionsLayout: 'below' };
                });
                onUpdatePaper({
                  ...paper,
                  settings: { ...settings, mcqOptionsLayout: 'below' },
                  questionsMap: updatedMap,
                });
              }
            }}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
              (settings.mcqOptionsLayout || 'below') === 'below'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title={isBn ? 'ছবির মতো প্রশ্নের নিচে অপশনগুলো সাজান' : 'Place MCQ options below question'}
          >
            <span>⤵️</span>
            <span>{isBn ? 'প্রশ্নের নিচে (ছবির মতো)' : 'Below Question'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onUpdateSettings) {
                onUpdateSettings({ ...settings, mcqOptionsLayout: 'inline' });
              }
              if (onUpdatePaper) {
                const updatedMap: Record<string, Question> = {};
                Object.entries(paper.questionsMap || {}).forEach(([k, v]) => {
                  updatedMap[k] = { ...v, optionsLayout: 'inline' };
                });
                onUpdatePaper({
                  ...paper,
                  settings: { ...settings, mcqOptionsLayout: 'inline' },
                  questionsMap: updatedMap,
                });
              }
            }}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
              settings.mcqOptionsLayout === 'inline'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title={isBn ? 'প্রশ্নের ঠিক ডানপাশে একই লাইনে অপশনগুলো পাশাপাশি সাজান' : 'Place MCQ options beside question on the same line'}
          >
            <span>↔️</span>
            <span>{isBn ? 'প্রশ্নের পাশাপাশি (একই লাইনে)' : 'Beside Question (Inline)'}</span>
          </button>
        </div>

        {/* Quick Instant Font Size Switcher for Bold Crisp Printing */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-purple-300 shadow-2xs">
          <span className="text-slate-700 font-bold px-1">{isBn ? 'লেখার সাইজ:' : 'Size:'}</span>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, fontSize: 'sm' })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.fontSize === 'sm'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="ছোট ফন্ট সাইজ (বেশি প্রশ্ন এটে যায়)"
          >
            {isBn ? 'ছোট' : 'Small'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, fontSize: 'md' })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              (settings.fontSize || 'md') === 'md'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="মাঝারি স্বাভাবিক ফন্ট সাইজ"
          >
            {isBn ? 'মাঝারি' : 'Medium'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, fontSize: 'lg' })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.fontSize === 'lg'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="বড় ও স্পষ্ট লেখা - প্রিন্ট করার পর সেরা স্পষ্টতা"
          >
            {isBn ? 'বড়' : 'Large'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, fontSize: 'xl' })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.fontSize === 'xl'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="খুব বড় ও আকর্ষণীয় লেখা"
          >
            {isBn ? 'খুব বড় (XL)' : 'XL'}
          </button>
        </div>

        {/* Quick Logo Toggle (On / Off) */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-slate-300 shadow-2xs">
          <span className="text-slate-700 font-bold px-1">{isBn ? 'লোগো:' : 'Logo:'}</span>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, showLogo: false })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              !settings.showLogo
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="লোগো দেখাবে না"
          >
            {isBn ? 'বন্ধ' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, showLogo: true })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.showLogo
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="লোগো দেখাবে (যদি আপলোড করা থাকে)"
          >
            {isBn ? 'চালু' : 'On'}
          </button>
        </div>

        {/* Quick Cut Line & Scissors Toggle */}
        <div className="flex items-center gap-1 bg-white/95 p-1 rounded-full border border-amber-300 shadow-2xs">
          <span className="text-slate-700 font-bold px-1">{isBn ? 'কাটার দাগ:' : 'Cut Line:'}</span>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, showCutLine: false, showCutScissors: false })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.showCutLine === false
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="মাঝখানে কাটার দাগ বন্ধ"
          >
            {isBn ? 'দাগ বন্ধ' : 'No Line'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, showCutLine: true, showCutScissors: false })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.showCutLine !== false && settings.showCutScissors !== true
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="মাঝখানে শুধু সোজা দাগ থাকবে, কোনো কাঁচির ছবি থাকবে না (পিডিএফ ও প্রিন্টের জন্য সেরা)"
          >
            {isBn ? 'শুধু দাগ (কাঁচি অফ)' : 'Line Only (No ✂)'}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings && onUpdateSettings({ ...settings, showCutLine: true, showCutScissors: true })}
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
              settings.showCutLine !== false && settings.showCutScissors === true
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="মাঝখানে কাটার দাগ ও কাঁচির ছবি সহ চালু"
          >
            {isBn ? 'কাঁচি সহ (✂)' : 'With ✂'}
          </button>
        </div>

        {/* Toggle In-Sheet Split Buttons */}
        <button
          type="button"
          onClick={() => setShowInPaperSplitButtons(!showInPaperSplitButtons)}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border flex items-center gap-1 ${
            showInPaperSplitButtons
              ? 'bg-violet-50 text-violet-800 border-violet-300 shadow-2xs'
              : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50'
          }`}
          title={isBn ? 'প্রশ্নের পাশে থাকা "✂️ পেজ ভাগ" বাটন দেখান বা লুকান' : 'Show or hide in-sheet split buttons'}
        >
          <span>✂️</span>
          <span>{showInPaperSplitButtons ? (isBn ? 'ভাগ বাটন: চালু' : 'Split: On') : (isBn ? 'ভাগ বাটন: বন্ধ' : 'Split: Off')}</span>
        </button>

        {/* ✏️ Direct Header Edit Action Button */}
        <button
          type="button"
          onClick={handleOpenHeaderModal}
          className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:scale-95 text-white font-bold py-1 px-3.5 rounded-full shadow-xs cursor-pointer text-[11px] transition-all"
          title={isBn ? 'স্কুল, পরীক্ষার নাম, শ্রেণি, বিষয়, সময়, পূর্ণমান ও নির্দেশনা এডিট করুন' : 'Edit School, Exam, Class, Subject, Time, Full Marks'}
        >
          <span>✏️</span>
          <span>{isBn ? 'হেডার এডিট করুন' : 'Edit Header'}</span>
        </button>

        {/* Direct Native Vector Print Button */}
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 active:scale-95 text-white font-bold py-1 px-3.5 rounded-full shadow-xs cursor-pointer text-[11px] transition-all"
          title="সরাসরি প্রিন্ট করুন (100% স্পষ্ট ভেক্টর কোয়ালিটি)"
        >
          <span>🖨️</span>
          <span>{isBn ? 'সরাসরি প্রিন্ট' : 'Direct Print'}</span>
        </button>
      </div>

      {/* Sticky Horizontal Page Navigator for Mobile/Tablet Editing (Lets user jump smoothly between Page 2/4 on Left and Page 1/3 on Right) */}
      <div
        data-no-print="true"
        className={`no-print print:hidden sticky top-16 z-30 mb-2.5 w-full flex flex-wrap items-center justify-center gap-1.5 bg-white/95 backdrop-blur-md px-2.5 py-2 rounded-xl border border-slate-300 shadow-md text-[11px] font-bold ${
          isLandscape ? '' : 'lg:hidden'
        }`}
      >
        <button
          type="button"
          onClick={() => scrollPreviewTo('left')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer active:scale-95 ${
            previewScrollSide === 'left'
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span>◀</span>
          <span>
            {isBooklet
              ? isBn
                ? 'বাম দিক (৪র্থ ও ২য় পেজ)'
                : 'Left (Pages 4 & 2)'
              : isLandscape
              ? isBn
                ? 'বাম কলাম (১ম পাতা)'
                : 'Left Column'
              : isBn
              ? 'বাম দিক দেখুন'
              : 'Scroll Left'}
          </span>
        </button>
        {isLandscape && (
          <button
            type="button"
            onClick={() => scrollPreviewTo('center')}
            className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer active:scale-95 ${
              previewScrollSide === 'center'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {isBooklet ? (isBn ? 'মাঝখান (ভাঁজ)' : 'Center Fold') : isBn ? 'মাঝখান' : 'Center'}
          </button>
        )}
        <button
          type="button"
          onClick={() => scrollPreviewTo('right')}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer active:scale-95 ${
            previewScrollSide === 'right'
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <span>
            {isBooklet
              ? isBn
                ? 'ডান দিক (১ম ও ৩য় পেজ)'
                : 'Right (Pages 1 & 3)'
              : isLandscape
              ? isBn
                ? 'ডান কলাম (২য় পাতা)'
                : 'Right Column'
              : isBn
              ? 'ডান দিক দেখুন'
              : 'Scroll Right'}
          </span>
          <span>▶</span>
        </button>
      </div>

      {/* Dedicated block-level horizontal scroll viewport: guarantees left-side pages (Page 2 & Page 4) start at x=0 and are 100% scrollable & visible on mobile */}
      <div
        ref={previewScrollRef}
        onScroll={handlePreviewHorizontalScroll}
        className="w-full overflow-x-auto pb-3"
        style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
      >
        {/* Outer wrapper target containing all A4 printable page sheets */}
        <div id={containerId} className="space-y-6 w-fit mx-auto px-1">
        {pages.map((pageData) => {
          const isFirstPage = pageData.pageNumber === 1;
          const isLastPage = pageData.pageNumber === totalPages;
          const sheetWidthClass = isLandscape ? 'w-[1123px]' : 'w-[794px]';
          const sheetHeightClass = isLandscape ? 'h-[794px]' : 'h-[1123px]';
          const frameHeightClass = isLandscape ? 'h-[760px]' : 'h-[1090px]';

          return (
            <React.Fragment key={pageData.pageNumber}>
              {/* Booklet Imposition Visual Guide Banner (Screen Only - Never Printed in PDF) */}
              {isBooklet && (
                <div
                  data-no-print="true"
                  className="no-print print:hidden w-[1123px] mx-auto mb-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-900 via-amber-800 to-amber-900 text-white shadow-md flex items-center justify-between text-xs font-bold border border-amber-500/40"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-black">
                      {pageData.pageNumber === 1
                        ? (isBn ? '১ম প্রিন্ট শিট • সামনের পিঠ (Front Side)' : 'Print Sheet 1 • Front Side')
                        : (isBn ? '২য় প্রিন্ট শিট • পিছনের পিঠ (Back Side - Duplex)' : 'Print Sheet 2 • Back Side (Duplex)')}
                    </span>
                    <span className="text-amber-100">
                      {pageData.pageNumber === 1
                        ? (isBn
                            ? 'বাম পাশে: Page 4 (চতুর্থ পাতা)  |  মাঝখানে ভাঁজ (Center Fold)  |  ডান পাশে: Page 1 (প্রথম পাতা - মূল হেডার)'
                            : 'Left Side: Page 4  |  Center Fold  |  Right Side: Page 1 (Front Cover Header)')
                        : (isBn
                            ? 'বাম পাশে: Page 2 (দ্বিতীয় পাতা)  |  মাঝখানে ভাঁজ (Center Fold)  |  ডান পাশে: Page 3 (তৃতীয় পাতা)'
                            : 'Left Side: Page 2  |  Center Fold  |  Right Side: Page 3')}
                    </span>
                  </div>
                  <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full text-amber-200 font-semibold">
                    {isBn ? 'Both Sides (Duplex) প্রিন্ট করে মাঝখানে ভাঁজ করুন' : 'Print Both Sides & Fold in Center'}
                  </span>
                </div>
              )}

              <div
                data-page-number={pageData.pageNumber}
                data-font={currentFont}
                data-orientation={isLandscape ? 'landscape' : 'portrait'}
                className={`a4-page-sheet bg-white text-slate-900 shadow-2xl mx-auto transition-all relative ${fontSizeClass} p-3 sm:p-4 ${sheetWidthClass} ${sheetHeightClass}`}
                style={{
                  boxSizing: 'border-box',
                  color: '#0f172a',
                  backgroundColor: '#ffffff',
                  fontFamily: activeFontCss,
                  WebkitFontSmoothing: 'antialiased',
                  MozOsxFontSmoothing: 'grayscale',
                  textRendering: 'optimizeLegibility',
                }}
              >
                {/* --- A4 LANDSCAPE LAYOUT --- */}
                {isLandscape ? (
                  isBooklet ? (
                    /* FOLDABLE A4 LANDSCAPE 4-PAGE BOOKLET MODE:
                       Sheet 1 (Front): Left = Page 4, Right = Page 1
                       Sheet 2 (Back):  Left = Page 2, Right = Page 3
                       With generous 44px Center Fold Spine Gutter so no text or number ever falls into the fold! */
                    <div
                      className="flex-1 w-full h-full flex flex-row items-stretch justify-between relative bg-white box-border"
                      style={{ height: '100%', boxSizing: 'border-box' }}
                    >
                      {/* LEFT HALF-PAGE OF SHEET (Sheet 1 -> Page 4, Sheet 2 -> Page 2) */}
                      <div
                        className="h-full flex flex-col justify-between border-2 border-slate-900 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-white relative rounded-xs box-border overflow-hidden"
                        style={{ width: 'calc(50% - 22px)', maxWidth: 'calc(50% - 22px)', boxSizing: 'border-box', maxHeight: '100%' }}
                      >
                        {settings.showWatermark && isWatermarkUnlocked && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                            <span className="text-6xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                              {schoolProfile.schoolName || 'EXAM PAPER'}
                            </span>
                          </div>
                        )}
                        {renderLandscapeColumn(
                          pageData.leftColumnItems || [],
                          false,
                          pageData.pageNumber,
                          totalPages,
                          1,
                          pageData.leftLogicalPageNum || (pageData.pageNumber === 1 ? 4 : 2),
                          4
                        )}
                      </div>

                      {/* GENEROUS 44px CENTER FOLD SPINE GUTTER (ভাঁজের জায়গা) */}
                      <div
                        className="shrink-0 flex flex-col items-center justify-between py-1 select-none pointer-events-none relative"
                        style={{ width: '44px', boxSizing: 'border-box' }}
                      >
                        {showCutLine ? (
                          <>
                            <div className="h-2" />
                            <div className="w-0 flex-1 border-r border-dashed border-slate-400 my-1 relative flex items-center justify-center">
                              <span
                                data-no-print="true"
                                className="no-print print:hidden text-[8px] text-slate-400 font-bold tracking-widest rotate-90 whitespace-nowrap bg-white py-1.5 px-0.5"
                              >
                                {isBn ? 'ভাঁজের দাগ • FOLD LINE' : 'CENTER FOLD'}
                              </span>
                            </div>
                            <div className="h-2" />
                          </>
                        ) : (
                          <div className="w-0 flex-1 my-1" />
                        )}
                      </div>

                      {/* RIGHT HALF-PAGE OF SHEET (Sheet 1 -> Page 1, Sheet 2 -> Page 3) */}
                      <div
                        className="h-full flex flex-col justify-between border-2 border-slate-900 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-white relative rounded-xs box-border overflow-hidden"
                        style={{ width: 'calc(50% - 22px)', maxWidth: 'calc(50% - 22px)', boxSizing: 'border-box', maxHeight: '100%' }}
                      >
                        {settings.showWatermark && isWatermarkUnlocked && (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                            <span className="text-6xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                              {schoolProfile.schoolName || 'EXAM PAPER'}
                            </span>
                          </div>
                        )}
                        {renderLandscapeColumn(
                          pageData.rightColumnItems || [],
                          pageData.pageNumber === 1,
                          pageData.pageNumber,
                          totalPages,
                          2,
                          pageData.rightLogicalPageNum || (pageData.pageNumber === 1 ? 1 : 3),
                          4
                        )}
                      </div>
                    </div>
                  ) : isDuplicate ? (
                  /* 2-UP DUPLICATE MODE: Two distinct, completely boxed question papers with central cutting gutter */
                  <div
                    className="flex-1 w-full h-full flex flex-row items-stretch justify-between relative bg-white box-border"
                    style={{ height: '100%', boxSizing: 'border-box' }}
                  >
                    {/* COPY 1: Left Complete Boxed Question Paper */}
                    <div
                      className="h-full flex flex-col justify-between border-2 border-slate-900 p-2.5 sm:p-3 bg-white relative rounded-xs box-border overflow-hidden"
                      style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)', boxSizing: 'border-box', maxHeight: '100%' }}
                    >
                      {/* Optional Watermark */}
                      {settings.showWatermark && isWatermarkUnlocked && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                          <span className="text-6xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                            {schoolProfile.schoolName || 'EXAM PAPER'}
                          </span>
                        </div>
                      )}
                      {renderLandscapeColumn(
                        pageData.leftColumnItems || pageData.items,
                        isFirstPage,
                        pageData.pageNumber,
                        totalPages,
                        1
                      )}
                    </div>

                    {/* CENTER CUTTING GUTTER with Scissor / Line Guideline */}
                    <div
                      className="shrink-0 flex flex-col items-center justify-between py-1 select-none pointer-events-none relative"
                      style={{ width: '30px', boxSizing: 'border-box' }}
                    >
                      {showCutLine ? (
                        <>
                          {showCutScissors ? (
                            <span data-scissor="true" className="scissor-icon text-[13px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                          ) : (
                            <div className="h-2" />
                          )}
                          <div className="w-0 flex-1 border-r-2 border-dashed border-slate-400 my-1 relative flex items-center justify-center">
                            {showCutScissors && (
                              <span data-scissor="true" className="scissor-icon text-[8.5px] text-slate-500 font-bold tracking-widest rotate-90 whitespace-nowrap bg-white py-2 px-0.5">
                                {isBn ? 'কাটার দাগ • CUT HERE' : 'CUT HERE'}
                              </span>
                            )}
                          </div>
                          {showCutScissors ? (
                            <span data-scissor="true" className="scissor-icon text-[13px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                          ) : (
                            <div className="h-2" />
                          )}
                        </>
                      ) : (
                        <div className="w-0 flex-1 border-r border-slate-200/40 my-1" />
                      )}
                    </div>

                    {/* COPY 2: Right Complete Boxed Question Paper */}
                    <div
                      className="h-full flex flex-col justify-between border-2 border-slate-900 p-2.5 sm:p-3 bg-white relative rounded-xs box-border overflow-hidden"
                      style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)', boxSizing: 'border-box', maxHeight: '100%' }}
                    >
                      {/* Optional Watermark */}
                      {settings.showWatermark && isWatermarkUnlocked && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                          <span className="text-6xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                            {schoolProfile.schoolName || 'EXAM PAPER'}
                          </span>
                        </div>
                      )}
                      {renderLandscapeColumn(
                        pageData.rightColumnItems || pageData.items,
                        isFirstPage,
                        pageData.pageNumber,
                        totalPages,
                        2
                      )}
                    </div>
                  </div>
                ) : (
                  /* CONTINUOUS 2-COLUMN MODE: Single paper with crisp outer border and solid vertical column divider */
                  <div
                    className={`border-2 border-slate-900 p-2.5 sm:p-3 flex flex-col justify-between ${frameHeightClass} relative bg-white box-border overflow-hidden`}
                    style={{ boxSizing: 'border-box', maxHeight: '100%' }}
                  >
                    {/* Optional Watermark */}
                    {settings.showWatermark && isWatermarkUnlocked && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                        <span className="text-7xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                          {schoolProfile.schoolName || 'EXAM PAPER'}
                        </span>
                      </div>
                    )}
                    <div className="flex-1 w-full h-full flex flex-row items-stretch justify-between box-border min-h-0">
                      {/* Left Column */}
                      <div
                        className="pr-2.5 flex flex-col justify-between h-full min-h-0 box-border overflow-hidden"
                        style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)', boxSizing: 'border-box' }}
                      >
                        {renderLandscapeColumn(
                          pageData.leftColumnItems || pageData.items,
                          isFirstPage,
                          pageData.pageNumber,
                          totalPages,
                          1
                        )}
                      </div>

                      {/* Middle Dividing Column / Cutting Guideline */}
                      <div
                        className="shrink-0 flex flex-col items-center justify-between py-1 select-none pointer-events-none relative"
                        style={{ width: '30px', boxSizing: 'border-box' }}
                      >
                        {showCutLine ? (
                          <>
                            {showCutScissors ? (
                              <span data-scissor="true" className="scissor-icon text-[12px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                            ) : (
                              <div className="h-2" />
                            )}
                            <div className="w-0 flex-1 border-r-2 border-dashed border-slate-400 my-1 relative flex items-center justify-center">
                              {showCutScissors && (
                                <span data-scissor="true" className="scissor-icon text-[8.5px] text-slate-500 font-bold tracking-widest rotate-90 whitespace-nowrap bg-white py-2 px-0.5">
                                  {isBn ? 'কাটার দাগ • CUT HERE' : 'CUT HERE'}
                                </span>
                              )}
                            </div>
                            {showCutScissors ? (
                              <span data-scissor="true" className="scissor-icon text-[12px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                            ) : (
                              <div className="h-2" />
                            )}
                          </>
                        ) : (
                          <div className="w-0 flex-1 border-r-2 border-slate-300 my-1" />
                        )}
                      </div>

                      {/* Right Column */}
                      <div
                        className="pl-2.5 flex flex-col justify-between h-full min-h-0 box-border overflow-hidden"
                        style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)', boxSizing: 'border-box' }}
                      >
                        {renderLandscapeColumn(
                          pageData.rightColumnItems || pageData.items,
                          isFirstPage,
                          pageData.pageNumber,
                          totalPages,
                          2
                        )}
                      </div>
                    </div>
                  </div>
                )
              ) : (
                /* --- PORTRAIT SINGLE COLUMN LAYOUT --- */
                <div
                  className={`border-2 border-slate-900 p-3 sm:p-4 pb-3 flex flex-col justify-between ${frameHeightClass} relative bg-white box-border overflow-hidden`}
                  style={{ boxSizing: 'border-box' }}
                >
                  {/* Optional Watermark */}
                  {settings.showWatermark && isWatermarkUnlocked && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-5 overflow-hidden">
                      <span className="text-7xl font-extrabold uppercase transform -rotate-45 tracking-widest text-slate-800 text-center">
                        {schoolProfile.schoolName || 'EXAM PAPER'}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 flex flex-col min-h-0">
                    {/* PAGE 1: 6 EXACT VECTOR HEADERS & STUDENT DETAILS */}
                    {isFirstPage && (
                      <div className="shrink-0 mb-2">
                        <RoyalHeaderBanner
                          schoolProfile={schoolProfile}
                          paper={paper}
                          lang={settings.language || 'bn'}
                          isLandscape={false}
                          onEditHeader={handleOpenHeaderModal}
                          formatOverride={settings.headerFormat}
                        />
                        {settings.showStudentInfo && (
                          <div className="py-1 border-t-2 border-b border-slate-900 text-[11px] sm:text-xs font-semibold text-slate-900 flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                              <span className="shrink-0">Name:</span>
                              <span className="border-b border-slate-700 flex-1 inline-block h-3.5" />
                            </div>
                            <div className="flex items-center gap-1.5 w-32 sm:w-36 shrink-0 whitespace-nowrap">
                              <span className="shrink-0 font-bold">Roll No.:</span>
                              <span className="border-b border-slate-700 flex-1 inline-block h-3.5" />
                            </div>
                            <div className="flex items-center gap-1.5 w-28 sm:w-32 shrink-0 whitespace-nowrap">
                              <span className="shrink-0">Section:</span>
                              <span className="border-b border-slate-700 flex-1 inline-block h-3.5" />
                            </div>
                            <div className="flex items-center gap-1.5 w-32 sm:w-36 shrink-0 whitespace-nowrap">
                              <span className="shrink-0">Date:</span>
                              <span className="border-b border-slate-700 flex-1 inline-block h-3.5" />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* PAGE 2+: COMPACT CONTINUATION HEADER */}
                    {!isFirstPage && (
                      <div className="flex items-center justify-between pb-1.5 border-b-2 border-slate-900 mb-2 text-xs font-bold text-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-[#1e3a8a] uppercase font-black tracking-wide">
                            {schoolProfile.schoolName || 'MATHMATE HIGH SCHOOL'}
                          </span>
                          <span>•</span>
                          <span>{paper.examName}</span>
                          <span>•</span>
                          <span>{paper.subject}</span>
                        </div>
                        <div className="bg-slate-100 px-2 py-0.5 rounded border border-slate-300 text-[11px] font-semibold text-slate-700">
                          {isBn
                            ? `পাতা ${formatNumber(pageData.pageNumber, isBn)} / ${formatNumber(totalPages, isBn)}`
                            : `Page ${pageData.pageNumber} of ${totalPages}`}
                        </div>
                      </div>
                    )}

                    {/* Page Transfer Banner for Page 2 / Page 3 */}
                    {!isFirstPage && renderPageTransferHeader(pageData.pageNumber)}

                    {/* RENDER ITEMS FOR THIS SPECIFIC PAGE */}
                    {settings.twoColumnLayout ? (
                      <div className="flex-1 w-full flex flex-row items-stretch justify-between box-border">
                        {/* Left Column */}
                        <div
                          className="pr-2.5 flex flex-col justify-between h-full box-border"
                          style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)' }}
                        >
                          <div className="space-y-1">
                            {groupItemsForRender(pageData.items.slice(0, Math.ceil(pageData.items.length / 2))).map((group, idx) => {
                              if (group.type === 'section_header') {
                                const item = group.headerItem!;
                                const isAcademic = settings.exactExamMode !== false;
                                const showUnderline = Boolean(settings.showSectionUnderline);
                                return (
                                  <div key={`sec-head-left-${item.section.id}-${idx}`} className="pt-1.5 pb-0.5">
                                    <div className={`${isAcademic ? `bg-transparent ${showUnderline ? 'border-b-2 border-slate-900 pb-0.5' : 'pb-0.5'} px-0` : 'bg-[#e0f2fe] text-[#0369a1] py-1 px-2 rounded-xs border border-[#bae6fd]'} flex items-center justify-between`}>
                                      <div className="text-left font-black text-xs sm:text-sm text-black flex-1 tracking-wide">
                                        <span>{formatSectionTitleNumbering(item.section.title, numLang)}</span>
                                      </div>
                                      <div className={`shrink-0 text-right font-black text-xs sm:text-sm ${isAcademic ? 'text-black' : 'text-[#0369a1]'} ml-1`}>
                                        <span>[{item.marksFormula}]</span>
                                      </div>
                                    </div>
                                    {shouldShowSectionInstructions(item.section.title, item.section.instructions) && (
                                      <div className="text-[11.5px] text-black font-semibold text-center mt-0.5 mb-1 px-1">
                                        <MathFormattedText text={item.section.instructions || ''} />
                                      </div>
                                    )}
                                  </div>
                                );
                              }

                              if (group.type === 'inline_row') {
                                return (
                                  <div
                                    key={`inline-row-left-${idx}`}
                                    className={`flex flex-wrap items-baseline gap-x-5 gap-y-1 py-1 ${qTextSize} text-black leading-normal`}
                                  >
                                    {group.inlineItems?.map((subItem) => {
                                      const subQ = subItem.question;
                                      const allQItems = allItems.filter((it) => it.type === 'question');
                                      const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === subQ.id);
                                      const shouldShowIndividualMark = subQ.marks && subQ.marks > 1;

                                      return (
                                        <div key={`inline-left-q-${subQ.id}`} className="group/item relative inline-flex items-baseline gap-1 shrink-0 max-w-full">
                                          <span className={`font-black text-black shrink-0 min-w-[20px] text-left ${numTextSize}`}>
                                            {subItem.globalNum.endsWith('.') || subItem.globalNum.endsWith(')') ? subItem.globalNum : `${subItem.globalNum}.`}
                                          </span>
                                          <span className="font-semibold text-black">
                                            <MathFormattedText text={subQ.text} />
                                          </span>
                                          {shouldShowIndividualMark && (
                                            <span className="text-[10px] font-black text-black ml-1 whitespace-nowrap">
                                              [{formatNumber(subQ.marks, isNumBn)}]
                                            </span>
                                          )}
                                          {renderQuestionScissors(subItem, pageData.pageNumber, thisQGlobalIdx)}
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              }

                              const item = group.questionItem!;
                              const q = item.question;
                              const allQItems = allItems.filter((it) => it.type === 'question');
                              const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === q.id);
                              const sec = sections.find((s) => s.id === item.sectionId);
                              const isAcademic = settings.exactExamMode !== false;
                              const shouldHideIndividualMark = isAcademic && q.marks === 1 && sec && Boolean(sec.attemptCount);

                              return (
                                <div key={`q-left-${q.id}-${idx}`} className={`shrink-0 py-1 ${qTextSize} text-black leading-normal`}>
                                  <div className="flex items-start gap-1 justify-between">
                                    <div className="flex items-start gap-1 flex-1">
                                      <span className={`font-black text-black shrink-0 min-w-[22px] text-left ${numTextSize}`}>
                                        {item.globalNum.endsWith('.') || item.globalNum.endsWith(')') ? item.globalNum : `${item.globalNum}.`}
                                      </span>
                                      <div className="flex-1 text-black font-semibold text-justify">
                                        <span className="inline">
                                          <MathFormattedText text={q.text} />
                                        </span>
                                        {renderMcqOptionsInline(q, optTextSize)}
                                        {!shouldHideIndividualMark && q.marks && (
                                          <span className="text-[10.5px] font-black text-black ml-1 whitespace-nowrap">
                                            [{formatNumber(q.marks, isNumBn)}]
                                          </span>
                                        )}
                                        {q.imageUrl && (
                                          <div className="my-1 flex justify-center">
                                            <img
                                              src={q.imageUrl}
                                              alt="Question Diagram"
                                              crossOrigin="anonymous"
                                              className="max-h-24 max-w-[85%] object-contain border border-slate-400 rounded-sm bg-white p-1 shadow-2xs"
                                            />
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Interactive Scissors Controls */}
                                    {renderQuestionScissors(item, pageData.pageNumber, thisQGlobalIdx)}
                                  </div>
                                  {renderMcqOptionsBlock(q, optTextSize, true)}

                                  {/* Cutoff Marker Divider Banner */}
                                  {renderQuestionCutoff(thisQGlobalIdx, pageData.pageNumber)}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Middle Dividing Column / Cut Guideline */}
                        <div
                          className="shrink-0 flex flex-col items-center justify-between py-1 select-none pointer-events-none relative"
                          style={{ width: "30px", boxSizing: "border-box" }}
                        >
                          {showCutLine ? (
                            <>
                              {showCutScissors ? (
                                <span data-scissor="true" className="scissor-icon text-[12px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                              ) : (
                                <div className="h-2" />
                              )}
                              <div className="w-0 flex-1 border-r-2 border-dashed border-slate-400 my-1 relative flex items-center justify-center">
                                {showCutScissors && (
                                  <span data-scissor="true" className="scissor-icon text-[8px] text-slate-500 font-bold tracking-widest rotate-90 whitespace-nowrap bg-white py-1 px-0.5">
                                    {isBn ? "কাটার দাগ • CUT HERE" : "CUT HERE"}
                                  </span>
                                )}
                              </div>
                              {showCutScissors ? (
                                <span data-scissor="true" className="scissor-icon text-[12px] text-slate-700 font-mono leading-none bg-white px-0.5 z-10">✂</span>
                              ) : (
                                <div className="h-2" />
                              )}
                            </>
                          ) : (
                            <div className="w-0 flex-1 border-r-2 border-slate-300 my-1" />
                          )}
                        </div>

                        {/* Right Column */}
                        <div
                          className="pl-2.5 flex flex-col justify-between h-full box-border"
                          style={{ width: 'calc(50% - 15px)', maxWidth: 'calc(50% - 15px)' }}
                        >
                          <div className="space-y-1">
                            {groupItemsForRender(pageData.items.slice(Math.ceil(pageData.items.length / 2))).map((group, idx) => {
                              if (group.type === 'section_header') {
                                const item = group.headerItem!;
                                const isAcademic = settings.exactExamMode !== false;
                                const showUnderline = Boolean(settings.showSectionUnderline);
                                return (
                                  <div key={`sec-head-right-${item.section.id}-${idx}`} className="pt-1.5 pb-0.5">
                                    <div className={`${isAcademic ? `bg-transparent ${showUnderline ? 'border-b-2 border-slate-900 pb-0.5' : 'pb-0.5'} px-0` : 'bg-[#e0f2fe] text-[#0369a1] py-1 px-2 rounded-xs border border-[#bae6fd]'} flex items-center justify-between`}>
                                      <div className="text-left font-black text-xs sm:text-sm text-black flex-1 tracking-wide">
                                        <span>{formatSectionTitleNumbering(item.section.title, numLang)}</span>
                                      </div>
                                      <div className={`shrink-0 text-right font-black text-xs sm:text-sm ${isAcademic ? 'text-black' : 'text-[#0369a1]'} ml-1`}>
                                        <span>[{item.marksFormula}]</span>
                                      </div>
                                    </div>
                                    {shouldShowSectionInstructions(item.section.title, item.section.instructions) && (
                                      <div className="text-[11.5px] text-black font-semibold text-center mt-0.5 mb-1 px-1">
                                        <MathFormattedText text={item.section.instructions || ''} />
                                      </div>
                                    )}
                                  </div>
                                );
                              }

                              if (group.type === 'inline_row') {
                                return (
                                  <div
                                    key={`inline-row-right-${idx}`}
                                    className={`flex flex-wrap items-baseline gap-x-5 gap-y-1 py-1 ${qTextSize} text-black leading-normal`}
                                  >
                                    {group.inlineItems?.map((subItem) => {
                                      const subQ = subItem.question;
                                      const allQItems = allItems.filter((it) => it.type === 'question');
                                      const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === subQ.id);
                                      const shouldShowIndividualMark = subQ.marks && subQ.marks > 1;

                                      return (
                                        <div key={`inline-right-q-${subQ.id}`} className="group/item relative inline-flex items-baseline gap-1 shrink-0 max-w-full">
                                          <span className={`font-black text-black shrink-0 min-w-[20px] text-left ${numTextSize}`}>
                                            {subItem.globalNum.endsWith('.') || subItem.globalNum.endsWith(')') ? subItem.globalNum : `${subItem.globalNum}.`}
                                          </span>
                                          <span className="font-semibold text-black">
                                            <MathFormattedText text={subQ.text} />
                                          </span>
                                          {shouldShowIndividualMark && (
                                            <span className="text-[10px] font-black text-black ml-1 whitespace-nowrap">
                                              [{formatNumber(subQ.marks, isNumBn)}]
                                            </span>
                                          )}
                                          {renderQuestionScissors(subItem, pageData.pageNumber, thisQGlobalIdx)}
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              }

                              const item = group.questionItem!;
                              const q = item.question;
                              const allQItems = allItems.filter((it) => it.type === 'question');
                              const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === q.id);
                              const sec = sections.find((s) => s.id === item.sectionId);
                              const isAcademic = settings.exactExamMode !== false;
                              const shouldHideIndividualMark = isAcademic && q.marks === 1 && sec && Boolean(sec.attemptCount);

                              return (
                                <div key={`q-right-${q.id}-${idx}`} className={`shrink-0 py-1 ${qTextSize} text-black leading-normal`}>
                                  <div className="flex items-start gap-1 justify-between">
                                    <div className="flex items-start gap-1 flex-1">
                                      <span className={`font-black text-black shrink-0 min-w-[22px] text-left ${numTextSize}`}>
                                        {item.globalNum.endsWith('.') || item.globalNum.endsWith(')') ? item.globalNum : `${item.globalNum}.`}
                                      </span>
                                      <div className="flex-1 text-black font-semibold text-justify">
                                        <span className="inline">
                                          <MathFormattedText text={q.text} />
                                        </span>
                                        {renderMcqOptionsInline(q, optTextSize)}
                                        {!shouldHideIndividualMark && q.marks && (
                                          <span className="text-[10.5px] font-black text-black ml-1 whitespace-nowrap">
                                            [{formatNumber(q.marks, isNumBn)}]
                                          </span>
                                        )}
                                        {q.imageUrl && (
                                          <div className="my-1 flex justify-center">
                                            <img
                                              src={q.imageUrl}
                                              alt="Question Diagram"
                                              crossOrigin="anonymous"
                                              className="max-h-24 max-w-[85%] object-contain border border-slate-400 rounded-sm bg-white p-1 shadow-2xs"
                                            />
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Interactive Scissors Controls */}
                                    {renderQuestionScissors(item, pageData.pageNumber, thisQGlobalIdx)}
                                  </div>
                                  {renderMcqOptionsBlock(q, optTextSize, true)}

                                  {/* Cutoff Marker Divider Banner */}
                                  {renderQuestionCutoff(thisQGlobalIdx, pageData.pageNumber)}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {groupItemsForRender(pageData.items).map((group, idx) => {
                          if (group.type === 'section_header') {
                            const item = group.headerItem!;
                            const isAcademic = settings.exactExamMode !== false;
                            const showUnderline = Boolean(settings.showSectionUnderline);
                            return (
                              <div key={`sec-head-${item.section.id}-${idx}`} className="pt-1.5 pb-0.5">
                                <div className={`${isAcademic ? `bg-transparent ${showUnderline ? 'border-b-2 border-slate-900 pb-0.5' : 'pb-0.5'} px-0` : 'bg-[#e0f2fe] text-[#0369a1] py-1.5 px-3 rounded-xs border border-[#bae6fd]'} flex items-center justify-between`}>
                                  <div className="text-left font-black text-xs sm:text-sm text-black flex-1 tracking-wide">
                                    <span>{formatSectionTitleNumbering(item.section.title, numLang)}</span>
                                  </div>
                                  <div className={`shrink-0 text-right font-black text-xs sm:text-sm ${isAcademic ? 'text-black' : 'text-[#0369a1]'} ml-1`}>
                                    <span>[{item.marksFormula}]</span>
                                  </div>
                                </div>
                                {shouldShowSectionInstructions(item.section.title, item.section.instructions) && (
                                  <div className="text-[11.5px] sm:text-[12px] text-black font-semibold text-center mt-1 mb-1 px-1">
                                    <MathFormattedText text={item.section.instructions || ''} />
                                  </div>
                                )}
                              </div>
                            );
                          }

                          if (group.type === 'inline_row') {
                            return (
                              <div
                                key={`sec-inline-${idx}`}
                                className={`flex flex-wrap items-baseline gap-x-6 sm:gap-x-8 gap-y-1.5 py-1 ${qTextSize} text-black leading-normal`}
                              >
                                {group.inlineItems?.map((subItem) => {
                                  const subQ = subItem.question;
                                  const allQItems = allItems.filter((it) => it.type === 'question');
                                  const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === subQ.id);
                                  const shouldShowIndividualMark = subQ.marks && subQ.marks > 1;

                                  return (
                                    <div key={`inline-q-${subQ.id}`} className="group/item relative inline-flex items-baseline gap-1 shrink-0 max-w-full">
                                      <span className={`font-black text-black shrink-0 min-w-[20px] text-left ${numTextSize}`}>
                                        {subItem.globalNum.endsWith('.') || subItem.globalNum.endsWith(')') ? subItem.globalNum : `${subItem.globalNum}.`}
                                      </span>
                                      <span className="font-semibold text-black">
                                        <MathFormattedText text={subQ.text} />
                                      </span>
                                      {shouldShowIndividualMark && (
                                        <span className="text-[10px] font-black text-black ml-1 whitespace-nowrap">
                                          [{formatNumber(subQ.marks, isNumBn)}]
                                        </span>
                                      )}
                                      {/* Interactive Scissors Controls */}
                                      {renderQuestionScissors(subItem, pageData.pageNumber, thisQGlobalIdx)}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          }

                          const item = group.questionItem!;
                          const q = item.question;
                          const allQItems = allItems.filter((it) => it.type === 'question');
                          const thisQGlobalIdx = allQItems.findIndex((it) => it.question.id === q.id);
                          const sec = sections.find((s) => s.id === item.sectionId);
                          const isAcademic = settings.exactExamMode !== false;
                          const shouldHideIndividualMark = isAcademic && q.marks === 1 && sec && Boolean(sec.attemptCount);

                          return (
                            <div
                              key={`q-${q.id}-${idx}`}
                              className={`shrink-0 py-1 ${qTextSize} text-black leading-normal`}
                            >
                              <div className="flex items-start gap-1.5 justify-between">
                                <div className="flex items-start gap-1.5 flex-1">
                                  <span className={`font-black text-black shrink-0 min-w-[22px] text-left ${numTextSize}`}>
                                    {item.globalNum.endsWith('.') || item.globalNum.endsWith(')') ? item.globalNum : `${item.globalNum}.`}
                                  </span>
                                  <div className="flex-1 text-black font-semibold text-justify">
                                    <span className="inline">
                                      <MathFormattedText text={q.text} />
                                    </span>
                                    {renderMcqOptionsInline(q, optTextSize)}
                                    {!shouldHideIndividualMark && q.marks && (
                                      <span className="text-[10.5px] font-black text-black ml-1 whitespace-nowrap">
                                        [{formatNumber(q.marks, isNumBn)}]
                                      </span>
                                    )}
                                    {q.imageUrl && (
                                      <div className="my-1.5 flex justify-center">
                                        <img
                                          src={q.imageUrl}
                                          alt={`Question ${item.globalNum} Diagram`}
                                          crossOrigin="anonymous"
                                          className="max-h-40 max-w-[85%] object-contain border border-slate-400 rounded-sm bg-white p-1 shadow-2xs"
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Interactive Scissors Controls */}
                                {renderQuestionScissors(item, pageData.pageNumber, thisQGlobalIdx)}
                              </div>

                              {renderMcqOptionsBlock(q, optTextSize, false)}

                              {/* Cutoff Marker Divider Banner */}
                              {renderQuestionCutoff(thisQGlobalIdx, pageData.pageNumber)}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* --- PORTRAIT FOOTER: GUARANTEED STRICTLY ONE SINGLE LINE FOR 'ALL THE BEST' --- */}
                  {isLastPage ? (
                    <div className="shrink-0 mt-2 pt-2 text-center text-sm font-bold italic text-black flex items-center justify-center gap-2 whitespace-nowrap flex-nowrap select-none">
                      <span>———— All the best ————</span>
                    </div>
                  ) : (
                    <div className="shrink-0 mt-2 pt-1.5 border-t border-slate-400 text-[11px] text-black flex items-center justify-between font-semibold italic">
                      <span>
                        {schoolProfile.teacherName ? `${isBn ? 'প্রশ্নকর্তা: ' : 'Examiner: '} ${schoolProfile.teacherName}` : ''}
                      </span>
                      <span className="text-black font-bold not-italic">
                        {isBn
                          ? `[পাতা ${formatNumber(pageData.pageNumber, isBn)} / ${formatNumber(totalPages, isBn)} • বাকি অংশ পরের পাতায় দেখুন ➔]`
                          : `[Page ${pageData.pageNumber} of ${totalPages} • Please Turn Over ➔]`}
                      </span>
                    </div>
                  )}
                </div>
              )}
              </div>
            </React.Fragment>
          );
        })}
        </div>
      </div>

      {/* HEADER EDIT MODAL (সবুজ রঙে ঘেরা অংশ ইডিট করার পপ-আপ মডাল) */}
      {isHeaderModalOpen && (
        <div
          data-no-print="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 no-print overflow-y-auto"
          onClick={() => setIsHeaderModalOpen(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white shrink-0 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-base shrink-0">
                  ✏️
                </span>
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    {isBn ? 'প্রশ্নপত্রের হেডার সম্পাদনা করুন' : 'Edit Question Paper Header'}
                  </h3>
                  <p className="text-[10.5px] text-blue-100">
                    {isBn ? 'স্কুল, পরীক্ষার নাম, শ্রেণি, বিষয়, সময়, পূর্ণমান ও নির্দেশনা পরিবর্তন করুন' : 'Change school, exam, class, subject, duration & marks'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHeaderModalOpen(false)}
                className="w-7 h-7 rounded-lg text-blue-100 hover:text-white hover:bg-white/20 flex items-center justify-center transition cursor-pointer text-sm font-bold"
                title={isBn ? 'বন্ধ করুন' : 'Close'}
              >
                ✕
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveHeaderModal} className="p-4 space-y-3.5 overflow-y-auto flex-1 text-slate-800 text-xs">
              {/* Header Style / Format Selector - 6 Exact Headers */}
              <div className="p-3 bg-gradient-to-r from-slate-50 via-blue-50 to-indigo-50 border border-blue-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold text-blue-900">
                    {isBn ? '👑 প্রশ্নপত্রের হেডার ডিজাইন নির্বাচন করুন:' : '👑 Select Header Design:'}
                  </label>
                  <span className="text-[10px] text-blue-800 font-bold bg-blue-100 border border-blue-300 px-2.5 py-0.5 rounded-full">
                    {SIX_HEADER_CONFIGS.find((c) => c.id === headerForm.headerFormat)?.titleBn || (isBn ? '১. রয়্যাল ফ্লোরাল কার্তুশ' : 'Header Active')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SIX_HEADER_CONFIGS.map((cfg, idx) => {
                    const isSelected = headerForm.headerFormat === cfg.id || (!headerForm.headerFormat && idx === 0);
                    return (
                      <label
                        key={cfg.id}
                        onClick={() => setHeaderForm({ ...headerForm, headerFormat: cfg.id })}
                        className={`flex flex-col justify-between p-2 rounded-lg border-2 cursor-pointer transition text-xs font-semibold ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-800 shadow-md ring-2 ring-blue-400/40'
                            : 'bg-white text-slate-800 border-slate-300 hover:border-blue-400 hover:bg-blue-50/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="headerFormat"
                          value={cfg.id}
                          checked={isSelected}
                          onChange={() => setHeaderForm({ ...headerForm, headerFormat: cfg.id })}
                          className="sr-only"
                        />
                        <div className="flex items-start justify-between gap-1.5 mb-1">
                          <div className="font-bold text-[11.5px] leading-tight">
                            {isBn ? cfg.titleBn : cfg.titleEn}
                          </div>
                          <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-xs shrink-0 ${
                            isSelected ? 'bg-white text-blue-800' : 'bg-slate-200 text-slate-700'
                          }`}>
                            #{idx + 1}
                          </span>
                        </div>
                        <div className={`text-[9.5px] leading-snug line-clamp-2 ${
                          isSelected ? 'text-blue-100' : 'text-slate-500'
                        }`}>
                          {cfg.descBn}
                        </div>
                      </label>
                    );
                  })}
                </div>

                {/* Color Mode Toggle (সাদা কালো vs রঙিন) */}
                <div className="pt-2 border-t border-blue-200/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                    <span>🎨</span>
                    <span>{isBn ? 'হেডারের রং নির্বাচন (Color Mode):' : 'Header Color Mode:'}</span>
                  </span>
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-300">
                    <button
                      type="button"
                      onClick={() => setHeaderForm({ ...headerForm, bannerColorMode: 'bw' })}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                        headerForm.bannerColorMode === 'bw'
                          ? 'bg-black text-white shadow-2xs'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>🖤</span>
                      <span>{isBn ? 'সাদা কালো (প্রিন্ট ফ্রেন্ডলি)' : 'Black & White'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeaderForm({ ...headerForm, bannerColorMode: 'color' })}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                        headerForm.bannerColorMode === 'color'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>🌈</span>
                      <span>{isBn ? 'রঙিন (কালারফুল)' : 'Full Color'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* School Name */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBn ? '১. স্কুল / প্রতিষ্ঠানের নাম:' : '1. School / Institution Name:'}
                </label>
                <input
                  type="text"
                  value={headerForm.schoolName}
                  onChange={(e) => setHeaderForm({ ...headerForm, schoolName: e.target.value })}
                  placeholder="যেমন: LEKHAPORA GIRLS SCHOOL"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white transition"
                  autoFocus
                />
              </div>

              {/* School Address (Optional) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBn ? '২. ঠিকানা / সাব-টাইটেল (ঐচ্ছিক):' : '2. Address / Subtitle (Optional):'}
                </label>
                <input
                  type="text"
                  value={headerForm.address}
                  onChange={(e) => setHeaderForm({ ...headerForm, address: e.target.value })}
                  placeholder="যেমন: পোস্ট: রামপুর, জেলা: হাওড়া"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs bg-slate-50 focus:bg-white transition"
                />
              </div>

              {/* Exam Name */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBn ? '৩. পরীক্ষার নাম:' : '3. Examination Name:'}
                </label>
                <input
                  type="text"
                  value={headerForm.examName}
                  onChange={(e) => setHeaderForm({ ...headerForm, examName: e.target.value })}
                  placeholder="যেমন: বার্ষিক পরীক্ষা ২০২৬"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-semibold bg-slate-50 focus:bg-white transition"
                />
                {/* Quick Exam Presets */}
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {['বার্ষিক পরীক্ষা ২০২৬', '১ম পর্যায়ক্রমিক মূল্যায়ন ২০২৬', '২য় পর্যায়ক্রমিক মূল্যায়ন ২০২৬', 'Annual Examination 2026', 'Class Test'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHeaderForm({ ...headerForm, examName: preset })}
                      className="text-[9.5px] px-2 py-0.5 bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-800 rounded-md border border-slate-200 transition cursor-pointer font-medium"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-Column: Class & Subject */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBn ? '৪. শ্রেণি (Class):' : '4. Class:'}
                  </label>
                  <input
                    type="text"
                    value={headerForm.classLevel}
                    onChange={(e) => setHeaderForm({ ...headerForm, classLevel: e.target.value })}
                    placeholder="যেমন: 5 বা Class V"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-semibold bg-slate-50 focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBn ? '৫. বিষয় (Subject):' : '5. Subject:'}
                  </label>
                  <input
                    type="text"
                    value={headerForm.subject}
                    onChange={(e) => setHeaderForm({ ...headerForm, subject: e.target.value })}
                    placeholder="যেমন: Bengali বা বাংলা"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-semibold bg-slate-50 focus:bg-white transition"
                  />
                </div>
              </div>

              {/* 2-Column: Time & Full Marks */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBn ? '৬. সময় (Time / Duration):' : '6. Time:'}
                  </label>
                  <input
                    type="text"
                    value={headerForm.duration}
                    onChange={(e) => setHeaderForm({ ...headerForm, duration: e.target.value })}
                    placeholder="যেমন: ২ ঘণ্টা ৩০ মিনিট বা ১ ঘণ্টা"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-semibold bg-slate-50 focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isBn ? '৭. পূর্ণমান (Full Marks):' : '7. Full Marks:'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={headerForm.fullMarks}
                    onChange={(e) => setHeaderForm({ ...headerForm, fullMarks: Number(e.target.value) || 0 })}
                    placeholder="যেমন: 15 বা 50"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs font-bold bg-slate-50 focus:bg-white transition text-slate-900"
                  />
                </div>
              </div>

              {/* General Instructions Note */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {isBn ? '৮. সাধারণ নির্দেশাবলী / নোট:' : '8. General Note / Subtitle:'}
                </label>
                <input
                  type="text"
                  value={headerForm.instructionsText}
                  onChange={(e) => setHeaderForm({ ...headerForm, instructionsText: e.target.value })}
                  placeholder="যেমন: ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs bg-slate-50 focus:bg-white transition"
                />
                {/* Quick Note Presets */}
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[
                    'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।',
                    'সকল প্রশ্নের উত্তর দেওয়া আবশ্যক।',
                    'যে-কোনো বিভাগের বিকল্প প্রশ্নের উত্তর দাও।',
                    'পরিষ্কার হস্তাক্ষরের জন্য বিশেষ নজর দেওয়া হবে।'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHeaderForm({ ...headerForm, instructionsText: preset })}
                      className="text-[9.5px] px-2 py-0.5 bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800 rounded-md border border-slate-200 transition cursor-pointer font-medium"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsHeaderModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs cursor-pointer transition"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:scale-95 text-white font-bold rounded-lg text-xs shadow-md cursor-pointer transition flex items-center gap-1.5"
                >
                  <span>✓</span>
                  <span>{isBn ? 'সংরক্ষণ ও পেপারে আপডেট করুন' : 'Save & Update'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
