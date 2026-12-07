import React, { useState, useEffect } from 'react';
import { Lang, t } from '../utils/translations';
import {
  QuestionPaper,
  Question,
  Section,
  PaperSettings,
  TemplateId,
  SchoolProfile,
} from '../types/questionPaper';
import { savePaper, getSchoolProfile, saveSchoolProfile } from '../services/storageService';
import { DEFAULT_PAPER_SETTINGS, DEFAULT_SCHOOL_PROFILE } from '../data/defaultData';
import { PaperPreviewSheet, formatNumber } from './PaperPreviewSheet';
import { SIX_HEADER_CONFIGS } from './RoyalHeaderBanner';
import { generateQuestionPaperPdf, printQuestionPaper, shareQuestionPaper } from '../services/pdfGenerator';
import { MathSymbolToolbar } from './MathSymbolToolbar';
import { MathFormattedText } from './MathFormattedText';
import {
  FileText,
  ListPlus,
  Sliders,
  Eye,
  Download,
  Printer,
  Share2,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  LayoutTemplate,
  AlertCircle,
  CheckCircle2,
  Award,
  Columns2,
  BookOpen,
  X,
  FileCheck,
  Camera,
  Copy,
  School,
  Upload,
  Scissors,
} from 'lucide-react';

import {
  calculateAllocatedMarks,
  getSectionMarksDetails,
  formatQuestionNumber,
  formatBengaliNumber,
  parseAttemptCountFromText,
} from '../utils/numbering';

interface PaperBuilderScreenProps {
  initialPaper?: QuestionPaper;
  initialStep?: 1 | 2 | 3 | 4;
  questionBank: Question[];
  onPaperSaved: (paper: QuestionPaper) => void;
  lang: Lang;
  onOpenTemplatesModal: () => void;
  onOpenOcrModal?: () => void;
  onRequestInterstitial?: (actionTitle: string, callback?: () => void) => void;
  onRequestRewarded?: (feature: string, callback?: () => void) => void;
}

