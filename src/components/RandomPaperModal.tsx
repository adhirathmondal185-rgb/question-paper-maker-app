import React, { useState } from 'react';
import { Lang, t } from '../utils/translations';
import { Question, QuestionPaper, Section } from '../types/questionPaper';
import { getSchoolProfile, savePaper } from '../services/storageService';
import { DEFAULT_PAPER_SETTINGS } from '../data/defaultData';
import { Shuffle, X } from 'lucide-react';

interface RandomPaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  allQuestions: Question[];
  onPaperCreated: (paper: QuestionPaper) => void;
  lang: Lang;
}

export const RandomPaperModal: React.FC<RandomPaperModalProps> = ({
  isOpen,
  onClose,
  allQuestions,
  onPaperCreated,
  lang,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  const [classLevel, setClassLevel] = useState('Class 10');
  const [subject, setSubject] = useState('Mathematics');
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(4);
  const [longCount, setLongCount] = useState(2);
  const [examName, setExamName] = useState(
    isBn ? 'বার্ষিক মূল্যায়ন পরীক্ষা - ২০২৬' : 'Annual Examination - 2026'
  );
  const [duration, setDuration] = useState(
    isBn ? '২ ঘণ্টা ৩০ মিনিট' : '2 Hours 30 Mins'
  );

  if (!isOpen) return null;

  // Filter available questions by selected class and subject
  const availableQuestions = allQuestions.filter(
    (q) =>
      q.classLevel.toLowerCase() === classLevel.toLowerCase() ||
      q.subject.toLowerCase() === subject.toLowerCase()
  );

  // Available pools by type
  const mcqPool = availableQuestions.filter((q) => q.type === 'mcq');
  const shortPool = availableQuestions.filter(
    (q) => q.type === 'short' || q.type === 'very_short'
  );
  const longPool = availableQuestions.filter((q) => q.type === 'long');

  const handleGenerate = () => {
    // Random picker helper
    function pickRandom<T>(arr: T[], n: number): T[] {
      const shuffled = [...arr].sort(() => 0.5 - Math.random());
      return shuffled.slice(0, n);
    }

    const selectedMcqs = pickRandom(mcqPool.length > 0 ? mcqPool : allQuestions.filter(q => q.type === 'mcq'), mcqCount);
    const selectedShorts = pickRandom(shortPool.length > 0 ? shortPool : allQuestions.filter(q => q.type === 'short' || q.type === 'very_short'), shortCount);
    const selectedLongs = pickRandom(longPool.length > 0 ? longPool : allQuestions.filter(q => q.type === 'long'), longCount);

    const questionsMap: Record<string, Question> = {};
    const sections: Section[] = [];

    // Section A: MCQ
    if (selectedMcqs.length > 0) {
      selectedMcqs.forEach((q) => (questionsMap[q.id] = q));
      sections.push({
        id: `sec-${Date.now()}-1`,
        title: isBn ? 'ক-বিভাগ: বহুনির্বাচনি প্রশ্ন (MCQ)' : 'Section A: Multiple Choice Questions',
        instructions: '',
        questionIds: selectedMcqs.map((q) => q.id),
      });
    }

    // Section B: Short Answers
    if (selectedShorts.length > 0) {
      selectedShorts.forEach((q) => (questionsMap[q.id] = q));
      sections.push({
        id: `sec-${Date.now()}-2`,
        title: isBn ? 'খ-বিভাগ: সংক্ষিপ্ত প্রশ্নোত্তর' : 'Section B: Short Answer Questions',
        instructions: '',
        questionIds: selectedShorts.map((q) => q.id),
      });
    }

    // Section C: Long Answers
    if (selectedLongs.length > 0) {
      selectedLongs.forEach((q) => (questionsMap[q.id] = q));
      sections.push({
        id: `sec-${Date.now()}-3`,
        title: isBn ? 'গ-বিভাগ: রচনামূলক / সৃজনশীল প্রশ্ন' : 'Section C: Descriptive Questions',
        instructions: '',
        questionIds: selectedLongs.map((q) => q.id),
      });
    }

    // Calculate total marks
    const totalMarks = Object.values(questionsMap).reduce(
      (sum, q) => sum + (q.marks || 1),
      0
    );

    const schoolProfile = getSchoolProfile();

    const newPaper: QuestionPaper = {
      id: `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${classLevel} - ${subject} - ${examName}`,
      examName,
      classLevel,
      subject,
      fullMarks: totalMarks || 50,
      examDate: new Date().toLocaleDateString(),
      duration,
      instructions: [
        isBn ? 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।' : 'Figures in right margin indicate marks.',
        isBn ? 'স্পষ্ট ও পরিচ্ছন্ন হস্তাক্ষরে উত্তর লিখুন।' : 'Write in neat and tidy handwriting.',
      ],
      schoolProfile,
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

    savePaper(newPaper);
    onPaperCreated(newPaper);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 no-print">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2942] text-white">
          <div className="flex items-center gap-2">
            <Shuffle className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold">{strings.randomPaperTitle}</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg">
            <X className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600">
            {strings.randomPaperDesc}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.classLevel}
              </label>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Class 8">Class 8 / অষ্টম শ্রেণি</option>
                <option value="Class 9">Class 9 / নবম শ্রেণি</option>
                <option value="Class 10">Class 10 / দশম শ্রেণি</option>
                <option value="Class 11">Class 11 / একাদশ শ্রেণি</option>
                <option value="Class 12">Class 12 / দ্বাদশ শ্রেণি</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                {strings.subject}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="Mathematics">Mathematics (গণিত)</option>
                <option value="Physics">Physics (পদার্থবিজ্ঞান)</option>
                <option value="Chemistry">Chemistry (রসায়ন)</option>
                <option value="Biology">Biology (জীববিজ্ঞান)</option>
                <option value="English">English (ইংরেজি)</option>
                <option value="Bengali">Bengali (বাংলা)</option>
                <option value="ICT">ICT (তথ্য ও প্রযুক্তি)</option>
                <option value="History">History (ইতিহাস)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              {strings.examName}
            </label>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg"
            />
          </div>

          {/* Counts */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
            <div className="font-bold text-slate-800">
              Select Question Counts by Category:
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-700">{strings.mcqCount}:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={mcqCount}
                  onChange={(e) => setMcqCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-16 p-1 text-center bg-white border border-slate-200 rounded font-semibold"
                />
                <span className="text-[11px] text-slate-500">
                  (Pool: {mcqPool.length})
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-700">{strings.shortCount}:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={shortCount}
                  onChange={(e) => setShortCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-16 p-1 text-center bg-white border border-slate-200 rounded font-semibold"
                />
                <span className="text-[11px] text-slate-500">
                  (Pool: {shortPool.length})
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-700">{strings.longCount}:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={longCount}
                  onChange={(e) => setLongCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-16 p-1 text-center bg-white border border-slate-200 rounded font-semibold"
                />
                <span className="text-[11px] text-slate-500">
                  (Pool: {longPool.length})
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            className="w-full py-3 bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold rounded-xl text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-amber-400" />
            <span>{strings.generateRandomBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
