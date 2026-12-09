import React, { useState, useRef } from 'react';
import { Lang, t } from '../utils/translations';
import { Question, QuestionPaper, Section, SchoolProfile } from '../types/questionPaper';
import { extractQuestionsFromImages, parseQuestionsFromRawTextFallback } from '../services/ocrService';
import { compressImageForOcr } from '../utils/imageCompressor';
import { getSchoolProfile, saveSchoolProfile, savePaper, saveBulkQuestions } from '../services/storageService';
import { DEFAULT_PAPER_SETTINGS } from '../data/defaultData';
import { capturePhotoNative, isNativeMobile } from '../services/nativeBridge';
import {
  Camera,
  Upload,
  FileText,
  ScanLine,
  ArrowRight,
  RefreshCw,
  Layers,
  CheckCircle2,
  Trash2,
  Plus,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Images,
  Award,
} from 'lucide-react';

interface ImageItem {
  id: string;
  base64: string;
  mimeType: string;
  name: string;
}

interface ScanPaperScreenProps {
  lang: Lang;
  onPaperReady: (paper: QuestionPaper) => void;
  onCancel: () => void;
  onSkipToScratch: () => void;
}

export const ScanPaperScreen: React.FC<ScanPaperScreenProps> = ({
  lang,
  onPaperReady,
  onCancel,
  onSkipToScratch,
}) => {
  const isBn = lang === 'bn';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [inputMode, setInputMode] = useState<'upload' | 'camera' | 'text'>('upload');
  const [imagesList, setImagesList] = useState<ImageItem[]>([]);
  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const [rawText, setRawText] = useState<string>('');
  const [classLevel, setClassLevel] = useState<string>('Class 10');
  const [subject, setSubject] = useState<string>('Mathematics');
  const [ocrLang, setOcrLang] = useState<'bn_en' | 'bn' | 'en'>('bn_en');

  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [exactReplicaMode, setExactReplicaMode] = useState<boolean>(true);

  // Sample Question Paper data URI (SVG) for 1-click test demonstration
  const handleUseSampleImage = () => {
    const sampleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000" fill="#ffffff">
      <rect width="100%" height="100%" fill="#ffffff" stroke="#cbd5e1" stroke-width="4"/>
      <text x="400" y="80" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle" fill="#0f172a">মডেল উচ্চ বিদ্যালয় ও কলেজ</text>
      <text x="400" y="115" font-family="sans-serif" font-size="18" text-anchor="middle" fill="#334155">বার্ষিক পরীক্ষা - ২০২৬ | শ্রেণি: দশম | বিষয়: সাধারণ গণিত</text>
      <text x="400" y="145" font-family="sans-serif" font-size="14" text-anchor="middle" fill="#64748b">সময়: ২ ঘণ্টা ৩০ মিনিট | পূর্ণমান: ৫০</text>
      <line x1="50" y1="160" x2="750" y2="160" stroke="#0f172a" stroke-width="2"/>
      
      <text x="50" y="200" font-family="sans-serif" font-size="16" font-weight="bold" fill="#1e40af">বিভাগ 'ক' : বহুনির্বাচনি প্রশ্ন (সকল প্রশ্নের উত্তর দাও)</text>
      <text x="70" y="235" font-family="sans-serif" font-size="14" fill="#0f172a">১. একটি সমকোণী ত্রিভুজের অতিভুজ ১৩ সেমি এবং ভূমি ১২ সেমি হলে উচ্চতা কত? [মান: ১]</text>
      <text x="90" y="260" font-family="sans-serif" font-size="13" fill="#334155">(ক) ৩ সেমি   (খ) ৪ সেমি   (গ) ৫ সেমি   (ঘ) ৬ সেমি</text>
      
      <text x="70" y="300" font-family="sans-serif" font-size="14" fill="#0f172a">২. sin^2 θ + cos^2 θ এর মান নিচের কোনটি? [মান: ১]</text>
      <text x="90" y="325" font-family="sans-serif" font-size="13" fill="#334155">(ক) 0   (খ) 1   (গ) -1   (ঘ) 2</text>

      <text x="70" y="365" font-family="sans-serif" font-size="14" fill="#0f172a">৩. বৃত্তের ব্যাস ও পরিধির অনুপাত সর্বদা কী প্রকার সংখ্যা? [মান: ১]</text>
      <text x="90" y="390" font-family="sans-serif" font-size="13" fill="#334155">(ক) মূলদ সংখ্যা   (খ) অমূলদ সংখ্যা   (গ) পূর্ণসংখ্যা   (ঘ) ভগ্নাংশ</text>

      <line x1="50" y1="420" x2="750" y2="420" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="50" y="455" font-family="sans-serif" font-size="16" font-weight="bold" fill="#1e40af">বিভাগ 'খ' : সংক্ষিপ্ত উত্তর প্রশ্ন</text>
      <text x="70" y="490" font-family="sans-serif" font-size="14" fill="#0f172a">৪. উৎপাদকে বিশ্লেষণ করো: x^2 - 5x + 6 [মান: ২]</text>
      <text x="70" y="530" font-family="sans-serif" font-size="14" fill="#0f172a">৫. সমীকরণ সমাধান করো: 2x + 3 = 11 [মান: ২]</text>

      <line x1="50" y1="580" x2="750" y2="580" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="50" y="620" font-family="sans-serif" font-size="16" font-weight="bold" fill="#1e40af">বিভাগ 'গ' : বর্ণনামূলক প্রশ্ন</text>
      <text x="70" y="660" font-family="sans-serif" font-size="14" fill="#0f172a">৬. পিথাগোরাসের উপপাদ্যটি বিবৃত ও প্রমাণ করো। [মান: ৫]</text>
    </svg>`;
    const base64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(sampleSvg)));
    setImagesList([
      {
        id: `sample-${Date.now()}`,
        base64,
        mimeType: 'image/svg+xml',
        name: isBn ? 'নমুনা পাতা ১' : 'Sample Page 1',
      },
    ]);
    setActivePreviewIndex(0);
    setInputMode('upload');
  };

  // Handle multiple files selected from gallery or folder with auto-compression
  const handleMultipleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Auto-sort multi-selected files in natural ascending order (e.g. IMG_133543 -> 133614 -> 133639 -> 133705)
    // because Android/iOS photo pickers often return multi-selected files in reverse or arbitrary order
    const fileArray = Array.from(files).sort((a, b) => {
      const nameCmp = (a.name || '').localeCompare(b.name || '', undefined, {
        numeric: true,
        sensitivity: 'base',
      });
      if (nameCmp !== 0) return nameCmp;
      return (a.lastModified || 0) - (b.lastModified || 0);
    });
    const newItems: ImageItem[] = [];

    for (let index = 0; index < fileArray.length; index++) {
      const file = fileArray[index];
      const compressed = await compressImageForOcr(file, 1600, 0.85);
      if (compressed.base64) {
        newItems.push({
          id: `img-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
          base64: compressed.base64,
          mimeType: compressed.mimeType || 'image/jpeg',
          name: file.name || `${isBn ? 'পাতা' : 'Page'} ${imagesList.length + newItems.length + 1}`,
        });
      }
    }

    if (newItems.length > 0) {
      setImagesList((prev) => {
        const next = [...prev, ...newItems];
        setActivePreviewIndex(prev.length);
        return next;
      });
    }

    // Reset input value so same files can be re-selected if desired
    e.target.value = '';
  };

  // Native Android Camera capture via Capacitor Camera plugin (falls back seamlessly to HTML input on Web)
  const triggerCameraCapture = async () => {
    if (isNativeMobile()) {
      const captured = await capturePhotoNative('camera');
      if (captured) {
        setImagesList((prev) => {
          const next = [
            ...prev,
            {
              id: `cam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              base64: captured.dataUrl,
              mimeType: captured.mimeType,
              name: `${isBn ? 'ক্যামেরা পাতা' : 'Camera Page'} ${prev.length + 1}`,
            },
          ];
          setActivePreviewIndex(prev.length);
          return next;
        });
        return;
      }
    }
    cameraInputRef.current?.click();
  };

  // Remove a specific image from the list
  const handleRemoveImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setImagesList((prev) => {
      const updated = prev.filter((img) => img.id !== id);
      if (activePreviewIndex >= updated.length) {
        setActivePreviewIndex(Math.max(0, updated.length - 1));
      }
      return updated;
    });
  };

  // Reorder a page left or right so teachers can confirm exact Page 1 -> Page 2 -> Page 3 order
  const handleMoveImage = (index: number, direction: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    setImagesList((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    setActivePreviewIndex((prevIdx) => {
      if (prevIdx === index) return index + direction;
      if (prevIdx === index + direction) return index;
      return prevIdx;
    });
  };

  // Start Multi-Image OCR and Auto-Arrangement
  const handleStartScanAndArrange = async () => {
    if (imagesList.length === 0 && !rawText.trim()) {
      alert(isBn ? 'দয়া করে এক বা একাধিক ছবি সিলেক্ট করুন বা ক্যামেরা দিয়ে ছবি তুলুন।' : 'Please select one or more images first.');
      return;
    }

    setIsScanning(true);
    setScanStep(1);
    setStatusMessage(
      isBn
        ? `${imagesList.length}টি পাতার লেআউট ও ছবি বিশ্লেষণ করা হচ্ছে...`
        : `Analyzing layout of ${imagesList.length} page(s)...`
    );

    try {
      setTimeout(() => {
        setScanStep(2);
        setStatusMessage(
          isBn
            ? 'বাংলা ও ইংরেজি ফন্ট এবং সমীকরণ শনাক্তকরণ চলছে...'
            : 'Recognizing Bengali/English text and math equations across all pages...'
        );
      }, 900);

      setTimeout(() => {
        setScanStep(3);
        setStatusMessage(
          isBn
            ? 'সকল পাতার প্রশ্ন, MCQ অপশন ও নম্বর একত্রিত করা হচ্ছে...'
            : 'Consolidating questions, options & mark weights...'
        );
      }, 1800);

      let ocrResult;
      if (imagesList.length > 0) {
        const payload = imagesList.map((img) => ({
          data: img.base64,
          mimeType: img.mimeType,
        }));
        ocrResult = await extractQuestionsFromImages(
          payload,
          classLevel,
          subject,
          (current, total) => {
            setScanStep(current === 1 ? 2 : 3);
            setStatusMessage(
              isBn
                ? `পাতা ${current} / ${total} স্ক্যান ও প্রশ্ন শনাক্ত করা হচ্ছে...`
                : `Scanning page ${current} of ${total}...`
            );
          }
        );
      } else {
        ocrResult = parseQuestionsFromRawTextFallback(rawText, classLevel, subject);
      }

      setScanStep(4);
      setStatusMessage(
        isBn
          ? 'প্রশ্নপত্রে বিভাগ অনুযায়ী স্বয়ংক্রিয়ভাবে সাজানো হচ্ছে...'
          : 'Arranging all questions into paper sections...'
      );

      // Sanitize Question objects: strip redundant leading numbers and MCQ inline options
      const cleanExtractedText = (text: string, isMcq: boolean) => {
        if (!text) return '';
        let cleaned = text.trim();
        // Remove redundant leading numbers like "1.", "1. (i)", "(i)", "১.", "২. (ক)", "(ট)", "Q1."
        cleaned = cleaned.replace(/^(\d+|[০-৯]+|[a-zA-Z])\s*[\.\)]\s*(\([ivxlcdmIVXLCDM0-9a-zA-Zক-হ]+\))?\s*[-:]?\s*/, '');
        cleaned = cleaned.replace(/^\([ivxlcdmIVXLCDM0-9a-zA-Zক-হ]+\)\s*[-:]?\s*/, '');
        cleaned = cleaned.replace(/^(প্রশ্ন\s*[\d০-৯]+|Q\s*[\d০-৯]+)[:\.\s-]*/i, '');
        // If MCQ, strip trailing options like "– (a) 2 (b) 10 (c) 15 (d) কোনোটিই নয়" from question text
        if (isMcq) {
          cleaned = cleaned.replace(/[-–—]?\s*[\(\[]?[a-dA-Dক-ঘ১-৪][\.\)\]]\s+[^\(\[]+[\(\[]?[b-dB-Dখ-ঘ২-৪][\.\)\]][\s\S]*$/, '');
        }
        return cleaned.trim();
      };

      // Build Question objects
      const questionsList: Question[] = (ocrResult.questions || []).map((q, idx) => {
        const isMcq = q.type === 'mcq';
        return {
          ...q,
          id: `scanned-q-${Date.now()}-${idx}`,
          text: cleanExtractedText(q.text, isMcq),
          createdAt: Date.now(),
          marks: Number(q.marks) || (isMcq ? 1 : q.type === 'long' ? 5 : 2),
          options: isMcq ? (q.options || ['Option A', 'Option B', 'Option C', 'Option D']) : undefined,
        };
      });

      const sections: Section[] = [];
      const questionsMap: Record<string, Question> = {};

      questionsList.forEach((q) => {
        questionsMap[q.id] = q;
      });

      // 1. First priority: Use original sections detected & ordered from the paper
      if (ocrResult.sections && ocrResult.sections.length > 0) {
        ocrResult.sections.forEach((sec, sIdx) => {
          const validIds = (sec.questionIndices || [])
            .map((i) => questionsList[i]?.id)
            .filter(Boolean) as string[];

          if (validIds.length > 0) {
            sections.push({
              id: `sec-${Date.now()}-${sIdx}`,
              title: sec.title || (isBn ? `বিভাগ ${sIdx + 1}` : `Section ${sIdx + 1}`),
              instructions: sec.instructions || '',
              questionIds: validIds,
              attemptCount: sec.attemptCount && sec.attemptCount > 0 ? sec.attemptCount : undefined,
              marksPerQuestion: sec.marksPerQuestion && sec.marksPerQuestion > 0 ? sec.marksPerQuestion : undefined,
              customMarksFormula: sec.marksFormula && sec.marksFormula.trim() ? sec.marksFormula.trim() : undefined,
            });
          }
        });
      }

      // 2. Fallback: Intelligent grouping by question types if no explicit sections detected
      if (sections.length === 0) {
        const mcqs = questionsList.filter((q) => q.type === 'mcq');
        const shorts = questionsList.filter(
          (q) => q.type === 'short' || q.type === 'very_short' || q.type === 'fill_blank' || q.type === 'true_false'
        );
        const longs = questionsList.filter((q) => q.type === 'long');

        if (mcqs.length > 0) {
          sections.push({
            id: `sec-${Date.now()}-1`,
            title: isBn ? 'ক-বিভাগ: বহুনির্বাচনি প্রশ্ন (MCQ)' : 'Section A: Multiple Choice Questions',
            instructions: '',
            questionIds: mcqs.map((q) => q.id),
          });
        }

        if (shorts.length > 0) {
          sections.push({
            id: `sec-${Date.now()}-2`,
            title: isBn ? 'খ-বিভাগ: সংক্ষিপ্ত প্রশ্ন' : 'Section B: Short Answer Questions',
            instructions: '',
            questionIds: shorts.map((q) => q.id),
          });
        }

        if (longs.length > 0) {
          sections.push({
            id: `sec-${Date.now()}-3`,
            title: isBn ? 'গ-বিভাগ: বর্ণনামূলক / সৃজনশীল প্রশ্ন' : 'Section C: Long / Descriptive Questions',
            instructions: '',
            questionIds: longs.map((q) => q.id),
          });
        }
      }

      if (sections.length === 0) {
        sections.push({
          id: `sec-${Date.now()}-default`,
          title: isBn ? 'প্রশ্নাবলী' : 'Questions',
          instructions: '',
          questionIds: questionsList.map((q) => q.id),
        });
      }

      const totalCalculatedMarks = questionsList.reduce((sum, q) => sum + (q.marks || 1), 0);
      const baseSchool = getSchoolProfile();

      // Automatically populate school profile from the scanned photo
      const detectedSchool: SchoolProfile = {
        ...baseSchool,
        schoolName: (ocrResult.detectedSchoolName && ocrResult.detectedSchoolName.trim()) || baseSchool.schoolName || '',
        subHeading: (ocrResult.detectedSubHeader && ocrResult.detectedSubHeader.trim()) || baseSchool.subHeading || '',
        address: (ocrResult.detectedAddress && ocrResult.detectedAddress.trim()) || baseSchool.address || '',
        phone: (ocrResult.detectedPhone && ocrResult.detectedPhone.trim()) || baseSchool.phone || '',
        teacherName: (ocrResult.detectedTeacherName && ocrResult.detectedTeacherName.trim()) || baseSchool.teacherName || '',
        logoBase64: baseSchool.logoBase64 || '',
      };

      // Save detected institute details for future papers
      if (ocrResult.detectedSchoolName && ocrResult.detectedSchoolName.trim()) {
        saveSchoolProfile(detectedSchool);
      }

      // Clean Class Level (remove leading dashes or "Class -VIII" -> "VIII")
      let cleanClass = (ocrResult.detectedClass || classLevel || 'VIII')
        .replace(/^[-–—\s:]+/, '')
        .replace(/^Class\s*[-–—:]*\s*/i, '')
        .trim();
      if (!cleanClass) cleanClass = 'VIII';

      // Detect Full Marks from raw text if missing
      let finalFullMarks = Number(ocrResult.detectedFullMarks) || 0;
      if (!finalFullMarks && ocrResult.rawExtractedText) {
        const fmMatch = ocrResult.rawExtractedText.match(/Full\s*Mark(?:'s)?\s*[:=-]?\s*(\d+)/i);
        if (fmMatch && fmMatch[1]) {
          finalFullMarks = parseInt(fmMatch[1], 10);
        }
      }
      if (!finalFullMarks) {
        finalFullMarks = totalCalculatedMarks || 70;
      }

      // Filter out redundant "Full Mark's: 70" or "Time: 2h.30min" from general instructions
      const filteredInstructions = (ocrResult.detectedInstructions || []).filter(
        (inst) => !/Full\s*Mark/i.test(inst) && !/Time\s*:/i.test(inst)
      );

      const finalInstructions = filteredInstructions.length > 0
        ? filteredInstructions
        : [
            isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in the margin indicate full marks.',
          ];

      const newPaper: QuestionPaper = {
        id: `paper-${Date.now()}`,
        title: `${ocrResult.detectedSubject || subject} - Class ${cleanClass}`,
        examName: ocrResult.detectedExamName || (isBn ? 'বার্ষিক পরীক্ষা ২০২৬' : 'Annual Examination 2026'),
        classLevel: cleanClass,
        subject: ocrResult.detectedSubject || subject,
        fullMarks: finalFullMarks,
        examDate: new Date().toLocaleDateString(isBn ? 'bn-IN' : 'en-US'),
        duration: ocrResult.detectedDuration || (isBn ? '২ ঘণ্টা ৩০ মিনিট' : '2.5 Hours'),
        instructions: finalInstructions,
        schoolProfile: detectedSchool,
        sections,
        questionsMap,
        settings: {
          ...DEFAULT_PAPER_SETTINGS,
          language: lang,
          fontFamily: isBn ? 'hind' : 'inter',
          twoColumnLayout: questionsList.length >= 10,
          margin: 'compact',
          questionSpacing: 'compact',
          fontSize: 'md',
          showStudentInfo: false,
          showMarksInMargin: true,
          showCutScissors: false,
          showCutLine: true,
          numberingLanguage: 'bn',
          numberingFormat: 'sub_numbers',
          subNumberingStyle: 'bengali',
          exactExamMode: exactReplicaMode,
          showSectionUnderline: false,
        },
        templateId: 'classic',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      // Immediately persist both scanned questions and the complete question paper
      if (questionsList.length > 0) {
        saveBulkQuestions(questionsList);
      }
      savePaper(newPaper);

      setTimeout(() => {
        setIsScanning(false);
        onPaperReady(newPaper);
      }, 400);
    } catch (err: any) {
      console.error('Scan error:', err);
      setIsScanning(false);
      alert(isBn ? 'স্ক্যান করতে সমস্যা হয়েছে: ' + err.message : 'Scan error: ' + err.message);
    }
  };

  const activeImage = imagesList[activePreviewIndex];

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-6 pb-28">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F2942] bg-white border border-slate-200 hover:border-slate-300 px-3 py-1.5 rounded-xl transition cursor-pointer shadow-2xs"
        >
          <ChevronLeft className="w-4 h-4" />
          {isBn ? 'হোমে ফিরে যান' : 'Back to Home'}
        </button>

        <button
          onClick={onSkipToScratch}
          className="text-xs font-bold text-[#0F2942] hover:text-amber-700 hover:underline cursor-pointer"
        >
          {isBn ? 'স্ক্যান বাদ দিয়ে নিজে লিখুন ➔' : 'Skip Scan & Build from Scratch ➔'}
        </button>
      </div>

      {/* Hero Title & Description */}
      <div className="bg-gradient-to-br from-[#0B1F33] via-[#0F2942] to-[#1A4269] text-white p-6 rounded-3xl shadow-xl shadow-[#0F2942]/15 border border-[#1E4E79]/60 relative overflow-hidden">
        <div className="absolute inset-0 academic-hero-grid pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold tracking-wide uppercase font-['Plus_Jakarta_Sans',sans-serif]">
            <Images className="w-4 h-4 shrink-0" />
            <span>{isBn ? 'একাধিক পাতা বা ছবি একসাথে স্ক্যান' : 'Multi-Page & Multi-Image Scanner'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {isBn ? 'একের বেশি ছবি স্ক্যান করে প্রশ্নপত্রে সাজান' : 'Scan Multiple Images & Arrange onto Paper'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200/90 max-w-xl leading-relaxed">
            {isBn
              ? 'প্রশ্নপত্রের ১ম পাতা, ২য় পাতা বা যতগুলো খুশি ছবি একসাথে সিলেক্ট করুন। সব ছবি থেকে প্রশ্নগুলো স্বয়ংক্রিয়ভাবে শনাক্ত করে ক্রমানুসারে পূর্ণাঙ্গ প্রশ্নপত্রে সাজিয়ে দেওয়া হবে।'
              : 'Select multiple photos or capture several pages of your question paper. All questions across pages will be automatically extracted and neatly arranged.'}
          </p>
        </div>
      </div>

      {/* Input Mode Selector */}
      <div className="grid grid-cols-3 gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200">
        <button
          onClick={() => {
            setInputMode('upload');
            fileInputRef.current?.click();
          }}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
            inputMode === 'upload'
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <Images className="w-4 h-4" />
          <span>{isBn ? 'একের বেশি ছবি আপলোড' : 'Select Multiple Images'}</span>
        </button>

        <button
          onClick={() => {
            setInputMode('camera');
            triggerCameraCapture();
          }}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
            inputMode === 'camera'
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{isBn ? 'ক্যামেরা দিয়ে তুলুন' : 'Take Photos'}</span>
        </button>

        <button
          onClick={() => setInputMode('text')}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
            inputMode === 'text'
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{isBn ? 'টেক্সট পেস্ট' : 'Paste Text'}</span>
        </button>
      </div>

      {/* Context Settings: Class & Subject */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {isBn ? 'শ্রেণি / Class' : 'Class Level'}
          </label>
          <select
            value={classLevel}
            onChange={(e) => setClassLevel(e.target.value)}
            className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
          >
            <option value="Class 5">Class 5 / পঞ্চম শ্রেণি</option>
            <option value="Class 6">Class 6 / ষষ্ঠ শ্রেণি</option>
            <option value="Class 7">Class 7 / সপ্তম শ্রেণি</option>
            <option value="Class 8">Class 8 / অষ্টম শ্রেণি</option>
            <option value="Class 9">Class 9 / নবম শ্রেণি</option>
            <option value="Class 10">Class 10 / দশম শ্রেণি (SSC)</option>
            <option value="Class 11">Class 11 / একাদশ শ্রেণি</option>
            <option value="Class 12">Class 12 / দ্বাদশ শ্রেণি (HSC)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {isBn ? 'বিষয় / Subject' : 'Subject'}
          </label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
          >
            <option value="Mathematics">গণিত (Mathematics)</option>
            <option value="General Science">সাধারণ বিজ্ঞান (Science)</option>
            <option value="Physics">পদার্থবিজ্ঞান (Physics)</option>
            <option value="Chemistry">রসায়ন (Chemistry)</option>
            <option value="Biology">জীববিজ্ঞান (Biology)</option>
            <option value="English">English</option>
            <option value="Bengali">বাংলা (Bengali)</option>
            <option value="ICT">আইসিটি (ICT)</option>
            <option value="History">ইতিহাস ও সামাজিক বিজ্ঞান</option>
            <option value="Geography">ভূগোল ও পরিবেশ</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {isBn ? 'OCR ভাষা / Language' : 'OCR Language'}
          </label>
          <select
            value={ocrLang}
            onChange={(e) => setOcrLang(e.target.value as any)}
            className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-hidden"
          >
            <option value="bn_en">বাংলা + English (Auto)</option>
            <option value="bn">বাংলা (Bengali Only)</option>
            <option value="en">English Only</option>
          </select>
        </div>
      </div>

      {/* Main Upload / Camera Multi-Image Area */}
      <div className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-4 sm:p-6 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[260px]">
        {/* Hidden inputs - MULTIPLE enabled */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleMultipleFilesSelected}
          accept="image/*,application/pdf"
          multiple
          className="hidden"
        />
        <input
          type="file"
          ref={cameraInputRef}
          onChange={handleMultipleFilesSelected}
          accept="image/*"
          capture="environment"
          className="hidden"
        />

        {inputMode === 'text' ? (
          <div className="w-full text-left space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                {isBn ? 'প্রশ্নপত্রের টেক্সট পেস্ট করুন:' : 'Paste raw question paper text:'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setRawText(
                    `১. আলোর গতিবেগ কত?\n(ক) ৩×১০^৮ মি/সে (খ) ৩×১০^৬ মি/সে (গ) ৩×১০^৭ মি/সে (ঘ) ৩×১০^৫ মি/সে\n\n২. নিউটনের গতির দ্বিতীয় সূত্রটি লেখ। [মান: ২]\n\n৩. শক্তির নিত্যতা সূত্রটি উদাহরণসহ ব্যাখ্যা করো। [মান: ৫]`
                  )
                }
                className="text-[11px] text-blue-600 hover:underline font-semibold"
              >
                {isBn ? 'নমুনা টেক্সট বসান' : 'Fill Sample Text'}
              </button>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                isBn
                  ? 'এখানে প্রশ্নসমূহ পেস্ট করুন...'
                  : 'Paste questions here...'
              }
              rows={8}
              className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
        ) : imagesList.length > 0 ? (
          <div className="w-full space-y-4">
            {/* Header: Selected Pages Counter & Add More Button */}
            <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-xs">
                  {imagesList.length} {isBn ? 'টি পাতা/ছবি নির্বাচিত' : 'pages selected'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {isBn ? 'সবগুলো ছবি একসাথে স্ক্যান হবে' : 'All will be scanned together'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isScanning}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? '+ আরও ছবি' : '+ Add More'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerCameraCapture()}
                  disabled={isScanning}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ক্যামেরা' : 'Camera'}</span>
                </button>
              </div>
            </div>

            {/* Thumbnails Row */}
            <div className="flex items-center gap-2.5 overflow-x-auto py-2 px-1 scrollbar-thin">
              {imagesList.map((img, idx) => {
                const isActive = idx === activePreviewIndex;
                return (
                  <div
                    key={img.id}
                    onClick={() => setActivePreviewIndex(idx)}
                    className={`relative cursor-pointer shrink-0 w-20 h-28 rounded-xl overflow-hidden border-2 transition group ${
                      isActive
                        ? 'border-blue-600 shadow-md ring-2 ring-blue-200'
                        : 'border-slate-200 hover:border-slate-300 opacity-80'
                    }`}
                  >
                    <img
                      src={img.base64}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold">
                      #{idx + 1}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleRemoveImage(img.id, e)}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 transition shadow-xs"
                      title={isBn ? 'মুছে ফেলুন' : 'Remove'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <div className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-white text-[8px] py-0.5 px-1 flex items-center justify-between gap-0.5">
                      {imagesList.length > 1 ? (
                        <button
                          type="button"
                          onClick={(e) => handleMoveImage(idx, -1, e)}
                          disabled={idx === 0 || isScanning}
                          className="p-0.5 rounded hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                          title={isBn ? 'বামে সরান' : 'Move Left'}
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="w-2" />
                      )}
                      <span className="truncate font-bold">
                        {isBn ? `পাতা ${idx + 1}` : `Page ${idx + 1}`}
                      </span>
                      {imagesList.length > 1 ? (
                        <button
                          type="button"
                          onClick={(e) => handleMoveImage(idx, 1, e)}
                          disabled={idx === imagesList.length - 1 || isScanning}
                          className="p-0.5 rounded hover:bg-white/20 disabled:opacity-30 cursor-pointer"
                          title={isBn ? 'ডানে সরান' : 'Move Right'}
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="w-2" />
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add More Tile */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning}
                className="shrink-0 w-20 h-28 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 bg-slate-50 hover:bg-blue-50/50 flex flex-col items-center justify-center text-slate-500 hover:text-blue-600 transition"
              >
                <Plus className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-bold">{isBn ? 'যোগ করুন' : 'Add Page'}</span>
              </button>
            </div>

            {/* Active Page Large Preview */}
            {activeImage && (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100 max-h-[320px] flex items-center justify-center">
                <img
                  src={activeImage.base64}
                  alt={activeImage.name}
                  className="w-full h-auto max-h-[320px] object-contain"
                />

                {/* Laser Scan Animation Overlay */}
                {isScanning && (
                  <div className="absolute inset-0 bg-blue-900/25 backdrop-blur-[1px] flex flex-col items-center justify-center pointer-events-none">
                    <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce absolute top-1/3" />
                    <div className="bg-slate-900/90 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
                      <span>{statusMessage}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-inner">
              <Images className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800">
                {isBn ? 'একের বেশি ছবি বা সব পাতা সিলেক্ট করুন' : 'Select multiple images or capture pages'}
              </p>
              <p className="text-xs text-slate-500">
                {isBn
                  ? 'গ্যালারি থেকে একসাথে একাধিক ছবি নির্বাচন করতে পারেন'
                  : 'You can select multiple photos at once from your gallery'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-bold rounded-xl shadow-sm transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Images className="w-4 h-4 text-amber-400" />
                {isBn ? 'একের বেশি ছবি আপলোড করুন' : 'Select Multiple Images'}
              </button>

              <button
                type="button"
                onClick={() => triggerCameraCapture()}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                {isBn ? 'ক্যামেরা দিয়ে তুলুন' : 'Capture with Camera'}
              </button>
            </div>

            {/* Quick Demo Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleUseSampleImage}
                className="inline-flex items-center gap-1.5 text-xs text-[#0F2942] hover:text-amber-700 font-semibold bg-slate-100 hover:bg-amber-50 border border-slate-200 px-3.5 py-1.5 rounded-xl transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                {isBn ? '১-ক্লিকে নমুনা প্রশ্নপত্র দিয়ে পরীক্ষা করুন' : 'Test with 1-Click Sample Exam Paper'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exact 1:1 Real Exam Replica Option Toggle */}
      <div className="bg-emerald-50/70 border border-emerald-300/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Award className="w-4.5 h-4.5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                {isBn ? 'হুবহু আসল প্রশ্নপত্র মোড (1:1 Exact Real Exam Replica)' : '1:1 Exact Real Exam Replica'}
              </h4>
              <span className="text-[10px] text-emerald-800 font-bold">
                · {isBn ? 'সুপারিশকৃত' : 'Recommended'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              {isBn
                ? 'স্ক্যান করা পাতার মতো হুবহু ফন্ট (হিন্দ শিলিগুড়ি), দাগ নম্বর (১, ২ বা ক, খ), ডানপাশে নম্বর এবং দুই পেজে সমান ফন্ট সাইজে আসল ছাপা পরীক্ষার প্রশ্নপত্রের মতো বানিয়ে দেবে।'
                : 'Formats extracted questions into authentic board exam layout with Hind Siliguri typography, balanced page scaling, and exact marks.'}
            </p>
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={exactReplicaMode}
            onChange={(e) => setExactReplicaMode(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-700"></div>
        </label>
      </div>

      {/* Primary Scan & Arrange Action Button */}
      <div className="space-y-3">
        <button
          onClick={handleStartScanAndArrange}
          disabled={isScanning || (imagesList.length === 0 && !rawText.trim())}
          className={`w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-3 transition-all active:scale-[0.99] cursor-pointer ${
            isScanning || (imagesList.length === 0 && !rawText.trim())
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              : 'bg-gradient-to-r from-[#0F2942] via-[#163A5F] to-[#1E4E79] hover:from-[#0B1F33] hover:to-[#163A5F] text-white shadow-[#0F2942]/20'
          }`}
        >
          {isScanning ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin text-amber-300" />
              <span>{statusMessage || (isBn ? 'স্ক্যান করা হচ্ছে...' : 'Scanning & Arranging...')}</span>
            </>
          ) : (
            <>
              <ScanLine className="w-5 h-5 text-amber-400" />
              <span>
                {imagesList.length > 1
                  ? isBn
                    ? `${imagesList.length}টি ছবি স্ক্যান করে পেপারে সাজিয়ে বসান`
                    : `Scan All ${imagesList.length} Pages & Arrange onto Paper`
                  : isBn
                  ? 'ছবি স্ক্যান করে পেপারে সাজিয়ে বসান'
                  : 'Scan & Arrange Questions onto Paper'}
              </span>
              <ArrowRight className="w-5 h-5 ml-1 text-amber-400" />
            </>
          )}
        </button>

        {/* Feature Highlights Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[11px] text-slate-600">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{isBn ? 'সব পাতার প্রশ্ন ক্রমানুসারে সাজানো' : 'Continuous Question Numbering'}</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{isBn ? 'MCQ, সংক্ষিপ্ত ও বড় প্রশ্ন বিভাগকরণ' : 'Auto Section Categorization'}</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{isBn ? 'পূর্ণমান স্বয়ংক্রিয় গণনা ও এডিটিং সুবিধা' : 'Auto Marks Calculation & Live Edit'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