export const PaperBuilderScreen: React.FC<PaperBuilderScreenProps> = ({
  initialPaper,
  initialStep,
  questionBank,
  onPaperSaved,
  lang,
  onOpenTemplatesModal,
  onOpenOcrModal,
  onRequestInterstitial,
  onRequestRewarded,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  // Builder tabs
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(
    initialStep || (initialPaper ? (initialPaper.sections.some(s => s.questionIds.length > 0) ? 2 : 4) : 1)
  );

  // Paper Core Metadata
  const [paperId, setPaperId] = useState<string>(
    initialPaper ? initialPaper.id : `paper-${Date.now()}`
  );
  const [title, setTitle] = useState(initialPaper ? initialPaper.title : '');
  const [examName, setExamName] = useState(
    initialPaper ? initialPaper.examName : (isBn ? 'বার্ষিক পরীক্ষা - ২০২৬' : 'Annual Examination - 2026')
  );
  const [classLevel, setClassLevel] = useState(
    initialPaper ? initialPaper.classLevel : 'Class 10'
  );
  const [subject, setSubject] = useState(
    initialPaper ? initialPaper.subject : 'Mathematics'
  );
  const [fullMarks, setFullMarks] = useState<number>(
    initialPaper ? initialPaper.fullMarks : 50
  );
  const [examDate, setExamDate] = useState(
    initialPaper ? initialPaper.examDate : new Date().toLocaleDateString()
  );
  const [duration, setDuration] = useState(
    initialPaper ? initialPaper.duration : (isBn ? '২ ঘণ্টা ৩০ মিনিট' : '2 Hours 30 Mins')
  );
  const [instructions, setInstructions] = useState<string[]>(
    initialPaper?.instructions || [
      isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in right margin indicate marks.',
    ]
  );

  // Sections & Questions
  const [sections, setSections] = useState<Section[]>(
    initialPaper?.sections || [
      {
        id: 'sec-1',
        title: isBn ? 'ক-বিভাগ: বহুনির্বাচনি প্রশ্ন (MCQ)' : 'Section A: Multiple Choice Questions',
        instructions: '',
        questionIds: [],
      },
      {
        id: 'sec-2',
        title: isBn ? 'খ-বিভাগ: সংক্ষিপ্ত প্রশ্ন' : 'Section B: Short Answer Questions',
        instructions: '',
        questionIds: [],
      },
    ]
  );

  const [questionsMap, setQuestionsMap] = useState<Record<string, Question>>(
    initialPaper?.questionsMap || {}
  );

  // Settings & Template
  const [settings, setSettings] = useState<PaperSettings>(() => {
    const base = initialPaper?.settings || { ...DEFAULT_PAPER_SETTINGS, language: lang };
    return {
      ...base,
      fontFamily: base.fontFamily || 'hind',
    };
  });
  const [templateId, setTemplateId] = useState<TemplateId>(
    initialPaper?.templateId || 'classic'
  );

  // School profile snapshot with automatic fallback to global saved logo
  const [profile, setProfile] = useState<SchoolProfile>(() => {
    const globalProf = getSchoolProfile();
    const initialProf = initialPaper?.schoolProfile || globalProf;
    return {
      ...initialProf,
      logoBase64: initialProf.logoBase64 || globalProf.logoBase64,
    };
  });

  // Question Picker Modal state
  const [pickerSectionId, setPickerSectionId] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // PDF generation status
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pdfDownloadSuccessUrl, setPdfDownloadSuccessUrl] = useState<string | null>(null);
  const [pdfDownloadFilename, setPdfDownloadFilename] = useState<string>('Question_Paper.pdf');

  // Whenever initialPaper changes, re-sync all states
  useEffect(() => {
    if (initialPaper) {
      setPaperId(initialPaper.id);
      setTitle(initialPaper.title);
      setExamName(initialPaper.examName);
      setClassLevel(initialPaper.classLevel);
      setSubject(initialPaper.subject);
      setFullMarks(initialPaper.fullMarks);
      setExamDate(initialPaper.examDate);
      setDuration(initialPaper.duration);
      setInstructions(initialPaper.instructions || []);
      setSections(initialPaper.sections || []);
      setQuestionsMap(initialPaper.questionsMap || {});
      setSettings(initialPaper.settings || { ...DEFAULT_PAPER_SETTINGS, language: lang });
      setTemplateId(initialPaper.templateId || 'classic');
      setProfile(initialPaper.schoolProfile || getSchoolProfile());
      if (initialStep) {
        setActiveStep(initialStep);
      } else if (initialPaper.sections && initialPaper.sections.some(s => s.questionIds.length > 0)) {
        setActiveStep(2);
      }
    }
  }, [initialPaper?.id, initialPaper?.updatedAt, initialStep]);

  // Sync lang change to paper settings if user hasn't explicitly set otherwise
  useEffect(() => {
    setSettings((prev) => ({ ...prev, language: lang }));
  }, [lang]);

  // Real-time Auto-Save: Persist paper automatically whenever questions, sections, settings, or headers change
  useEffect(() => {
    const hasQuestions = sections.some((s) => s.questionIds.length > 0);
    if (!hasQuestions && !initialPaper) return;
    const currentPaper: QuestionPaper = {
      id: paperId,
      title: title || `${classLevel} - ${subject} - ${examName}`,
      examName,
      classLevel,
      subject,
      fullMarks: Number(fullMarks) || 50,
      examDate,
      duration,
      instructions,
      schoolProfile: profile,
      sections,
      questionsMap,
      settings,
      templateId,
      createdAt: initialPaper ? initialPaper.createdAt : Date.now(),
      updatedAt: Date.now(),
    };
    savePaper(currentPaper);
    onPaperSaved(currentPaper);
  }, [
    paperId,
    title,
    examName,
    classLevel,
    subject,
    fullMarks,
    examDate,
    duration,
    instructions,
    sections,
    questionsMap,
    settings,
    templateId,
    profile,
  ]);

  // Compute live total marks allocated across all questions in paper respecting section choice
  const allocatedMarks = calculateAllocatedMarks(sections, questionsMap);

  const marksMatch = allocatedMarks === Number(fullMarks);

  // Section handlers
  const addSection = () => {
    const newSec: Section = {
      id: `sec-${Date.now()}`,
      title: isBn ? `বিভাগ ${sections.length + 1}` : `Section ${String.fromCharCode(65 + sections.length)}`,
      instructions: '',
      questionIds: [],
    };
    setSections([...sections, newSec]);
  };

  const removeSection = (secId: string) => {
    if (sections.length <= 1) {
      alert(isBn ? 'কমপক্ষে একটি বিভাগ রাখা আবশ্যক।' : 'At least one section is required.');
      return;
    }
    setSections(sections.filter((s) => s.id !== secId));
  };

  const updateSectionTitle = (secId: string, title: string) => {
    const detected = parseAttemptCountFromText(title);
    setSections(
      sections.map((s) => {
        if (s.id !== secId) return s;
        const updated = { ...s, title };
        if (detected && (!s.attemptCount || s.attemptCount === s.questionIds.length)) {
          updated.attemptCount = detected;
        }
        return updated;
      })
    );
  };

  const updateSectionInstructions = (secId: string, instructions: string) => {
    const detected = parseAttemptCountFromText(instructions);
    setSections(
      sections.map((s) => {
        if (s.id !== secId) return s;
        const updated = { ...s, instructions };
        if (detected && (!s.attemptCount || s.attemptCount === s.questionIds.length)) {
          updated.attemptCount = detected;
        }
        return updated;
      })
    );
  };

  const updateSectionAttemptCount = (secId: string, count: number | undefined) => {
    setSections(
      sections.map((s) => (s.id === secId ? { ...s, attemptCount: count } : s))
    );
  };

  const updateSectionMarksPerQuestion = (secId: string, marks: number | undefined) => {
    setSections(
      sections.map((s) => {
        if (s.id !== secId) return s;
        return { ...s, marksPerQuestion: marks };
      })
    );
  };

  // Question Management inside sections
  const openQuestionPicker = (secId: string) => {
    setPickerSectionId(secId);
    setIsPickerOpen(true);
  };

  const addQuestionToSection = (q: Question) => {
    if (!pickerSectionId) return;
    setQuestionsMap((prev) => ({ ...prev, [q.id]: q }));
    setSections((prev) =>
      prev.map((s) => {
        if (s.id === pickerSectionId) {
          if (s.questionIds.includes(q.id)) return s;
          return { ...s, questionIds: [...s.questionIds, q.id] };
        }
        return s;
      })
    );
  };

  const removeQuestionFromSection = (secId: string, qId: string) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id === secId) {
          return { ...s, questionIds: s.questionIds.filter((id) => id !== qId) };
        }
        return s;
      })
    );
  };

  const moveQuestion = (secId: string, fromIndex: number, toIndex: number) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id === secId) {
          const ids = [...s.questionIds];
          if (toIndex < 0 || toIndex >= ids.length) return s;
          const [moved] = ids.splice(fromIndex, 1);
          ids.splice(toIndex, 0, moved);
          return { ...s, questionIds: ids };
        }
        return s;
      })
    );
  };

  const [activeFocusQuestionId, setActiveFocusQuestionId] = useState<string | null>(null);

  const updateQuestionText = (qId: string, text: string) => {
    setQuestionsMap((prev) => {
      const q = prev[qId];
      if (!q) return prev;
      return { ...prev, [qId]: { ...q, text } };
    });
  };

  const handleInsertSymbol = (symbol: string) => {
    let targetId = activeFocusQuestionId;
    if (!targetId) {
      targetId = sections[0]?.questionIds[0];
    }
    if (targetId && questionsMap[targetId]) {
      updateQuestionText(targetId, (questionsMap[targetId]?.text || '') + symbol);
    }
  };

  const updateQuestionMarks = (qId: string, marks: number) => {
    setQuestionsMap((prev) => {
      const q = prev[qId];
      if (!q) return prev;
      return { ...prev, [qId]: { ...q, marks } };
    });
  };

  // Build current paper object
  const buildCurrentPaperObject = (): QuestionPaper => ({
    id: paperId,
    title: title || `${classLevel} - ${subject} - ${examName}`,
    examName,
    classLevel,
    subject,
    fullMarks: Number(fullMarks) || 50,
    examDate,
    duration,
    instructions,
    schoolProfile: profile,
    sections,
    questionsMap,
    settings,
    templateId,
    createdAt: initialPaper ? initialPaper.createdAt : Date.now(),
    updatedAt: Date.now(),
  });

  const handleSave = () => {
    const currentPaper = buildCurrentPaperObject();
    savePaper(currentPaper);
    onPaperSaved(currentPaper);
    setStatusMessage(strings.paperSavedSuccess);
    setTimeout(() => setStatusMessage(null), 3000);

    // Natural break trigger for AdMob Interstitial
    if (onRequestInterstitial) {
      onRequestInterstitial(isBn ? 'প্রশ্নপত্রটি সংরক্ষিত হয়েছে!' : 'Paper Saved Successfully!');
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setStatusMessage(isBn ? 'PDF তৈরি ও ডাউনলোড হচ্ছে...' : 'Generating & downloading PDF...');

    try {
      const cleanFilename = `${classLevel}_${subject}_${examName}`.replace(/[\s/\\?%*:|"<>]/g, '_');

      const result = await generateQuestionPaperPdf({
        elementId: 'question-paper-render-target',
        filename: cleanFilename,
        paperSize: settings.paperSize,
        orientation: settings.orientation,
        fontFamily: settings.fontFamily,
      });

      setIsExportingPdf(false);

      if (result.success && (result.directDownloadUrl || result.blobUrl)) {
        setPdfDownloadSuccessUrl((result.directDownloadUrl || result.blobUrl) ?? null);
        setPdfDownloadFilename(cleanFilename.endsWith('.pdf') ? cleanFilename : `${cleanFilename}.pdf`);
        setStatusMessage(isBn ? '✓ PDF সফলভাবে তৈরি হয়েছে! নিচে দেখুন।' : '✓ PDF generated successfully!');
        handleSave();
      } else {
        setStatusMessage(isBn ? 'PDF তৈরিতে সমস্যা: ' + (result.error || '') : 'Could not export PDF: ' + (result.error || 'Unknown error'));
      }
    } catch (err: any) {
      setIsExportingPdf(false);
      setStatusMessage(isBn ? 'PDF ডাউনলোড ব্যর্থ হয়েছে: ' + err.message : 'PDF export failed: ' + err.message);
    }
  };

  const handleSharePdf = async () => {
    const cleanFilename = `${classLevel}_${subject}_Exam`.replace(/\s+/g, '_');
    await shareQuestionPaper({
      elementId: 'question-paper-render-target',
      title: `${classLevel} ${subject} Question Paper`,
      text: `${profile.schoolName || 'Exam Paper'} - ${examName}`,
      filename: cleanFilename,
      paperSize: settings.paperSize,
      orientation: settings.orientation,
      fontFamily: settings.fontFamily,
    });
  };

  const handlePrint = () => {
    printQuestionPaper('question-paper-render-target');
  };

  const handleAutoFitTwoPages = () => {
    setSettings((prev) => ({
      ...prev,
      twoColumnLayout: true,
      margin: 'compact',
      fontSize: 'sm',
      questionSpacing: 'compact',
      showStudentInfo: false,
    }));
    setTemplateId('classic');
    setStatusMessage(isBn ? '১-২ পেজে সুন্দরভাবে ফিট করা হয়েছে (২ কলাম ও কম্প্যাক্ট স্টাইল)!' : 'Auto-fitted to 1-2 pages in 2-column mode!');
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleLandscapeTwoUp = () => {
    setSettings((prev) => ({
      ...prev,
      orientation: 'landscape',
      twoColumnLayout: true,
      landscapeMode: 'continuous',
      margin: 'compact',
      fontSize: 'sm',
      questionSpacing: 'compact',
    }));
    setStatusMessage(isBn ? 'A4 আড়াআড়ি (Landscape) পেজে সমান দুটি কলামে একক প্রশ্নপত্র সাজানো হয়েছে!' : 'Set to A4 Landscape 2-column single question paper!');
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleLandscapeBooklet = () => {
    setSettings((prev) => ({
      ...prev,
      orientation: 'landscape',
      twoColumnLayout: true,
      landscapeMode: 'booklet',
      margin: 'compact',
      questionSpacing: 'compact',
      showCutScissors: false,
    }));
    setStatusMessage(
      isBn
        ? '📖 ৪-পৃষ্ঠার A4 Landscape Booklet Format চালু হয়েছে! (১ম শিট: [Page 4 | Page 1], ২য় শিট: [Page 2 | Page 3])'
        : '📖 4-Page Foldable A4 Booklet Format enabled! (Sheet 1: [Page 4 | Page 1], Sheet 2: [Page 2 | Page 3])'
    );
    setTimeout(() => setStatusMessage(null), 5000);
  };

  const handleApplyExactExamMode = () => {
    setSettings((prev) => ({
      ...prev,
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
    }));
    setTemplateId('classic');
    setStatusMessage(isBn ? '🎯 হুবহু আসল প্রশ্নপত্র মোড সক্রিয় করা হয়েছে! (আসল ফন্ট, দাগ নম্বর ও সমান সাইজ)' : '🎯 Exact Real Exam Replica Mode applied!');
    setTimeout(() => setStatusMessage(null), 4000);
  };

  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 py-3 space-y-4 pb-28">
      {/* Step Tabs */}
      <div className="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl p-1.5 shadow-2xs no-print text-xs gap-1">
        <button
          onClick={() => setActiveStep(1)}
          className={`flex-1 py-2 px-2.5 rounded-xl font-bold transition-all duration-150 text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            activeStep === 1
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942] hover:bg-slate-50'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">1.</span>
          <span>{strings.builderStep1}</span>
        </button>

        <button
          onClick={() => setActiveStep(2)}
          className={`flex-1 py-2 px-2.5 rounded-xl font-bold transition-all duration-150 text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            activeStep === 2
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942] hover:bg-slate-50'
          }`}
        >
          <ListPlus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">2.</span>
          <span>{strings.builderStep2}</span>
        </button>

        <button
          onClick={() => setActiveStep(3)}
          className={`flex-1 py-2 px-2.5 rounded-xl font-bold transition-all duration-150 text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            activeStep === 3
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942] hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">3.</span>
          <span>{strings.builderStep3}</span>
        </button>

        <button
          onClick={() => setActiveStep(4)}
          className={`flex-1 py-2 px-2.5 rounded-xl font-bold transition-all duration-150 text-center flex items-center justify-center gap-1.5 cursor-pointer ${
            activeStep === 4
              ? 'bg-[#0F2942] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0F2942] hover:bg-slate-50'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">4.</span>
          <span>{strings.builderStep4}</span>
        </button>
      </div>

      {/* Live Marks Match Status Bar + Always-Visible Save Paper Button */}
      <div
        className={`p-3 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 no-print shadow-2xs ${
          marksMatch
            ? 'bg-emerald-50/90 border-emerald-200/90 text-emerald-900'
            : 'bg-amber-50/90 border-amber-200/90 text-amber-900'
        }`}
      >
        <div className="flex items-center gap-2">
          {marksMatch ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span className="font-bold">
            {marksMatch ? strings.marksMatched : strings.marksWarning}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-extrabold text-xs bg-white px-2.5 py-1 rounded-lg border border-current shadow-2xs tabular-nums">
            {allocatedMarks} / {fullMarks} {isBn ? 'নম্বর' : 'Marks'}
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0F2942] hover:bg-[#163A5F] text-white rounded-xl font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
            title={isBn ? 'প্রশ্নপত্রটি সংরক্ষণ করুন' : 'Save Question Paper'}
          >
            <Save className="w-3.5 h-3.5 text-amber-400" />
            <span>{strings.savePaper}</span>
          </button>
        </div>
      </div>

      {/* Status toast */}
      {statusMessage && (
        <div className="p-3 rounded-2xl bg-[#0F2942] text-white text-xs font-semibold text-center animate-fade-in shadow-md no-print">
          {statusMessage}
        </div>
      )}

      {/* Exact Real Exam Replica Mode Action Banner (হুবহু প্রশ্নপত্র অপশন) */}
      <div className="bg-gradient-to-r from-[#0B1F33] via-[#0F2942] to-[#1A4269] text-white rounded-2xl p-3.5 sm:p-4 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3.5 no-print border border-[#1E4E79]/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/12 flex items-center justify-center shrink-0 border border-white/20">
            <Award className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-white text-xs sm:text-sm font-['Plus_Jakarta_Sans','Hind_Siliguri',sans-serif]">
                {isBn ? 'হুবহু আসল প্রশ্নপত্র অপশন (1:1 Exact Board Exam Replica)' : '1:1 Exact Real Exam Replica Option'}
              </h3>
              {settings.exactExamMode && (
                <span className="text-[10px] text-amber-300 font-bold">
                  · {isBn ? 'সক্রিয়' : 'Active'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-200/90 leading-tight mt-1 font-['Hind_Siliguri',sans-serif]">
              {isBn
                ? 'একটি ক্লিকেই আসল ছাপা পরীক্ষার প্রশ্নপত্রের মতো হুবহু ফন্ট, দাগ নম্বর, ডানপাশে নম্বর এবং দুই পেজে সমান ফন্ট সাইজে বানিয়ে দেবে।'
                : 'Instantly formats your paper to look identical to printed board exam papers with balanced 2-page typography.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleApplyExactExamMode}
          className="shrink-0 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#0B1F33] rounded-xl font-extrabold text-xs shadow-sm transition-all duration-150 active:scale-95 flex items-center gap-1.5 cursor-pointer"
        >
          <FileCheck className="w-4 h-4" />
          <span>{isBn ? 'হুবহু প্রশ্নপত্রের মতো বানান' : 'Format as Real Exam Paper'}</span>
        </button>
      </div>

      {/* STEP 1: EXAM DETAILS */}
      {activeStep === 1 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{strings.builderStep1}</h3>
              <p className="text-[11px] text-slate-500">Configure examination headers and timetable</p>
            </div>
            <button
              onClick={() => setActiveStep(2)}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold shadow-xs hover:bg-blue-700"
            >
              Next: Questions →
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.examName} *
              </label>
              <input
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                placeholder="e.g. Annual Examination - 2026 / বার্ষিক পরীক্ষা"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.classLevel}
                </label>
                <input
                  type="text"
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  placeholder="Class 10"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.subject}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  placeholder="Mathematics"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.fullMarks}
                </label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={fullMarks}
                  onChange={(e) => setFullMarks(parseInt(e.target.value, 10) || 50)}
                  className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.duration}
                </label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  placeholder="2.5 Hours"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.examDate}
                </label>
                <input
                  type="text"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                  placeholder="15/11/2026"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.defaultInstructions}
              </label>
              <textarea
                value={instructions.join('\n')}
                onChange={(e) =>
                  setInstructions(e.target.value.split('\n').filter(Boolean))
                }
                rows={2}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
                placeholder="Enter one instruction per line"
              />
            </div>

            {/* Institution Header Details (Auto-detected from photo or custom) */}
            <div className="border-t border-slate-100 pt-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <School className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isBn ? 'বিদ্যালয় / প্রতিষ্ঠানের তথ্য (ছবি থেকে স্বয়ংক্রিয়)' : 'Institution Header Details (Auto from Photo)'}</span>
                </span>
                <span className="text-[10px] text-slate-500">
                  {isBn ? 'খালি রাখলে হেডার ছোট হবে' : 'Leave empty to omit'}
                </span>
              </div>

              {/* School Crest / Logo Upload Card */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                    {profile.logoBase64 ? (
                      <img src={profile.logoBase64} alt="Crest" className="w-full h-full object-contain p-1" />
                    ) : (
                      <School className="w-7 h-7 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span>{isBn ? 'বিদ্যালয়ের লোগো / প্রতীক' : 'School Logo / Crest'}</span>
                      {profile.logoBase64 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-extrabold">
                          {isBn ? 'সংযুক্ত' : 'Active'}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {profile.logoBase64
                        ? (isBn ? '✓ প্রশ্নপত্রের উপরে বাম কোণে এই লোগোটি দেখা যাবে' : '✓ Crest will be shown on question paper')
                        : (isBn ? 'প্রশ্নপত্রে আপনার স্কুলের লোগো যুক্ত করতে ফটো বাছুন' : 'Upload image to display crest')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="cursor-pointer py-1.5 px-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{profile.logoBase64 ? (isBn ? 'লোগো পরিবর্তন' : 'Change') : (isBn ? 'লোগো আপলোড' : 'Upload')}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const base64 = reader.result as string;
                          const updated = { ...profile, logoBase64: base64 };
                          setProfile(updated);
                          saveSchoolProfile(updated);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {profile.logoBase64 && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...profile, logoBase64: '' };
                        setProfile(updated);
                        saveSchoolProfile(updated);
                      }}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg text-xs border border-rose-200"
                      title={isBn ? 'লোগো মুছুন' : 'Remove Logo'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.schoolName}
                  </label>
                  <input
                    type="text"
                    value={profile.schoolName || ''}
                    onChange={(e) => setProfile({ ...profile, schoolName: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                    placeholder={isBn ? 'স্কুল/কলেজের নাম (ছবি থেকে নিজে বসবে)' : 'Institution Name'}
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.address}
                  </label>
                  <input
                    type="text"
                    value={profile.address || ''}
                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                    placeholder={isBn ? 'ঠিকানা (যেমন: মিরপুর, ঢাকা)' : 'Location / Address'}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.phone}
                  </label>
                  <input
                    type="text"
                    value={profile.phone || ''}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                    placeholder={isBn ? 'মোবাইল নম্বর' : 'Phone / Mobile'}
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.subHeading}
                  </label>
                  <input
                    type="text"
                    value={profile.subHeading || ''}
                    onChange={(e) => setProfile({ ...profile, subHeading: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-lg"
                    placeholder={isBn ? 'স্থাপিত / কোড / শাখা' : 'Estd / Code / Branch'}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: SECTIONS & QUESTIONS */}
      {activeStep === 2 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200 text-xs">
            <div>
              <h3 className="font-bold text-slate-900">{strings.builderStep2}</h3>
              <p className="text-[11px] text-slate-500">Divide questions into sections, set marks, and edit math formulas</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenOcrModal && (
                <button
                  onClick={onOpenOcrModal}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg font-semibold flex items-center gap-1 shadow-2xs border border-emerald-200"
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isBn ? 'ছবি স্ক্যান করে পেপারে বসান' : 'Scan Photo to Insert'}</span>
                </button>
              )}
              {/* Quick Dag Number Language Toggle */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-blue-200 shadow-2xs text-xs">
                <span className="font-bold text-blue-900 text-[11px] px-1">{isBn ? 'দাগ নং:' : 'Num:'}</span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      numberingLanguage: 'bn',
                      subNumberingStyle: (settings.subNumberingStyle === 'alpha' ? 'bengali' : settings.subNumberingStyle) || 'bengali',
                    })
                  }
                  className={`px-2 py-0.5 rounded-md font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                    (settings.numberingLanguage || 'bn') === 'bn'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="বাংলা দাগ নম্বর: ১, ২, ৩ বা (ক), (খ), (গ)"
                >
                  <span>🇮🇳</span>
                  <span>{isBn ? 'বাংলা' : 'Bangla'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      numberingLanguage: 'en',
                      subNumberingStyle: (settings.subNumberingStyle === 'bengali' ? 'alpha' : settings.subNumberingStyle) || 'alpha',
                    })
                  }
                  className={`px-2 py-0.5 rounded-md font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                    settings.numberingLanguage === 'en'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                  title="English question numbers: 1, 2, 3 or (a), (b), (c)"
                >
                  <span>🇬🇧</span>
                  <span>{isBn ? 'ইংরেজি' : 'English'}</span>
                </button>
              </div>

              <button
                onClick={addSection}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{strings.addSection}</span>
              </button>
              <button
                onClick={() => setActiveStep(3)}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
              >
                Next: Settings →
              </button>
            </div>
          </div>

          {/* Math & Science Symbol Toolbar */}
          <MathSymbolToolbar onInsert={handleInsertSymbol} />

          {/* Sections List */}
          {sections.map((section, sIdx) => {
            const secQuestions = section.questionIds
              .map((id) => questionsMap[id])
              .filter((q): q is Question => Boolean(q));
            const secDetails = getSectionMarksDetails(section, secQuestions, isBn);

            return (
              <div
                key={section.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 space-y-3 text-xs"
              >
                {/* Section Header Controls */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) => updateSectionTitle(section.id, e.target.value)}
                      className="font-bold text-sm text-slate-900 w-full p-1 border-b border-transparent focus:border-blue-500 outline-none"
                      placeholder="Section Title (e.g. ১. সঠিক উত্তরটি বেছে নিয়ে লেখ / ২. যে কোনো তিনটি প্রশ্নের উত্তর দাও)"
                    />
                    <input
                      type="text"
                      value={section.instructions || ''}
                      onChange={(e) => updateSectionInstructions(section.id, e.target.value)}
                      className="text-xs text-slate-500 w-full p-1 border-b border-transparent focus:border-blue-500 outline-none"
                      placeholder="Section instructions (e.g. Answer all questions / যে কোনো তিনটি প্রশ্নের উত্তর দাও)"
                    />
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openQuestionPicker(section.id)}
                      className="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{strings.selectFromBank}</span>
                    </button>
                    <button
                      onClick={() => removeSection(section.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                      title="Remove section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Section Choice & Marks Allocation Controls (Matching User Photo) */}
                <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/90 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <Sliders className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isBn ? 'উত্তর দেওয়ার সংখ্যা:' : 'Questions to Answer:'}</span>
                    </span>

                    {/* Quick Attempt Count Selector */}
                    <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => updateSectionAttemptCount(section.id, section.questionIds.length)}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                          (!section.attemptCount || (section.questionIds.length > 0 && section.attemptCount >= section.questionIds.length))
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {isBn ? `সকল প্রশ্ন (${formatBengaliNumber(section.questionIds.length, isBn)}টি)` : `All (${section.questionIds.length})`}
                      </button>
                      {Array.from(
                        {
                          length:
                            section.questionIds.length > 0
                              ? Math.min(section.questionIds.length - 1, 15)
                              : 10,
                        },
                        (_, i) => i + 1
                      ).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => updateSectionAttemptCount(section.id, cnt)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                            section.attemptCount === cnt
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {isBn ? `যে কোনো ${formatBengaliNumber(cnt, isBn)}টি` : `Any ${cnt}`}
                        </button>
                      ))}
                      {section.questionIds.length > 16 && (
                        <div className="flex items-center gap-1 pl-1.5 ml-0.5 border-l border-slate-200">
                          <span className="text-[11px] font-semibold text-slate-500">
                            {isBn ? 'অন্যান্য:' : 'Custom:'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={section.questionIds.length}
                            value={
                              section.attemptCount && section.attemptCount < section.questionIds.length
                                ? section.attemptCount
                                : ''
                            }
                            placeholder={isBn ? 'সংখ্যা' : '#'}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!isNaN(val) && val >= 1) {
                                updateSectionAttemptCount(section.id, Math.min(val, section.questionIds.length));
                              }
                            }}
                            className="w-14 px-1.5 py-0.5 text-[11px] font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded focus:border-emerald-500 outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Marks Formula Preview Badge */}
                  {secQuestions.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-700">{isBn ? 'সেকশন নম্বর:' : 'Section Marks:'}</span>
                      <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-mono font-bold text-xs border border-blue-200">
                        [{secDetails.formula}]
                      </span>
                      <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                        {isBn ? `+${formatBengaliNumber(secDetails.totalMarks, isBn)} যোগ হবে` : `+${secDetails.totalMarks}`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Section Questions */}
                <div className="space-y-2">
                  {section.questionIds.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      {strings.noQuestionsInSection}
                    </div>
                  ) : (
                    section.questionIds.map((qId, qIdx) => {
                      const question = questionsMap[qId];
                      if (!question) return null;

                      const dagNong = formatQuestionNumber(
                        sIdx,
                        qIdx,
                        qIdx + 1,
                        settings.numberingFormat || 'sub_numbers',
                        settings.subNumberingStyle || (settings.numberingLanguage === 'en' ? 'alpha' : 'bengali'),
                        isBn,
                        settings.numberingLanguage
                      );

                      return (
                        <div
                          key={qId}
                          className={`p-2.5 bg-slate-50 border rounded-xl flex items-start justify-between gap-2 text-xs transition ${
                            activeFocusQuestionId === qId
                              ? 'border-blue-500 ring-1 ring-blue-500/20 bg-blue-50/20'
                              : 'border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-start gap-2 flex-1">
                            <span className="font-bold text-blue-700 shrink-0 mt-1 min-w-[28px] bg-blue-100/70 text-center py-0.5 px-1.5 rounded-md text-[11px]">
                              {dagNong}
                            </span>
                            <div className="space-y-1.5 flex-1">
                              <textarea
                                value={question.text}
                                onChange={(e) => updateQuestionText(qId, e.target.value)}
                                onFocus={() => setActiveFocusQuestionId(qId)}
                                rows={2}
                                className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 leading-relaxed outline-none focus:ring-1 focus:ring-blue-500"
                                placeholder="Question statement..."
                              />
                              {/[\/√∛∜^²³⁴⁵⁶⁷⁸⁹]|\\frac|\\sqrt/.test(question.text || '') && (
                                <div className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-bold text-[#0F2942] shrink-0">
                                    {isBn ? 'গাণিতিক প্রিভিউ:' : 'Math Preview:'}
                                  </span>
                                  <MathFormattedText text={question.text} className="font-medium text-slate-900" />
                                </div>
                              )}
                              {question.type === 'mcq' && question.options && (
                                <div className="space-y-1.5 pt-1">
                                  <div className="flex items-center justify-between gap-2 bg-emerald-50/80 px-2.5 py-1 rounded-lg border border-emerald-200">
                                    <span className="text-[10.5px] font-bold text-emerald-950">
                                      🔘 {isBn ? 'অপশনগুলোর অবস্থান:' : 'Options Position:'}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setQuestionsMap((prev) => ({
                                            ...prev,
                                            [qId]: { ...question, optionsLayout: 'below' },
                                          }))
                                        }
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                                          (question.optionsLayout || settings.mcqOptionsLayout || 'below') === 'below'
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-emerald-50'
                                        }`}
                                      >
                                        ⤵️ {isBn ? 'প্রশ্নের নিচে (ছবির মতো)' : 'Below Question'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setQuestionsMap((prev) => ({
                                            ...prev,
                                            [qId]: { ...question, optionsLayout: 'inline' },
                                          }))
                                        }
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                                          (question.optionsLayout || settings.mcqOptionsLayout || 'below') === 'inline'
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-emerald-50'
                                        }`}
                                      >
                                        ↔️ {isBn ? 'প্রশ্নের পাশাপাশি' : 'Beside Question'}
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {question.options.map((opt, oIdx) => (
                                      <div key={oIdx} className="flex items-center gap-1 text-[11px]">
                                        <span className="font-semibold text-slate-600">
                                          {String.fromCharCode(65 + oIdx)})
                                        </span>
                                        <input
                                          type="text"
                                          value={opt}
                                          onChange={(e) => {
                                            const opts = [...(question.options || [])];
                                            opts[oIdx] = e.target.value;
                                            setQuestionsMap((prev) => ({
                                              ...prev,
                                              [qId]: { ...question, options: opts },
                                            }));
                                          }}
                                          className="flex-1 p-1 bg-white border border-slate-200 rounded"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Reorder and Marks */}
                          <div className="flex items-center gap-1 shrink-0 pt-1">
                            <div className="flex items-center gap-1 text-[11px]">
                              <span className="text-slate-500 font-semibold">Marks:</span>
                              <input
                                type="number"
                                min={1}
                                max={20}
                                value={question.marks}
                                onChange={(e) =>
                                  updateQuestionMarks(qId, parseInt(e.target.value, 10) || 1)
                                }
                                className="w-10 text-center bg-white border border-slate-200 rounded py-0.5 font-bold"
                              />
                            </div>

                            <button
                              onClick={() => moveQuestion(section.id, qIdx, qIdx - 1)}
                              disabled={qIdx === 0}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveQuestion(section.id, qIdx, qIdx + 1)}
                              disabled={qIdx === section.questionIds.length - 1}
                              className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => removeQuestionFromSection(section.id, qId)}
                              className="p-1 text-rose-400 hover:text-rose-600"
                              title="Remove from section"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STEP 3: SETTINGS & TEMPLATES */}
      {activeStep === 3 && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{strings.builderStep3}</h3>
              <p className="text-[11px] text-slate-500">Configure page size, margins, Bengali fonts, and design</p>
            </div>
            <button
              onClick={() => setActiveStep(4)}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold shadow-xs hover:bg-blue-700"
            >
              Preview & Export →
            </button>
          </div>

          {/* Exact Real Exam Replica Mode Option */}
          <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                <Award className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                    {isBn ? 'হুবহু আসল প্রশ্নপত্র মোড (1:1 Exact Real Exam Replica)' : '1:1 Exact Real Exam Replica'}
                  </h4>
                  <span className="text-[10px] text-emerald-800 font-bold">
                    · {isBn ? 'সেরা ছাপার মান' : 'Best Print'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {isBn
                    ? 'আসল ছাপা স্কুল বা বোর্ড পরীক্ষার প্রশ্নপত্রের মতো হুবহু ফন্ট (হিন্দ শিলিগুড়ি), দাগ নম্বর (১, ২ বা ক, খ), ডানপাশে নম্বর এবং দুই পেজে সমান ফন্ট সাইজে প্রশ্নপত্র বানিয়ে দেবে।'
                    : 'Formats paper into authentic board exam layout with Hind Siliguri typography, balanced scaling, and exact right-margin marks.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleApplyExactExamMode}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs shadow-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <FileCheck className="w-4 h-4 text-amber-300" />
                <span>{isBn ? 'হুবহু প্রশ্নপত্রের মতো বানান' : 'Make Exam Replica'}</span>
              </button>
            </div>
          </div>

          {/* 1-2 Page Auto-Fit Action Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0F2942] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Columns2 className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-xs">
                  {isBn ? '১-২ পেজে সুন্দরভাবে সাজান (Auto-Fit 1-2 Pages)' : 'Auto-Fit into 1-2 Pages'}
                </h4>
                <p className="text-[11px] text-slate-600">
                  {isBn
                    ? '৩২টি বা ততোধিক প্রশ্নকে স্বয়ংক্রিয়ভাবে ২ কলাম এবং মার্জিত কম্প্যাক্ট লেআউটে সাজিয়ে পেজের সংখ্যা কমিয়ে আনুন।'
                    : 'Automatically arrange questions in 2 balanced columns with compact exam spacing.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAutoFitTwoPages}
              className="shrink-0 px-3.5 py-2 bg-[#0F2942] hover:bg-[#163A5F] text-white rounded-xl font-bold shadow-xs active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{isBn ? '১-২ পেজে ফিট করুন' : 'Apply 1-2 Page Fit'}</span>
            </button>
          </div>

          {/* Template Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-slate-800 text-xs">
                {strings.template}
              </label>
              <button
                onClick={onOpenTemplatesModal}
                className="text-blue-600 font-semibold text-xs hover:underline flex items-center gap-1"
              >
                <LayoutTemplate className="w-3.5 h-3.5" /> View Gallery
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'classic', label: 'Classic School' },
                { id: 'modern', label: 'Modern' },
                { id: 'minimal', label: 'Minimal' },
                { id: 'formal', label: 'Formal' },
                { id: 'elegant', label: 'Elegant Border' },
                { id: 'bengali', label: 'Bengali School (বাংলা)' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(t.id as TemplateId)}
                  className={`p-2.5 rounded-xl border text-center transition font-semibold ${
                    templateId === t.id
                      ? 'border-blue-600 bg-blue-50/50 text-blue-900 shadow-2xs'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Paper Dimensions & Margins */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.paperSize}
              </label>
              <select
                value={settings.paperSize}
                onChange={(e) =>
                  setSettings({ ...settings, paperSize: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="a4">A4 (Standard 210×297mm)</option>
                <option value="letter">US Letter (8.5×11 in)</option>
                <option value="legal">Legal (8.5×14 in)</option>
                <option value="a5">A5 (Pocket Quiz 148×210mm)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.orientation}
              </label>
              <select
                value={settings.orientation}
                onChange={(e) =>
                  setSettings({ ...settings, orientation: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="portrait">{strings.portrait}</option>
                <option value="landscape">{strings.landscape}</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.margin}
              </label>
              <select
                value={settings.margin}
                onChange={(e) =>
                  setSettings({ ...settings, margin: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="compact">{strings.compact}</option>
                <option value="normal">{strings.normal}</option>
                <option value="wide">{strings.wide}</option>
              </select>
            </div>
          </div>

          {/* Foldable A4 Booklet Printing Format Selector Card in Step 3 */}
          <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 p-3.5 rounded-xl border-2 border-amber-300 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-black text-amber-950 text-xs sm:text-sm flex items-center gap-1.5">
                  <span>📖</span>
                  <span>
                    {isBn
                      ? '৪-পৃষ্ঠার ভাঁজ করা বই ফরম্যাট (Foldable A4 Landscape Booklet Format)'
                      : 'Foldable A4 Landscape Booklet Printing Format (4 Pages)'}
                  </span>
                </h4>
                <p className="text-[11px] text-amber-900/90 mt-0.5 leading-snug">
                  {isBn
                    ? '১ম শিট (সামনে): বাম পাশে Page 4, ডান পাশে Page 1 • ২য় শিট (পিছনে): বাম পাশে Page 2, ডান পাশে Page 3। Both Sides প্রিন্ট করে মাঝখানে ভাঁজ করলে বইয়ের মতো ১, ২, ৩, ৪ ক্রমে পড়া যাবে।'
                    : 'Sheet 1 (Front): Left = Page 4, Right = Page 1 • Sheet 2 (Back): Left = Page 2, Right = Page 3. Print Duplex & fold in center like a book.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLandscapeBooklet}
                className={`shrink-0 px-3.5 py-2 rounded-xl font-black text-xs transition cursor-pointer shadow-xs flex items-center gap-1.5 ${
                  settings.orientation === 'landscape' && settings.landscapeMode === 'booklet'
                    ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                    : 'bg-white text-amber-950 border border-amber-400 hover:bg-amber-100'
                }`}
              >
                <span>📖</span>
                <span>
                  {settings.orientation === 'landscape' && settings.landscapeMode === 'booklet'
                    ? (isBn ? 'বুকলেট ফরম্যাট চালু আছে ✓' : 'Booklet Active ✓')
                    : (isBn ? '৪-পৃষ্ঠার বুকলেট চালু করুন' : 'Enable 4-Page Booklet')}
                </span>
              </button>
            </div>
          </div>

          {/* Top Header Format & Style - 6 Exact Headers */}
          <div className="bg-gradient-to-r from-slate-50 via-blue-50 to-indigo-50 p-3.5 rounded-xl border border-blue-200/90 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                <span>👑</span>
                <span>{isBn ? 'প্রশ্নপত্রের উপরের হেডার ডিজাইন:' : 'Top Header Design:'}</span>
              </span>
              <span className="text-[10px] text-blue-800 font-bold bg-white px-2.5 py-0.5 rounded-full border border-blue-200 shadow-2xs">
                {SIX_HEADER_CONFIGS.find((c) => c.id === settings.headerFormat)?.titleBn || (isBn ? '১. রয়্যাল ফ্লোরাল কার্তুশ' : 'Header Active')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SIX_HEADER_CONFIGS.map((cfg, idx) => {
                const isSelected = (settings.headerFormat || 'header_1_floral') === cfg.id;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => setSettings({ ...settings, headerFormat: cfg.id })}
                    className={`p-2.5 rounded-lg border text-left font-bold text-xs transition cursor-pointer flex flex-col justify-between gap-1 ${
                      isSelected
                        ? 'border-blue-700 bg-blue-600 text-white shadow-sm ring-2 ring-blue-400/40'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1 w-full">
                      <div className="text-[11.5px] font-bold leading-tight">
                        {isBn ? cfg.titleBn : cfg.titleEn}
                      </div>
                      <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-xs shrink-0 ${
                        isSelected ? 'bg-white text-blue-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        #{idx + 1}
                      </span>
                    </div>
                    <div className={`text-[9.5px] font-normal leading-snug line-clamp-2 ${
                      isSelected ? 'text-blue-100' : 'text-slate-500'
                    }`}>
                      {cfg.descBn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Header Color Mode Selector (সাদাকালো vs রঙিন) */}
            <div className="pt-2 border-t border-blue-200/70 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                <span>🎨</span>
                <span>{isBn ? 'হেডারের কালার মোড (সাদাকালো / রঙিন):' : 'Header Color Mode:'}</span>
              </span>
              <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-300">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, bannerColorMode: 'bw' })}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                    (settings.bannerColorMode || 'bw') === 'bw'
                      ? 'bg-black text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>🖤</span>
                  <span>{isBn ? 'সাদা কালো (প্রিন্ট ফ্রেন্ডলি)' : 'Black & White'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, bannerColorMode: 'color' })}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                    settings.bannerColorMode === 'color'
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

          {/* Column Layout & Spacing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 bg-slate-50/70 p-3 rounded-xl border border-slate-200/80">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                {isBn ? 'কলাম লেআউট (Columns)' : 'Column Layout'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, twoColumnLayout: false })}
                  className={`py-2 px-2.5 rounded-lg border text-center font-bold text-xs transition ${
                    !settings.twoColumnLayout
                      ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                      : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {isBn ? '১ কলাম' : '1 Column'}
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, twoColumnLayout: true })}
                  className={`py-2 px-2.5 rounded-lg border text-center font-bold text-xs transition flex items-center justify-center gap-1 ${
                    settings.twoColumnLayout
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                      : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{isBn ? '২ কলাম (দ্বিকলাম)' : '2 Columns'}</span>
                  <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400 text-slate-900 font-extrabold">
                    {isBn ? 'বোর্ড স্টাইল' : 'Board'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-800 block mb-1">
                {isBn ? 'প্রশ্নের ব্যবধান / ঘনত্ব (Density)' : 'Question Spacing'}
              </label>
              <select
                value={settings.questionSpacing || 'compact'}
                onChange={(e) =>
                  setSettings({ ...settings, questionSpacing: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
              >
                <option value="compact">কম্প্যাক্ট (Compact - ১-২ পেজে ফিট)</option>
                <option value="normal">স্বাভাবিক (Normal)</option>
                <option value="relaxed">ফাঁকা ফাঁকা (Relaxed)</option>
              </select>
            </div>
          </div>

          {/* Typography & Layout Toggles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.fontSize}
              </label>
              <select
                value={settings.fontSize}
                onChange={(e) =>
                  setSettings({ ...settings, fontSize: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="sm">Small (12px - Eco)</option>
                <option value="md">Medium (13.5px - Standard)</option>
                <option value="lg">Large (14.5px - High Print Legibility)</option>
                <option value="xl">Extra Large (16px - Big & Crisp)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Bangla / Academic Font
              </label>
              <select
                value={settings.fontFamily || 'hind'}
                onChange={(e) =>
                  setSettings({ ...settings, fontFamily: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="hind">হিন্দ শিলিগুড়ি (Hind Siliguri - ছবিতে থাকা আসল ফন্ট)</option>
                <option value="serif">নোতো সেরিফ (Noto Serif - ক্লাসিক বইয়ের মতো)</option>
                <option value="anek">অনেক বাংলা (Anek Bangla - আধুনিক)</option>
                <option value="baloo">বালু দা ২ (Baloo Da 2 - স্পষ্ট ও আকর্ষণীয়)</option>
                <option value="noto_sans">নোতো সান্স (Noto Sans Bengali)</option>
                <option value="tiro">তিরো বাংলা (Tiro Bangla - ঐতিহ্যবাহী)</option>
                <option value="sans">Plus Jakarta Sans (ইংরেজি)</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Language in Paper
              </label>
              <select
                value={settings.language}
                onChange={(e) =>
                  setSettings({ ...settings, language: e.target.value as any })
                }
                className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
              >
                <option value="bn">Bengali (বাংলা সংখ্যা ও হেডার)</option>
                <option value="en">English (123 & English Header)</option>
              </select>
            </div>
          </div>

          {/* Question Dag Nong (Numbering) Language & Style Controls */}
          <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                <span>🔢</span>
                <span>{isBn ? 'প্রশ্নগুলির দাগ নম্বর অপশন (Dag Numbering Language & Style)' : 'Question Dag Numbering'}</span>
              </span>
              <span className="text-[11px] text-blue-700 font-medium">
                {isBn ? 'বাংলা ও ইংরেজি উভয় অপশন' : 'Bengali & English Options'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Option 1: Language (বাংলা vs ইংরেজি) */}
              <div>
                <label className="font-bold text-slate-800 block mb-1 text-[11.5px]">
                  {isBn ? '১. দাগ নম্বরের ভাষা (Language)' : '1. Numbering Language'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextSub = (settings.subNumberingStyle === 'alpha' ? 'bengali' : settings.subNumberingStyle) || 'bengali';
                      setSettings({
                        ...settings,
                        numberingLanguage: 'bn',
                        subNumberingStyle: nextSub,
                      });
                    }}
                    className={`py-2 px-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1 border transition cursor-pointer ${
                      (settings.numberingLanguage || 'bn') === 'bn'
                        ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>🇮🇳</span>
                    <span>{isBn ? 'বাংলা' : 'Bangla'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextSub = (settings.subNumberingStyle === 'bengali' ? 'alpha' : settings.subNumberingStyle) || 'alpha';
                      setSettings({
                        ...settings,
                        numberingLanguage: 'en',
                        subNumberingStyle: nextSub,
                      });
                    }}
                    className={`py-2 px-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1 border transition cursor-pointer ${
                      settings.numberingLanguage === 'en'
                        ? 'bg-blue-600 text-white border-blue-700 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>🇬🇧</span>
                    <span>{isBn ? 'ইংরেজি' : 'English'}</span>
                  </button>
                </div>
              </div>

              {/* Option 2: Format (Sub-numbers vs Continuous) */}
              <div>
                <label className="font-bold text-slate-800 block mb-1 text-[11.5px]">
                  {isBn ? '২. দাগ নং ফরম্যাট (Format)' : '2. Numbering Format'}
                </label>
                <select
                  value={settings.numberingFormat || 'sub_numbers'}
                  onChange={(e) =>
                    setSettings({ ...settings, numberingFormat: e.target.value as any })
                  }
                  className="w-full p-2 bg-white border border-blue-300 rounded-lg text-xs font-bold text-slate-900 cursor-pointer h-[38px]"
                >
                  <option value="sub_numbers">
                    {(settings.numberingLanguage || 'bn') === 'bn'
                      ? 'বিভাগভিত্তিক উপ-দাগ: (ক), (খ), (গ)...'
                      : 'Section Sub-numbers: (a), (b), (c)...'}
                  </option>
                  <option value="continuous">
                    {(settings.numberingLanguage || 'bn') === 'bn'
                      ? 'ধারাবাহিক সংখ্যা: ১, ২, ৩... ১৪'
                      : 'Continuous Numbers: 1, 2, 3... 14'}
                  </option>
                </select>
              </div>

              {/* Option 3: Sub-numbering Style */}
              <div>
                <label className="font-bold text-slate-800 block mb-1 text-[11.5px]">
                  {isBn ? '৩. উপ-দাগের ধরন (Sub-Style)' : '3. Sub-Number Style'}
                </label>
                <select
                  value={settings.subNumberingStyle || ((settings.numberingLanguage || 'bn') === 'bn' ? 'bengali' : 'alpha')}
                  onChange={(e) =>
                    setSettings({ ...settings, subNumberingStyle: e.target.value as any })
                  }
                  disabled={settings.numberingFormat === 'continuous'}
                  className="w-full p-2 bg-white border border-blue-300 rounded-lg text-xs font-semibold text-slate-900 disabled:opacity-50 cursor-pointer h-[38px]"
                >
                  {(settings.numberingLanguage || 'bn') === 'bn' ? (
                    <>
                      <option value="bengali">বাংলা বর্ণ: (ক), (খ), (গ), (ঘ), (ঙ)...</option>
                      <option value="numeric">বাংলা সংখ্যা: (১), (২), (৩), (৪)...</option>
                      <option value="alpha">ইংরেজি বর্ণ: (a), (b), (c), (d), (e)...</option>
                      <option value="roman">রোমান সংখ্যা: (i), (ii), (iii), (iv)...</option>
                    </>
                  ) : (
                    <>
                      <option value="alpha">English Letters: (a), (b), (c), (d), (e)...</option>
                      <option value="numeric">Numbers in Brackets: (1), (2), (3), (4)...</option>
                      <option value="roman">Roman Numerals: (i), (ii), (iii), (iv)...</option>
                      <option value="bengali">Bengali Letters: (ক), (খ), (গ), (ঘ)...</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showLogo ?? false}
                onChange={(e) =>
                  setSettings({ ...settings, showLogo: e.target.checked })
                }
                className="rounded text-blue-600"
              />
              <span className="font-semibold text-slate-800">
                {isBn ? 'লোগো প্রদর্শন করুন (Show School Logo)' : 'Show School Logo'}
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showStudentInfo}
                onChange={(e) =>
                  setSettings({ ...settings, showStudentInfo: e.target.checked })
                }
                className="rounded text-blue-600"
              />
              <span>{strings.showStudentInfo}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showMarksInMargin}
                onChange={(e) =>
                  setSettings({ ...settings, showMarksInMargin: e.target.checked })
                }
                className="rounded text-blue-600"
              />
              <span>{strings.showMarksInMargin}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showPageNumbers}
                onChange={(e) =>
                  setSettings({ ...settings, showPageNumbers: e.target.checked })
                }
                className="rounded text-blue-600"
              />
              <span>{strings.showPageNumbers}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showSectionUnderline ?? false}
                onChange={(e) =>
                  setSettings({ ...settings, showSectionUnderline: e.target.checked })
                }
                className="rounded text-blue-600"
              />
              <span className="font-semibold text-slate-800">
                {isBn
                  ? 'প্রশ্নের দাগ নম্বরের হেডারের নিচে লম্বা দাগ (Underline Question Headers)'
                  : 'Underline question/section headers'}
              </span>
            </label>
          </div>
        </div>
      )}

      {/* STEP 4: PREVIEW & EXPORT ACTIONS */}
      {activeStep === 4 && (
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-slate-200 shadow-2xs no-print text-xs">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <button
                onClick={handleSave}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-xs transition w-full sm:w-auto cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{strings.savePaper}</span>
              </button>

              <button
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-600/20 transition disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                title={isBn ? '৩০০ ডিপিআই প্রিন্ট কোয়ালিটিতে সম্পূর্ণ পরিষ্কার PDF ডাউনলোড' : 'Download 300 DPI Crystal Clear PDF'}
              >
                <Download className={`w-4 h-4 ${isExportingPdf ? 'animate-bounce' : ''}`} />
                <span>{isExportingPdf ? (isBn ? 'PDF তৈরি হচ্ছে...' : 'Generating PDF...') : strings.downloadPdf}</span>
              </button>

              {/* Scissors in PDF / Download Toggle */}
              <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:justify-start gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-700 px-1.5 flex items-center gap-1 shrink-0">
                <span>✂️</span>
                <span>{isBn ? 'কাঁচির ছবি:' : 'Scissors:'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, showCutScissors: false }))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    settings.showCutScissors !== true
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title={isBn ? 'পিডিএফ বা ডাউনলোডে কোনো কাঁচির ছবি থাকবে না (প্রস্তাবিত)' : 'Disable scissors in PDF / download'}
                >
                  {isBn ? 'বন্ধ (অফ)' : 'Off (Clean)'}
                </button>
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, showCutScissors: true, showCutLine: true }))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    settings.showCutScissors === true
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title={isBn ? 'কাটার দাগে কাঁচির ছবি সহ' : 'Show scissors icon'}
                >
                  {isBn ? 'চালু (অন)' : 'On'}
                </button>
              </div>

              {/* MCQ Options Placement Toggle (প্রশ্নের নিচে ছবির মতো vs প্রশ্নের পাশাপাশি) */}
              <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:justify-start gap-1 bg-emerald-50/90 p-1 rounded-xl border-2 border-emerald-400 shadow-2xs">
                <span className="text-[11px] font-bold text-emerald-950 px-1.5 flex items-center gap-1 shrink-0">
                  <span>🔘</span>
                  <span>{isBn ? 'MCQ অপশন:' : 'MCQ Options:'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSettings((s) => ({ ...s, mcqOptionsLayout: 'below' }));
                    setQuestionsMap((prev) => {
                      const next: Record<string, Question> = {};
                      Object.entries(prev).forEach(([k, v]) => {
                        next[k] = { ...v, optionsLayout: 'below' };
                      });
                      return next;
                    });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    (settings.mcqOptionsLayout || 'below') === 'below'
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900 bg-white/70'
                  }`}
                  title={isBn ? 'ছবির মতো প্রশ্নের নিচে অপশনগুলো সাজান' : 'Place options below question'}
                >
                  ⤵️ {isBn ? 'প্রশ্নের নিচে (ছবির মতো)' : 'Below Question'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettings((s) => ({ ...s, mcqOptionsLayout: 'inline' }));
                    setQuestionsMap((prev) => {
                      const next: Record<string, Question> = {};
                      Object.entries(prev).forEach(([k, v]) => {
                        next[k] = { ...v, optionsLayout: 'inline' };
                      });
                      return next;
                    });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    settings.mcqOptionsLayout === 'inline'
                      ? 'bg-emerald-700 text-white shadow-2xs'
                      : 'text-slate-700 hover:text-slate-900 bg-white/70'
                  }`}
                  title={isBn ? 'প্রশ্নের ঠিক ডানপাশে একই লাইনে অপশনগুলো পাশাপাশি সাজান' : 'Place options beside question on the same line'}
                >
                  ↔️ {isBn ? 'প্রশ্নের পাশাপাশি' : 'Beside Question'}
                </button>
              </div>

              {/* Prominent Green Button - Fully responsive, centered, never overflows off screen */}
              <button
                type="button"
                onClick={handleLandscapeTwoUp}
                className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition active:scale-95 shadow-md w-full sm:w-auto ${
                  settings.orientation === 'landscape' && settings.landscapeMode !== 'booklet'
                    ? 'bg-emerald-600 text-white shadow-emerald-600/20 ring-2 ring-emerald-400'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700 shadow-teal-600/20'
                }`}
                title={isBn ? 'A4 আড়াআড়ি (Landscape) পেজে সমান দুটি কলামে একক প্রশ্নপত্র সাজান' : 'A4 Landscape 2-Equal-Columns single paper'}
              >
                <Columns2 className="w-3.5 h-3.5 text-amber-300" />
                <span>{isBn ? 'আড়াআড়ি ২ কলাম (একক পেপার)' : 'Landscape 2-Cols'}</span>
              </button>

              {/* Prominent Amber Button - Foldable A4 4-Page Booklet Printing Format */}
              <button
                type="button"
                onClick={handleLandscapeBooklet}
                className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs cursor-pointer transition active:scale-95 shadow-md w-full sm:w-auto ${
                  settings.orientation === 'landscape' && settings.landscapeMode === 'booklet'
                    ? 'bg-amber-600 text-white shadow-amber-600/30 ring-2 ring-amber-400'
                    : 'bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-700 hover:to-orange-700 shadow-amber-600/20'
                }`}
                title={
                  isBn
                    ? 'Foldable A4 Landscape Booklet Format: মোট ৪টি পৃষ্ঠা ([Page 4 | Page 1] এবং [Page 2 | Page 3]), মাঝখান দিয়ে ভাঁজ করে বইয়ের মতো ব্যবহারের জন্য'
                    : 'Foldable A4 4-Page Booklet Printing Format ([Page 4 | Page 1] & [Page 2 | Page 3])'
                }
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isBn ? '৪-পৃষ্ঠার বুকলেট ফরম্যাট (Booklet)' : '4-Page Booklet Format'}</span>
              </button>

              <button
                type="button"
                onClick={handleAutoFitTwoPages}
                className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-[#0F2942] hover:bg-[#163A5F] text-white rounded-xl font-bold shadow-xs transition active:scale-95 text-xs cursor-pointer w-full sm:w-auto"
                title={isBn ? 'প্রশ্নপত্রটি ২ কলাম ও কম্প্যাক্ট স্টাইলে ১-২ পেজে সাজান' : 'Auto-Fit to 1-2 Pages'}
              >
                <Columns2 className="w-3.5 h-3.5 text-amber-400" />
                <span>{isBn ? '১-২ পেজে ফিট' : 'Fit 1-2 Pages'}</span>
              </button>

              <div className="col-span-2 sm:col-span-1 sm:ml-auto grid grid-cols-2 gap-2 sm:flex sm:w-auto">
                <button
                  onClick={handlePrint}
                  className="flex items-center justify-center gap-1 px-3 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{strings.printPaper}</span>
                </button>

                <button
                  onClick={handleSharePdf}
                  className="flex items-center justify-center gap-1 px-3 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{strings.sharePaper}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Layout & Density Bar in Preview */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-3 text-xs no-print">
            <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
              <span className="font-bold text-slate-700 shrink-0">{isBn ? 'পেজ লেআউট:' : 'Layout:'}</span>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, orientation: 'portrait' })}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  settings.orientation !== 'landscape'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'লম্বালম্বি (Portrait)' : 'Portrait'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    orientation: 'landscape',
                    twoColumnLayout: true,
                    landscapeMode: 'continuous',
                  })
                }
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1 shrink-0 cursor-pointer ${
                  settings.orientation === 'landscape' && settings.landscapeMode !== 'booklet'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{isBn ? 'আড়াআড়ি ২ কলাম (একক পেপার)' : 'Landscape 2-Cols'}</span>
              </button>
              <button
                type="button"
                onClick={handleLandscapeBooklet}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition flex items-center gap-1 shrink-0 cursor-pointer ${
                  settings.orientation === 'landscape' && settings.landscapeMode === 'booklet'
                    ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-300'
                    : 'bg-amber-50 border border-amber-300 text-amber-950 hover:bg-amber-100'
                }`}
              >
                <span>📖</span>
                <span>{isBn ? '৪-পৃষ্ঠার বুকলেট (Foldable Booklet)' : '4-Page Booklet'}</span>
              </button>
            </div>

            {/* If Landscape: 1টি একক প্রশ্নপত্র (ধারাবাহিক) vs ৪-পৃষ্ঠার বুকলেট vs ২টি ডবল কপি */}
            {settings.orientation === 'landscape' && (
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-emerald-300 shadow-2xs flex-wrap w-full sm:w-auto">
                <span className="font-bold text-emerald-900 text-[11px] px-1 shrink-0">{isBn ? 'মোড:' : 'Mode:'}</span>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, landscapeMode: 'continuous' })}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                    (settings.landscapeMode || 'continuous') === 'continuous'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title="১টি একক প্রশ্নপত্র: বাম কলাম থেকে ডান কলামে ধারাবাহিক প্রশ্ন প্রবাহিত হবে"
                >
                  {isBn ? '১টি একক প্রশ্নপত্র' : '1 Single Paper'}
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, landscapeMode: 'booklet' })}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                    settings.landscapeMode === 'booklet'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-amber-900 bg-amber-50 hover:bg-amber-100'
                  }`}
                  title="Foldable A4 Booklet: ১ম শিট [Page 4 | Page 1], ২য় শিট [Page 2 | Page 3]"
                >
                  {isBn ? '📖 ৪-পৃষ্ঠার বুকলেট' : '📖 4-Page Booklet'}
                </button>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, landscapeMode: 'duplicate' })}
                  className={`px-2 py-1 rounded-lg font-medium text-[11px] transition cursor-pointer ${
                    settings.landscapeMode === 'duplicate'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                  title="২টি ডবল কপি: ১ পেজে ২টি কপি, মাঝখানে কাটার লাইন"
                >
                  {isBn ? '২টি ডবল কপি' : '2-Up Duplicate'}
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">{isBn ? 'ফন্ট সাইজ:' : 'Font:'}</span>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, fontSize: 'sm' })}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  settings.fontSize === 'sm'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'ছোট (12px - পেজ বাঁচে)' : 'Small'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, fontSize: 'md' })}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  settings.fontSize === 'md'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'মাঝারি' : 'Medium'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, fontSize: 'lg' })}
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  settings.fontSize === 'lg'
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'bg-white border border-purple-300 text-purple-900 hover:bg-purple-50'
                }`}
                title="বড় ও স্পষ্ট লেখা - প্রিন্ট করার পর সবচেয়ে সুন্দর দেখায়"
              >
                {isBn ? 'বড় (স্পষ্ট প্রিন্ট)' : 'Large'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, fontSize: 'xl' })}
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  settings.fontSize === 'xl'
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'bg-white border border-purple-300 text-purple-900 hover:bg-purple-50'
                }`}
                title="খুব বড় ও আকর্ষণীয় লেখা"
              >
                {isBn ? 'খুব বড় (XL)' : 'XL'}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">{isBn ? 'বাংলা ফন্ট:' : 'Bangla Font:'}</span>
              <select
                value={settings.fontFamily || 'hind'}
                onChange={(e) =>
                  setSettings({ ...settings, fontFamily: e.target.value as any })
                }
                className="py-1 px-2 bg-white border border-blue-400 rounded-lg font-bold text-blue-950 text-xs shadow-2xs focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="hind">হিন্দ শিলিগুড়ি (Hind Siliguri - আদর্শ প্রশ্নপত্র)</option>
                <option value="anek">অনেক বাংলা (Anek Bangla - আধুনিক)</option>
                <option value="baloo">বালু দা ২ (Baloo Da 2 - স্পষ্ট ও আকর্ষণীয়)</option>
                <option value="serif">নোতো সেরিফ (Noto Serif - ক্লাসিক বইয়ের মতো)</option>
                <option value="noto_sans">নোতো সান্স (Noto Sans)</option>
                <option value="tiro">তিরো বাংলা (Tiro Bangla - ঐতিহ্যবাহী)</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">{isBn ? 'ফাঁকা জায়গা:' : 'Spacing:'}</span>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, questionSpacing: 'compact' })}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  (settings.questionSpacing || 'compact') === 'compact'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'কম্প্যাক্ট' : 'Compact'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, questionSpacing: 'normal' })}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  settings.questionSpacing === 'normal'
                    ? 'bg-slate-800 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isBn ? 'স্বাভাবিক' : 'Normal'}
              </button>
            </div>

            {/* Quick Dag Nong Language & Format Toggle */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-blue-400 shadow-2xs">
              <span className="font-bold text-blue-900 text-[11px] px-1 shrink-0 flex items-center gap-1">
                <span>🔢</span>
                <span>{isBn ? 'দাগ নং:' : 'Num:'}</span>
              </span>

              {/* Bengali language option */}
              <button
                type="button"
                onClick={() => {
                  const nextSub = (settings.subNumberingStyle === 'alpha' ? 'bengali' : settings.subNumberingStyle) || 'bengali';
                  setSettings({
                    ...settings,
                    numberingLanguage: 'bn',
                    subNumberingStyle: nextSub,
                  });
                }}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                  (settings.numberingLanguage || 'bn') === 'bn'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                title="বাংলা দাগ নম্বর: ১, ২, ৩ বা (ক), (খ)"
              >
                <span>🇮🇳</span>
                <span>{isBn ? 'বাংলা' : 'Bangla'}</span>
              </button>

              {/* English language option */}
              <button
                type="button"
                onClick={() => {
                  const nextSub = (settings.subNumberingStyle === 'bengali' ? 'alpha' : settings.subNumberingStyle) || 'alpha';
                  setSettings({
                    ...settings,
                    numberingLanguage: 'en',
                    subNumberingStyle: nextSub,
                  });
                }}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                  settings.numberingLanguage === 'en'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                title="English question numbers: 1, 2, 3 or (a), (b)"
              >
                <span>🇬🇧</span>
                <span>{isBn ? 'ইংরেজি' : 'English'}</span>
              </button>

              <span className="text-slate-300 font-thin px-0.5">|</span>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, numberingFormat: 'sub_numbers' })}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                  (settings.numberingFormat || 'sub_numbers') === 'sub_numbers'
                    ? 'bg-slate-800 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                title={
                  (settings.numberingLanguage || 'bn') === 'bn'
                    ? 'বিভাগ অনুযায়ী উপ-দাগ নং: (ক), (খ), (গ)...'
                    : 'Section sub-numbers: (a), (b), (c)...'
                }
              >
                {(settings.numberingLanguage || 'bn') === 'bn' ? '(ক), (খ) ছবির মতো' : '(a), (b) Sub'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, numberingFormat: 'continuous' })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                  settings.numberingFormat === 'continuous'
                    ? 'bg-slate-800 text-white shadow-2xs'
                    : 'text-slate-500 hover:bg-slate-100'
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

            {/* Cut Line & Scissors Quick Settings */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-amber-300 shadow-2xs">
              <span className="font-bold text-slate-800 text-[11px] px-1 shrink-0 flex items-center gap-1">
                <span>✂️</span>
                <span>{isBn ? 'কাটার দাগ:' : 'Cut Line:'}</span>
              </span>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, showCutLine: false, showCutScissors: false })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                  settings.showCutLine === false
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="মাঝখানের কাটার দাগ বন্ধ"
              >
                {isBn ? 'দাগ বন্ধ' : 'No Line'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, showCutLine: true, showCutScissors: false })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                  settings.showCutLine !== false && settings.showCutScissors !== true
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="শুধু সোজা দাগ থাকবে, কোনো কাঁচির ছবি থাকবে না (পিডিএফ ও প্রিন্টের জন্য সেরা)"
              >
                {isBn ? 'শুধু দাগ (কাঁচি অফ)' : 'Line Only (No ✂)'}
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, showCutLine: true, showCutScissors: true })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer ${
                  settings.showCutLine !== false && settings.showCutScissors === true
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="কাঁচির ছবি সহ দাগ চালু"
              >
                {isBn ? 'কাঁচি সহ (✂)' : 'With ✂'}
              </button>
            </div>

            {/* Quick Header Line Toggle (Underline section/question numbers) */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-blue-400 shadow-2xs">
              <span className="font-bold text-blue-900 text-[11px] px-1 shrink-0 flex items-center gap-1">
                <span>📏</span>
                <span>{isBn ? 'হেডারের দাগ:' : 'Header Line:'}</span>
              </span>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, showSectionUnderline: false })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                  !settings.showSectionUnderline
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                title={isBn ? 'প্রশ্নের দাগ নম্বরের হেডারের নিচে কোনো লম্বা দাগ থাকবে না (পরিচ্ছন্ন ও আকর্ষণীয় প্রশ্নপত্র)' : 'No line under question headers (Clean & Attractive)'}
              >
                <span>✕</span>
                <span>{isBn ? 'দাগহীন (Clean)' : 'Clean'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, showSectionUnderline: true })}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                  settings.showSectionUnderline === true
                    ? 'bg-slate-800 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                title={isBn ? 'প্রশ্নের দাগ নম্বরের নিচে লম্বা দাগ থাকবে' : 'Underline question headers'}
              >
                <span>—</span>
                <span>{isBn ? 'দাগসহ' : 'Line'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Page Split & Question Count Control */}
          {(() => {
            const totalQuestionsCount = sections.reduce((sum, s) => sum + s.questionIds.length, 0);
            if (totalQuestionsCount <= 0) return null;

            const isBookletMode = settings.landscapeMode === 'booklet';
            const isCustom =
              (typeof settings.customPage1QuestionCount === 'number' && settings.customPage1QuestionCount > 0) ||
              (typeof settings.customPage2QuestionCount === 'number' && settings.customPage2QuestionCount > 0) ||
              (typeof settings.customPage3QuestionCount === 'number' && settings.customPage3QuestionCount > 0);
            const currentP1Count = isCustom && typeof settings.customPage1QuestionCount === 'number' && settings.customPage1QuestionCount > 0
              ? Math.min(totalQuestionsCount, settings.customPage1QuestionCount)
              : Math.min(totalQuestionsCount, Math.ceil(totalQuestionsCount / (isBookletMode ? 4 : 2)));
            const remainingForP2 = Math.max(0, totalQuestionsCount - currentP1Count);
            const currentP2Count = typeof settings.customPage2QuestionCount === 'number' && settings.customPage2QuestionCount > 0
              ? Math.min(remainingForP2, settings.customPage2QuestionCount)
              : isBookletMode && remainingForP2 > 1
              ? Math.min(remainingForP2, Math.ceil(remainingForP2 / 3))
              : remainingForP2;
            const remainingForP3 = Math.max(0, remainingForP2 - currentP2Count);
            const currentP3Count = typeof settings.customPage3QuestionCount === 'number' && settings.customPage3QuestionCount > 0
              ? Math.min(remainingForP3, settings.customPage3QuestionCount)
              : isBookletMode && remainingForP3 > 1
              ? Math.min(remainingForP3, Math.ceil(remainingForP3 / 2))
              : remainingForP3;
            const remainingForP4 = Math.max(0, remainingForP3 - currentP3Count);

            return (
              <div className="bg-gradient-to-r from-violet-50 via-purple-50 to-indigo-50 border-2 border-violet-300 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3 no-print">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-violet-200/80 pb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-violet-700 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                      <Scissors className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                        <span>{isBn ? 'পেজ প্রতি প্রশ্নের সংখ্যা নিয়ন্ত্রণ (১ম, ২য়, ৩য় ও ৪র্থ পেজ)' : 'Page Split & Question Count Control (Pages 1–4)'}</span>
                        <span className="text-[10px] bg-violet-200 text-violet-900 font-bold px-2 py-0.5 rounded-full">
                          {isBn ? `মোট ${formatNumber(totalQuestionsCount, true)}টি প্রশ্ন` : `Total ${totalQuestionsCount} Questions`}
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        {isBn
                          ? '১ম, ২য়, ৩য় ও ৪র্থ পেজে ইচ্ছেমতো যতগুলো প্রশ্ন রাখতে চান নির্ধারণ করুন, অথবা নিচে প্রিভিউ পেপারের ✂️ কাঁচি বাটনে ক্লিক করুন'
                          : 'Control questions across Page 1, Page 2, Page 3 and Page 4, or use the ✂️ scissors buttons on the preview paper'}
                      </p>
                    </div>
                  </div>

                  {/* Mode Toggle: Auto vs Custom Split */}
                  <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-violet-300 shadow-2xs self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          customPage1QuestionCount: undefined,
                          customPage2QuestionCount: undefined,
                          customPage3QuestionCount: undefined,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer flex items-center gap-1.5 ${
                        !isCustom
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                      title="সফটওয়্যার স্বয়ংক্রিয়ভাবে মাপ অনুযায়ী পেজ ভাগ করবে"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{isBn ? 'স্বয়ংক্রিয় (Auto)' : 'Auto Layout'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isBookletMode && totalQuestionsCount >= 4) {
                          const p1 = Math.max(1, Math.ceil(totalQuestionsCount / 4));
                          const rem1 = Math.max(0, totalQuestionsCount - p1);
                          const p2 = Math.max(1, Math.ceil(rem1 / 3));
                          const rem2 = Math.max(0, rem1 - p2);
                          const p3 = Math.max(1, Math.ceil(rem2 / 2));
                          setSettings({
                            ...settings,
                            customPage1QuestionCount: settings.customPage1QuestionCount || p1,
                            customPage2QuestionCount: settings.customPage2QuestionCount || p2,
                            customPage3QuestionCount: settings.customPage3QuestionCount || p3,
                          });
                        } else {
                          const defaultCount = Math.min(
                            totalQuestionsCount,
                            Math.max(1, settings.customPage1QuestionCount || Math.ceil(totalQuestionsCount / 2))
                          );
                          setSettings({ ...settings, customPage1QuestionCount: defaultCount });
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs transition cursor-pointer flex items-center gap-1.5 ${
                        isCustom
                          ? 'bg-violet-700 text-white shadow-2xs'
                          : 'text-violet-700 hover:bg-violet-100'
                      }`}
                      title="নিজের পছন্দমতো ১ম, ২য়, ৩য় ও ৪র্থ পেজে প্রশ্নের সংখ্যা নির্ধারণ করুন"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>{isBn ? '🎯 নিজের ইচ্ছেমতো ভাগ' : 'Custom Split'}</span>
                    </button>
                  </div>
                </div>

                {/* Custom Split Settings Content */}
                {isCustom ? (
                  <div className="space-y-3 pt-1">
                    {/* Page 1 Question Stepper */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 p-3 rounded-xl border border-violet-200">
                      <div className="space-y-1">
                        <span className="font-bold text-slate-800 text-xs block">
                          {isBn ? '১ম পেজে কতটি প্রশ্ন রাখতে চান?' : 'Questions on Page 1:'}
                        </span>
                        <div className="text-[11px] text-violet-800 font-semibold flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 bg-violet-100 px-2 py-0.5 rounded-md font-bold text-violet-900">
                            📄 {isBn ? `১ম পেজ: প্রশ্ন ১ থেকে ${formatNumber(currentP1Count, true)} (মোট ${formatNumber(currentP1Count, true)}টি)` : `Page 1: Q1 to Q${currentP1Count} (total ${currentP1Count})`}
                          </span>
                          <span className="text-slate-400">→</span>
                          <span className="inline-flex items-center gap-1 bg-indigo-100 px-2 py-0.5 rounded-md font-bold text-indigo-900">
                            📄 {isBn
                              ? currentP1Count >= totalQuestionsCount
                                ? 'সব প্রশ্ন ১ম পেজে আঁটবে'
                                : `পরবর্তী পেজগুলোতে যাবে বাকি ${formatNumber(remainingForP2, true)}টি প্রশ্ন`
                              : currentP1Count >= totalQuestionsCount
                              ? 'All questions fit on Page 1'
                              : `Next pages: remaining ${remainingForP2} questions`}
                          </span>
                        </div>
                      </div>

                      {/* Stepper Controls for Page 1 */}
                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                        <button
                          type="button"
                          disabled={currentP1Count <= 1}
                          onClick={() => {
                            setSettings({
                              ...settings,
                              customPage1QuestionCount: Math.max(1, currentP1Count - 1),
                            });
                          }}
                          className="w-8 h-8 rounded-xl bg-violet-100 hover:bg-violet-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-violet-900 border border-violet-300 active:scale-95 transition"
                          title="১ম পেজ থেকে ১টি প্রশ্ন কমান (২য় পেজে পাঠান)"
                        >
                          −
                        </button>
                        <div className="flex items-center gap-1 bg-violet-50 px-3 py-1 rounded-xl border-2 border-violet-400">
                          <input
                            type="number"
                            min={1}
                            max={totalQuestionsCount}
                            value={currentP1Count}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!isNaN(val)) {
                                setSettings({
                                  ...settings,
                                  customPage1QuestionCount: Math.min(totalQuestionsCount, Math.max(1, val)),
                                });
                              }
                            }}
                            className="w-12 text-center font-black text-base text-violet-950 bg-transparent focus:outline-hidden"
                          />
                          <span className="text-xs font-bold text-violet-700">/ {totalQuestionsCount}টি</span>
                        </div>
                        <button
                          type="button"
                          disabled={currentP1Count >= totalQuestionsCount}
                          onClick={() => {
                            setSettings({
                              ...settings,
                              customPage1QuestionCount: Math.min(totalQuestionsCount, currentP1Count + 1),
                            });
                          }}
                          className="w-8 h-8 rounded-xl bg-violet-100 hover:bg-violet-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-violet-900 border border-violet-300 active:scale-95 transition"
                          title="১ম পেজে আরও ১টি প্রশ্ন বাড়ান"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Page 2 Question Stepper (when there are questions remaining for Page 2, 3 & 4) */}
                    {currentP1Count < totalQuestionsCount && remainingForP2 >= 1 && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 p-3 rounded-xl border border-indigo-200 animate-in fade-in">
                        <div className="space-y-1">
                          <span className="font-bold text-slate-800 text-xs block">
                            {isBn ? '২য় পেজে কতটি প্রশ্ন রাখতে চান? (বাকি প্রশ্ন ৩য় ও ৪র্থ পেজে যাবে)' : 'Questions on Page 2 (remaining go to Page 3 & 4):'}
                          </span>
                          <div className="text-[11px] text-indigo-800 font-semibold flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 bg-indigo-100 px-2 py-0.5 rounded-md font-bold text-indigo-900">
                              📄 {isBn ? `২য় পেজ: প্রশ্ন ${formatNumber(currentP1Count + 1, true)} থেকে ${formatNumber(currentP1Count + currentP2Count, true)} (মোট ${formatNumber(currentP2Count, true)}টি)` : `Page 2: Q${currentP1Count + 1} to Q${currentP1Count + currentP2Count} (total ${currentP2Count})`}
                            </span>
                            {remainingForP3 > 0 && (
                              <>
                                <span className="text-slate-400">→</span>
                                <span className="inline-flex items-center gap-1 bg-teal-100 px-2 py-0.5 rounded-md font-bold text-teal-900">
                                  📄 {isBn ? `৩য় ও ৪র্থ পেজে বাকি ${formatNumber(remainingForP3, true)}টি প্রশ্ন` : `Page 3 & 4: remaining ${remainingForP3} questions`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Stepper Controls for Page 2 */}
                        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                          <button
                            type="button"
                            disabled={currentP2Count <= 1}
                            onClick={() => {
                              setSettings({
                                ...settings,
                                customPage1QuestionCount: currentP1Count,
                                customPage2QuestionCount: Math.max(1, currentP2Count - 1),
                              });
                            }}
                            className="w-8 h-8 rounded-xl bg-indigo-100 hover:bg-indigo-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-indigo-900 border border-indigo-300 active:scale-95 transition"
                            title="২য় পেজ থেকে ১টি প্রশ্ন কমান (৩য় পেজে পাঠান)"
                          >
                            −
                          </button>
                          <div className="flex items-center gap-1 bg-indigo-50 px-3 py-1 rounded-xl border-2 border-indigo-400">
                            <input
                              type="number"
                              min={1}
                              max={remainingForP2}
                              value={currentP2Count}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val)) {
                                  setSettings({
                                    ...settings,
                                    customPage1QuestionCount: currentP1Count,
                                    customPage2QuestionCount: Math.min(remainingForP2, Math.max(1, val)),
                                  });
                                }
                              }}
                              className="w-12 text-center font-black text-base text-indigo-950 bg-transparent focus:outline-hidden"
                            />
                            <span className="text-xs font-bold text-indigo-700">/ {remainingForP2}টি</span>
                          </div>
                          <button
                            type="button"
                            disabled={currentP2Count >= remainingForP2}
                            onClick={() => {
                              setSettings({
                                ...settings,
                                customPage1QuestionCount: currentP1Count,
                                customPage2QuestionCount: Math.min(remainingForP2, currentP2Count + 1),
                              });
                            }}
                            className="w-8 h-8 rounded-xl bg-indigo-100 hover:bg-indigo-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-indigo-900 border border-indigo-300 active:scale-95 transition"
                            title="২য় পেজে আরও ১টি প্রশ্ন বাড়ান (৩য় পেজ থেকে আনুন)"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Page 3 & Page 4 Question Stepper (when there are questions on Page 3 or Booklet mode) */}
                    {currentP1Count < totalQuestionsCount && remainingForP3 >= 1 && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/90 p-3 rounded-xl border border-teal-200 animate-in fade-in">
                        <div className="space-y-1">
                          <span className="font-bold text-slate-800 text-xs block">
                            {isBn ? '৩য় পেজে কতটি প্রশ্ন রাখতে চান? (বাকি প্রশ্ন ৪র্থ পেজে যাবে)' : 'Questions on Page 3 (remaining go to Page 4):'}
                          </span>
                          <div className="text-[11px] text-teal-800 font-semibold flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 bg-teal-100 px-2 py-0.5 rounded-md font-bold text-teal-900">
                              📄 {isBn ? `৩য় পেজ: প্রশ্ন ${formatNumber(currentP1Count + currentP2Count + 1, true)} থেকে ${formatNumber(currentP1Count + currentP2Count + currentP3Count, true)} (মোট ${formatNumber(currentP3Count, true)}টি)` : `Page 3: Q${currentP1Count + currentP2Count + 1} to Q${currentP1Count + currentP2Count + currentP3Count} (total ${currentP3Count})`}
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className="inline-flex items-center gap-1 bg-amber-100 px-2 py-0.5 rounded-md font-bold text-amber-900">
                              📄 {isBn
                                ? remainingForP4 > 0
                                  ? `৪র্থ পেজ: প্রশ্ন ${formatNumber(currentP1Count + currentP2Count + currentP3Count + 1, true)} থেকে ${formatNumber(totalQuestionsCount, true)} (মোট ${formatNumber(remainingForP4, true)}টি)`
                                  : '৪র্থ পেজে ০টি প্রশ্ন (৩য় পেজের প্রশ্ন কমালে ৪র্থ পেজে যাবে)'
                                : remainingForP4 > 0
                                ? `Page 4: Q${currentP1Count + currentP2Count + currentP3Count + 1} to Q${totalQuestionsCount} (total ${remainingForP4})`
                                : 'Page 4: 0 questions (decrease Page 3 to send to Page 4)'}
                            </span>
                          </div>
                        </div>

                        {/* Stepper Controls for Page 3 */}
                        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                          <button
                            type="button"
                            disabled={currentP3Count <= 1}
                            onClick={() => {
                              setSettings({
                                ...settings,
                                customPage1QuestionCount: currentP1Count,
                                customPage2QuestionCount: currentP2Count,
                                customPage3QuestionCount: Math.max(1, currentP3Count - 1),
                              });
                            }}
                            className="w-8 h-8 rounded-xl bg-teal-100 hover:bg-teal-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-teal-900 border border-teal-300 active:scale-95 transition"
                            title="৩য় পেজ থেকে ১টি প্রশ্ন কমান (৪র্থ পেজে পাঠান)"
                          >
                            −
                          </button>
                          <div className="flex items-center gap-1 bg-teal-50 px-3 py-1 rounded-xl border-2 border-teal-400">
                            <input
                              type="number"
                              min={1}
                              max={remainingForP3}
                              value={currentP3Count}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val)) {
                                  setSettings({
                                    ...settings,
                                    customPage1QuestionCount: currentP1Count,
                                    customPage2QuestionCount: currentP2Count,
                                    customPage3QuestionCount: Math.min(remainingForP3, Math.max(1, val)),
                                  });
                                }
                              }}
                              className="w-12 text-center font-black text-base text-teal-950 bg-transparent focus:outline-hidden"
                            />
                            <span className="text-xs font-bold text-teal-700">/ {remainingForP3}টি</span>
                          </div>
                          <button
                            type="button"
                            disabled={currentP3Count >= remainingForP3}
                            onClick={() => {
                              setSettings({
                                ...settings,
                                customPage1QuestionCount: currentP1Count,
                                customPage2QuestionCount: currentP2Count,
                                customPage3QuestionCount: Math.min(remainingForP3, currentP3Count + 1),
                              });
                            }}
                            className="w-8 h-8 rounded-xl bg-teal-100 hover:bg-teal-200 disabled:opacity-40 flex items-center justify-center font-black text-base cursor-pointer text-teal-900 border border-teal-300 active:scale-95 transition"
                            title="৩য় পেজে আরও ১টি প্রশ্ন বাড়ান (৪র্থ পেজ থেকে আনুন)"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Quick presets chips */}
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                      <span className="text-slate-600 font-bold mr-1">{isBn ? 'দ্রুত বাছাই:' : 'Quick Select:'}</span>
                      {totalQuestionsCount >= 4 && (
                        <button
                          type="button"
                          onClick={() => {
                            const p1 = Math.max(1, Math.ceil(totalQuestionsCount / 4));
                            const rem1 = Math.max(0, totalQuestionsCount - p1);
                            const p2 = Math.max(1, Math.ceil(rem1 / 3));
                            const rem2 = Math.max(0, rem1 - p2);
                            const p3 = Math.max(1, Math.ceil(rem2 / 2));
                            setSettings({
                              ...settings,
                              customPage1QuestionCount: p1,
                              customPage2QuestionCount: p2,
                              customPage3QuestionCount: p3,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer bg-amber-100 text-amber-900 border-amber-400 hover:bg-amber-200 shadow-2xs"
                        >
                          📖 {isBn ? '৪টি পেজে সমান ভাগ (১ম, ২য়, ৩য় ও ৪র্থ পেজ)' : 'Split Equally in 4 Pages'}
                        </button>
                      )}
                      {totalQuestionsCount >= 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            const p1 = Math.max(1, Math.ceil(totalQuestionsCount / 3));
                            const rem1 = Math.max(0, totalQuestionsCount - p1);
                            const p2 = Math.max(1, Math.ceil(rem1 / 2));
                            setSettings({
                              ...settings,
                              customPage1QuestionCount: p1,
                              customPage2QuestionCount: p2,
                              customPage3QuestionCount: undefined,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer bg-teal-50 text-teal-900 border-teal-300 hover:bg-teal-100"
                        >
                          📄 {isBn ? '৩টি পেজে সমান ভাগ (১ম, ২য় ও ৩য় পেজ)' : 'Split in 3 Pages'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            customPage1QuestionCount: Math.ceil(totalQuestionsCount / 2),
                            customPage2QuestionCount: undefined,
                            customPage3QuestionCount: undefined,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                          currentP1Count === Math.ceil(totalQuestionsCount / 2) && !settings.customPage2QuestionCount
                            ? 'bg-violet-700 text-white border-violet-700 shadow-2xs'
                            : 'bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        {isBn ? `২ পেজে অর্ধেক (${formatNumber(Math.ceil(totalQuestionsCount / 2), true)}টি)` : `2 Pages Half (${Math.ceil(totalQuestionsCount / 2)})`}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            customPage1QuestionCount: totalQuestionsCount,
                            customPage2QuestionCount: undefined,
                            customPage3QuestionCount: undefined,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold border transition cursor-pointer ${
                          currentP1Count === totalQuestionsCount
                            ? 'bg-violet-700 text-white border-violet-700 shadow-2xs'
                            : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                        }`}
                      >
                        {isBn ? `সবগুলো ১ম পেজে (${formatNumber(totalQuestionsCount, true)}টি)` : `All in 1 Page (${totalQuestionsCount})`}
                      </button>
                    </div>

                    <div className="text-[10.5px] text-violet-800 bg-violet-100/60 p-2 rounded-lg flex items-center gap-1.5">
                      <span>💡</span>
                      <span>
                        {isBn
                          ? 'টিপস: নিচে প্রিভিউ পেপারের যেকোনো প্রশ্নের পাশে থাকা "✂️ ৩য় পেজে পাঠান ➔" বা "✂️ ৪র্থ পেজে পাঠান ➔" বাটনে ক্লিক করে সরাসরি ১ম, ২য়, ৩য় ও ৪র্থ পেজের মধ্যে প্রশ্ন আদান-প্রদান করতে পারবেন।'
                          : 'Tip: You can also tap the ✂️ scissors buttons next to any question in the preview below to move questions between Page 1, Page 2, Page 3 and Page 4.'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/80 p-2.5 rounded-xl border border-violet-200/60 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-emerald-600 font-black">✓</span>
                      <span>
                        {isBn
                          ? 'স্বয়ংক্রিয় মোড সক্রিয়: পেজের আকার অনুযায়ী প্রশ্নগুলো ১ম, ২য়, ৩য় ও ৪র্থ পেজে সুন্দরভাবে ভাগ হচ্ছে। নিজের মতো কাস্টমাইজ করতে ডানপাশের বাটনে ক্লিক করুন।'
                          : 'Auto Mode Active: Questions paginate automatically across Pages 1–4. Select Custom Split to set your own count.'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {totalQuestionsCount >= 4 && (
                        <button
                          type="button"
                          onClick={() => {
                            const p1 = Math.max(1, Math.ceil(totalQuestionsCount / 4));
                            const rem1 = Math.max(0, totalQuestionsCount - p1);
                            const p2 = Math.max(1, Math.ceil(rem1 / 3));
                            const rem2 = Math.max(0, rem1 - p2);
                            const p3 = Math.max(1, Math.ceil(rem2 / 2));
                            setSettings({
                              ...settings,
                              customPage1QuestionCount: p1,
                              customPage2QuestionCount: p2,
                              customPage3QuestionCount: p3,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold cursor-pointer text-xs transition"
                        >
                          {isBn ? '📖 ৪ পেজে সমান ভাগ করুন' : 'Split into 4 Pages'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const defaultCount = Math.min(
                            totalQuestionsCount,
                            Math.max(1, Math.ceil(totalQuestionsCount / 2))
                          );
                          setSettings({ ...settings, customPage1QuestionCount: defaultCount });
                        }}
                        className="text-violet-700 font-bold hover:underline shrink-0 cursor-pointer text-xs"
                      >
                        {isBn ? 'ইচ্ছেমতো ভাগ করুন →' : 'Customize →'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Interactive Document Sheet Preview */}
          <PaperPreviewSheet
            paper={buildCurrentPaperObject()}
            containerId="question-paper-render-target"
            onUpdateSettings={(newSettings) => setSettings(newSettings)}
            onUpdatePaper={(updated) => {
              setProfile(updated.schoolProfile);
              setExamName(updated.examName);
              setClassLevel(updated.classLevel);
              setSubject(updated.subject);
              setDuration(updated.duration);
              setFullMarks(updated.fullMarks);
              setInstructions(updated.instructions || []);
              setTitle(updated.title);
              if (updated.questionsMap) setQuestionsMap(updated.questionsMap);
              if (updated.sections) setSections(updated.sections);
              if (updated.settings) setSettings(updated.settings);
            }}
          />
        </div>
      )}

      {/* Off-screen Document Sheet Preview for Steps 1-3 so export never fails */}
      {activeStep !== 4 && (
        <div
          aria-hidden="true"
          className="fixed left-0 top-0 pointer-events-none opacity-0 z-[-9999]"
          style={{ width: settings.orientation === 'landscape' ? '1123px' : '794px' }}
        >
          <PaperPreviewSheet
            paper={buildCurrentPaperObject()}
            containerId="question-paper-render-target"
            onUpdateSettings={(newSettings) => setSettings(newSettings)}
            onUpdatePaper={(updated) => {
              setProfile(updated.schoolProfile);
              setExamName(updated.examName);
              setClassLevel(updated.classLevel);
              setSubject(updated.subject);
              setDuration(updated.duration);
              setFullMarks(updated.fullMarks);
              setInstructions(updated.instructions || []);
              setTitle(updated.title);
              if (updated.questionsMap) setQuestionsMap(updated.questionsMap);
              if (updated.sections) setSections(updated.sections);
              if (updated.settings) setSettings(updated.settings);
            }}
          />
        </div>
      )}

      {/* QUESTION PICKER MODAL (Add questions to section from bank) */}
      {isPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 no-print overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0">
              <h3 className="text-xs font-bold">{strings.selectFromBank}</h3>
              <button onClick={() => setIsPickerOpen(false)} className="p-1">
                <X className="w-4 h-4 text-slate-300" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100">
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search questions in bank..."
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>

            <div className="p-3 overflow-y-auto space-y-2 flex-1 text-xs">
              {questionBank
                .filter(
                  (q) =>
                    !pickerSearch ||
                    q.text.toLowerCase().includes(pickerSearch.toLowerCase()) ||
                    q.chapter.toLowerCase().includes(pickerSearch.toLowerCase())
                )
                .map((q) => {
                  const currentSection = sections.find((s) => s.id === pickerSectionId);
                  const isSelected = currentSection?.questionIds.includes(q.id);

                  return (
                    <div
                      key={q.id}
                      className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 transition ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex-1 space-y-0.5">
                        <div className="text-[10px] text-slate-500 font-semibold">
                          {q.type.toUpperCase()} · {q.classLevel} · {q.subject} · {q.marks} Mark
                        </div>
                        <div className="text-xs text-slate-800 line-clamp-2">
                          <MathFormattedText text={q.text} />
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          if (isSelected) {
                            if (pickerSectionId) removeQuestionFromSection(pickerSectionId, q.id);
                          } else {
                            addQuestionToSection(q);
                          }
                        }}
                        className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold ${
                          isSelected
                            ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {isSelected ? 'Remove' : '+ Add'}
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 text-right shrink-0">
              <button
                onClick={() => setIsPickerOpen(false)}
                className="px-4 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF DOWNLOAD SUCCESS & INSTANT ACTION MODAL */}
      {pdfDownloadSuccessUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 no-print animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {isBn ? 'PDF প্রস্তুত হয়েছে!' : 'PDF Ready!'}
            </h3>
            <p className="text-xs text-slate-600 mb-4 px-2">
              {isBn
                ? 'আপনার ডিভাইসে PDF টি নামাতে নিচের সবুজ বাটনে চাপ দিন:'
                : 'Click the button below to download the PDF to your device:'}
            </p>

            {/* Direct Link - Guarantees download without being blocked by mobile Chrome/webview */}
            <a
              href={pdfDownloadSuccessUrl}
              download={pdfDownloadFilename}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition text-sm mb-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isBn ? '📥 সরাসরি PDF ডাউনলোড করুন' : 'Download PDF'}</span>
            </a>

            {/* Share / Save to Device via Android Native Sheet */}
            <button
              type="button"
              onClick={handleSharePdf}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-md transition text-xs mb-2 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isBn ? '📲 ফোনে সেভ বা WhatsApp-এ পাঠান (Share)' : 'Save / Share PDF'}</span>
            </button>

            {/* Print / Save as PDF Fallback */}
            <button
              type="button"
              onClick={handlePrint}
              className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition text-xs mb-3 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isBn ? '🖨️ প্রিন্ট বা Save as PDF করুন' : 'Print / Save as PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPdfDownloadSuccessUrl(null)}
              className="text-xs text-slate-500 hover:text-slate-800 font-medium py-1 cursor-pointer"
            >
              {isBn ? 'বন্ধ করুন (Close)' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
