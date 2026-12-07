import React, { useState, useRef } from 'react';
import { Lang, t } from '../utils/translations';
import { Question, QuestionType, QuestionPaper, Section, SchoolProfile } from '../types/questionPaper';
import { extractQuestionsFromImage, extractQuestionsFromImages, parseQuestionsFromRawTextFallback } from '../services/ocrService';
import { compressImageForOcr } from '../utils/imageCompressor';
import { getSchoolProfile, saveSchoolProfile, savePaper, saveBulkQuestions } from '../services/storageService';
import { DEFAULT_PAPER_SETTINGS } from '../data/defaultData';
import {
  Camera,
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  Save,
  FileCheck,
  ArrowRight,
  Layers,
} from 'lucide-react';

interface OcrImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveQuestions: (questions: Question[]) => void;
  onCreatePaperFromOcr?: (paper: QuestionPaper) => void;
  onInsertIntoActivePaper?: (questions: Question[]) => void;
  lang: Lang;
  activeClassLevel?: string;
  activeSubject?: string;
  isBuildingPaper?: boolean;
}

export const OcrImportModal: React.FC<OcrImportModalProps> = ({
  isOpen,
  onClose,
  onSaveQuestions,
  onCreatePaperFromOcr,
  onInsertIntoActivePaper,
  lang,
  activeClassLevel = 'Class 10',
  activeSubject = 'Mathematics',
  isBuildingPaper = false,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [rawText, setRawText] = useState<string>('');
  const [confidence, setConfidence] = useState<'high' | 'medium' | 'low' | null>(null);
  const [confidenceNote, setConfidenceNote] = useState<string>('');
  const [editableQuestions, setEditableQuestions] = useState<
    Omit<Question, 'id' | 'createdAt'>[]
  >([]);

  // Detected Paper Metadata from photo
  const [detectedMeta, setDetectedMeta] = useState<{
    schoolName?: string;
    subHeader?: string;
    address?: string;
    phone?: string;
    teacherName?: string;
    examName?: string;
    subject?: string;
    classLevel?: string;
    fullMarks?: number;
    duration?: string;
    instructions?: string[];
  }>({});

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setLoading(true);
    const fileArray = Array.from(files);
    const payload: { data: string; mimeType: string }[] = [];

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      const compressed = await compressImageForOcr(file, 1600, 0.85);
      if (compressed.base64) {
        if (!imagePreview && i === 0) setImagePreview(compressed.base64);
        payload.push({ data: compressed.base64, mimeType: compressed.mimeType || 'image/jpeg' });
      }
    }

    if (payload.length > 0) {
      try {
        const result = await extractQuestionsFromImages(
          payload,
          activeClassLevel,
          activeSubject
        );
        setRawText(result.rawExtractedText || '');
        setConfidence(result.confidence);
        setConfidenceNote(result.confidenceNote);
        setEditableQuestions(result.questions);
        setDetectedMeta({
          schoolName: result.detectedSchoolName,
          subHeader: result.detectedSubHeader,
          address: result.detectedAddress,
          phone: result.detectedPhone,
          teacherName: result.detectedTeacherName,
          examName: result.detectedExamName,
          subject: result.detectedSubject,
          classLevel: result.detectedClass,
          fullMarks: result.detectedFullMarks,
          duration: result.detectedDuration,
          instructions: result.detectedInstructions,
        });
      } catch (err: any) {
        console.error('Error during OCR:', err);
        setConfidence('low');
        setConfidenceNote('Could not connect to OCR service. You can type or paste questions directly.');
      } finally {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  };

  const handleManualTextParse = () => {
    if (!rawText.trim()) return;
    const parsed = parseQuestionsFromRawTextFallback(
      rawText,
      activeClassLevel,
      activeSubject,
      'medium',
      'Text split into questions. Please review options and marks.'
    );
    setConfidence(parsed.confidence);
    setConfidenceNote(parsed.confidenceNote);
    setEditableQuestions(parsed.questions);
  };

  const handleQuestionChange = (
    index: number,
    field: keyof Omit<Question, 'id' | 'createdAt'>,
    value: any
  ) => {
    const updated = [...editableQuestions];
    updated[index] = { ...updated[index], [field]: value };
    setEditableQuestions(updated);
  };

  const handleOptionChange = (qIndex: number, optIndex: number, val: string) => {
    const updated = [...editableQuestions];
    const opts = [...(updated[qIndex].options || [])];
    opts[optIndex] = val;
    updated[qIndex].options = opts;
    setEditableQuestions(updated);
  };

  const addOption = (qIndex: number) => {
    const updated = [...editableQuestions];
    const opts = [...(updated[qIndex].options || [])];
    opts.push(`Option ${opts.length + 1}`);
    updated[qIndex].options = opts;
    setEditableQuestions(updated);
  };

  const removeQuestion = (index: number) => {
    setEditableQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  // Convert editable questions into fully formed Question objects
  const getPreparedQuestions = (): Question[] => {
    return editableQuestions.map((q, idx) => ({
      ...q,
      id: `ocr-${Date.now()}-${idx}`,
      createdAt: Date.now(),
      marks: Number(q.marks) || 1,
      options: q.type === 'mcq' ? q.options : undefined,
    }));
  };

  // 1. Arrange directly into a new Question Paper
  const handleCreatePaperDirectly = () => {
    if (editableQuestions.length === 0) return;
    const prepared = getPreparedQuestions();

    // Group into sections by question type
    const mcqs = prepared.filter((q) => q.type === 'mcq');
    const shorts = prepared.filter((q) => q.type === 'short' || q.type === 'very_short' || q.type === 'fill_blank' || q.type === 'true_false');
    const longs = prepared.filter((q) => q.type === 'long');

    const sections: Section[] = [];
    const questionsMap: Record<string, Question> = {};

    prepared.forEach((q) => {
      questionsMap[q.id] = q;
    });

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
        title: isBn ? 'গ-বিভাগ: রচনামূলক / বর্ণনামূলক প্রশ্ন' : 'Section C: Descriptive Questions',
        instructions: '',
        questionIds: longs.map((q) => q.id),
      });
    }

    // Fallback if all same type or untyped
    if (sections.length === 0) {
      sections.push({
        id: `sec-${Date.now()}-all`,
        title: isBn ? 'সকল প্রশ্নাবলী' : 'All Questions',
        instructions: '',
        questionIds: prepared.map((q) => q.id),
      });
    }

    const calculatedTotalMarks = prepared.reduce((sum, q) => sum + (q.marks || 1), 0);
    const finalClass = detectedMeta.classLevel || activeClassLevel;
    const finalSubject = detectedMeta.subject || activeSubject;
    const finalExamName = detectedMeta.examName || (isBn ? 'বার্ষিক মূল্যায়ন পরীক্ষা - ২০২৬' : 'Examination Paper - 2026');

      const baseSchool = getSchoolProfile();
      const dynamicSchool: SchoolProfile = {
        ...baseSchool,
        schoolName: detectedMeta.schoolName?.trim() || baseSchool.schoolName || '',
        subHeading: detectedMeta.subHeader?.trim() || baseSchool.subHeading || '',
        address: detectedMeta.address?.trim() || baseSchool.address || '',
        phone: detectedMeta.phone?.trim() || baseSchool.phone || '',
        teacherName: detectedMeta.teacherName?.trim() || baseSchool.teacherName || '',
        logoBase64: baseSchool.logoBase64 || '',
      };
      if (detectedMeta.schoolName?.trim()) {
        saveSchoolProfile(dynamicSchool);
      }

      const newPaper: QuestionPaper = {
        id: `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: `${finalClass} - ${finalSubject} - ${finalExamName}`,
        examName: finalExamName,
        classLevel: finalClass,
        subject: finalSubject,
        fullMarks: detectedMeta.fullMarks || calculatedTotalMarks || 50,
        examDate: new Date().toLocaleDateString(),
        duration: detectedMeta.duration || (isBn ? '২ ঘণ্টা ৩০ মিনিট' : '2 Hours 30 Mins'),
        instructions: detectedMeta.instructions && detectedMeta.instructions.length > 0
          ? detectedMeta.instructions
          : [
              isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in right margin indicate marks.',
              isBn ? 'পরিচ্ছন্ন ও স্পষ্ট হস্তাক্ষরে উত্তর লিখুন।' : 'Write in neat and tidy handwriting.',
            ],
        schoolProfile: dynamicSchool,
      sections,
      questionsMap,
      settings: {
        ...DEFAULT_PAPER_SETTINGS,
        language: lang,
      },
      templateId: 'classic',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Save questions and paper immediately to localStorage
    saveBulkQuestions(prepared);
    savePaper(newPaper);
    onSaveQuestions(prepared);

    if (onCreatePaperFromOcr) {
      onCreatePaperFromOcr(newPaper);
    }
    onClose();
  };

  // 2. Insert into current active paper
  const handleInsertIntoCurrentPaper = () => {
    if (editableQuestions.length === 0) return;
    const prepared = getPreparedQuestions();
    saveBulkQuestions(prepared);
    onSaveQuestions(prepared);
    if (onInsertIntoActivePaper) {
      onInsertIntoActivePaper(prepared);
    }
    onClose();
  };

  // 3. Save to Question Bank only
  const handleSaveToBankOnly = () => {
    if (editableQuestions.length === 0) return;
    const prepared = getPreparedQuestions();
    saveBulkQuestions(prepared);
    onSaveQuestions(prepared);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2942] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold">
                {isBn ? 'ছবি স্ক্যান করে প্রশ্নপত্রে সাজিয়ে বসান' : 'Scan Photo & Arrange on Question Paper'}
              </h3>
              <p className="text-[11px] text-slate-300">
                {isBn
                  ? 'প্রশ্নপত্রের ছবি তুলুন — স্বয়ংক্রিয়ভাবে প্রশ্ন ও অপশনগুলো সাজিয়ে সরাসরি পেপারে বসিয়ে দেবে।'
                  : 'Take photo of questions — automatically extracts and organizes them directly onto your paper.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => cameraInputRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>{isBn ? 'ক্যামেরা দিয়ে ছবি তুলুন' : 'Take Photo with Camera'}</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-xs transition"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              <span>{isBn ? 'গ্যালারি / PDF নির্বাচন' : 'Upload Image / PDF'}</span>
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*,application/pdf"
            multiple
            className="hidden"
          />
          <input
            type="file"
            ref={cameraInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            capture="environment"
            className="hidden"
          />

          {/* Loading status */}
          {loading && (
            <div className="py-8 text-center space-y-3 bg-blue-50/50 rounded-2xl border border-blue-100">
              <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-blue-900">
                {isBn ? 'ছবি থেকে প্রশ্ন বিশ্লেষণ ও পেপারে সাজানো হচ্ছে...' : 'Analyzing text & formatting questions onto paper...'}
              </div>
              <p className="text-[11px] text-slate-500">
                Detecting questions, math equations, Bengali text & MCQ options...
              </p>
            </div>
          )}

          {/* Manual paste / text edit option */}
          {!loading && editableQuestions.length === 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>{isBn ? 'অথবা প্রশ্নের টেক্সট সরাসরি পেস্ট করুন:' : 'Or paste question text directly:'}</span>
                <span className="text-[11px] text-slate-500">বাংলা ও ইংরেজি সমর্থিত</span>
              </div>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="১. সমবাহু ত্রিভুজের ক্ষেত্রফল কত? [২]&#10;২. শব্দের বেগ সবচেয়ে বেশি কোথায়?&#10;(ক) বায়ুতে (খ) তরলে (গ) কঠিনে (ঘ) শূন্যে"
                rows={3}
                className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-sans"
              />
              <button
                onClick={handleManualTextParse}
                className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition"
              >
                {isBn ? 'টেক্সট থেকে প্রশ্ন সাজান' : 'Format Questions from Text'}
              </button>
            </div>
          )}

          {/* Confidence Indicator */}
          {confidence && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                confidence === 'high'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : confidence === 'medium'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {confidence === 'high' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold">
                  {strings.confidenceScore}{' '}
                  {confidence === 'high'
                    ? strings.confidenceHigh
                    : confidence === 'medium'
                    ? strings.confidenceMedium
                    : strings.confidenceLow}
                </div>
                <div className="text-[11px] opacity-90">
                  {confidenceNote || 'Please review detected questions before inserting into your question paper.'}
                </div>
              </div>
            </div>
          )}

          {/* Editable Detected Questions List */}
          {editableQuestions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-2">
                <span>
                  {isBn ? 'শনাক্তকৃত প্রশ্নাবলী' : 'Detected Questions'} ({editableQuestions.length})
                </span>
                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                  {isBn ? 'সরাসরি পেপারে বসানোর জন্য প্রস্তুত' : 'Ready to place on Paper'}
                </span>
              </div>

              {editableQuestions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5 relative"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                      Q{qIdx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={q.type}
                        onChange={(e) =>
                          handleQuestionChange(qIdx, 'type', e.target.value as QuestionType)
                        }
                        className="text-xs bg-white border border-slate-200 rounded px-2 py-1 font-semibold"
                      >
                        <option value="mcq">MCQ (বহুনির্বাচনি)</option>
                        <option value="very_short">VSA (1 Mark)</option>
                        <option value="short">Short Answer (সংক্ষিপ্ত)</option>
                        <option value="long">Long Answer (রচনামূলক)</option>
                        <option value="true_false">True / False</option>
                        <option value="fill_blank">Fill in Blank</option>
                      </select>

                      <div className="flex items-center gap-1 text-xs">
                        <span className="font-semibold text-slate-600">Marks:</span>
                        <input
                          type="number"
                          value={q.marks}
                          onChange={(e) =>
                            handleQuestionChange(qIdx, 'marks', parseInt(e.target.value, 10) || 1)
                          }
                          className="w-12 text-center bg-white border border-slate-200 rounded py-0.5 font-bold"
                          min={1}
                          max={20}
                        />
                      </div>

                      <button
                        onClick={() => removeQuestion(qIdx)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                        title="Remove question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Question text input */}
                  <textarea
                    value={q.text}
                    onChange={(e) => handleQuestionChange(qIdx, 'text', e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none"
                    placeholder="Question statement"
                  />

                  {/* MCQ Options */}
                  {q.type === 'mcq' && (
                    <div className="pl-2 space-y-1.5 border-l-2 border-blue-300">
                      <div className="text-[11px] font-semibold text-slate-600">
                        MCQ Choices:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {(q.options || ['Option A', 'Option B', 'Option C', 'Option D']).map(
                          (opt, optIdx) => (
                            <input
                              key={optIdx}
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                handleOptionChange(qIdx, optIdx, e.target.value)
                              }
                              className="text-xs p-1.5 bg-white border border-slate-200 rounded"
                              placeholder={`Option ${optIdx + 1}`}
                            />
                          )
                        )}
                      </div>
                      <button
                        onClick={() => addOption(qIdx)}
                        className="text-[11px] text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium mt-1"
                      >
                        <Plus className="w-3 h-3" /> Add Choice
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Footer with Direct "Arrange on Paper" actions */}
        {editableQuestions.length > 0 && (
          <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <button
              onClick={() => {
                setEditableQuestions([]);
                setConfidence(null);
              }}
              className="text-xs text-slate-500 hover:text-slate-700 font-medium px-2 py-1"
            >
              Scan Another
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleSaveToBankOnly}
                className="py-2 px-3 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {strings.saveToBank}
              </button>

              {isBuildingPaper && onInsertIntoActivePaper && (
                <button
                  onClick={handleInsertIntoCurrentPaper}
                  className="flex items-center gap-1.5 py-2 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isBn ? 'চলতি পেপারে যোগ ও সেভ করুন' : 'Insert & Save to Current Paper'}</span>
                </button>
              )}

              <button
                onClick={handleCreatePaperDirectly}
                className="flex items-center gap-1.5 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition cursor-pointer"
              >
                <FileCheck className="w-4 h-4" />
                <span>
                  {isBn
                    ? isBuildingPaper
                      ? 'নতুন প্রশ্নপত্র হিসেবে সেভ করুন'
                      : 'সরাসরি প্রশ্নপত্রে সাজিয়ে সেভ করুন'
                    : 'Arrange & Save Question Paper'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
