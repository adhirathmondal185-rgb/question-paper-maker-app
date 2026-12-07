import React, { useState } from 'react';
import { Lang, t } from '../utils/translations';
import { Question, QuestionType, DifficultyLevel } from '../types/questionPaper';
import { saveQuestion, deleteQuestion } from '../services/storageService';
import { MathFormattedText } from './MathFormattedText';
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  Camera,
  BookOpen,
  PlusCircle,
  X,
} from 'lucide-react';

interface QuestionBankScreenProps {
  questions: Question[];
  onQuestionsUpdated: (questions: Question[]) => void;
  lang: Lang;
  onOpenOcrModal: () => void;
}

export const QuestionBankScreen: React.FC<QuestionBankScreenProps> = ({
  questions,
  onQuestionsUpdated,
  lang,
  onOpenOcrModal,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  // Add / Edit Modal state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Form Fields
  const [formText, setFormText] = useState('');
  const [formType, setFormType] = useState<QuestionType>('short');
  const [formMarks, setFormMarks] = useState<number>(2);
  const [formClass, setFormClass] = useState('Class 10');
  const [formSubject, setFormSubject] = useState('Mathematics');
  const [formChapter, setFormChapter] = useState('General');
  const [formOptions, setFormOptions] = useState<string[]>([
    'Option 1',
    'Option 2',
    'Option 3',
    'Option 4',
  ]);
  const [formCorrectAnswer, setFormCorrectAnswer] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<DifficultyLevel>('Medium');

  // AI Generator state
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Filter questions
  const filtered = questions.filter((q) => {
    const matchSearch =
      searchTerm === '' ||
      q.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.chapter.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.subject.toLowerCase().includes(searchTerm.toLowerCase());

    const matchClass =
      selectedClass === 'all' || q.classLevel.toLowerCase() === selectedClass.toLowerCase();

    const matchSubject =
      selectedSubject === 'all' || q.subject.toLowerCase() === selectedSubject.toLowerCase();

    const matchType = selectedType === 'all' || q.type === selectedType;

    return matchSearch && matchClass && matchSubject && matchType;
  });

  const openCreateModal = () => {
    setEditingQuestion(null);
    setFormText('');
    setFormType('short');
    setFormMarks(2);
    setFormClass('Class 10');
    setFormSubject('Mathematics');
    setFormChapter('');
    setFormOptions(['Option A', 'Option B', 'Option C', 'Option D']);
    setFormCorrectAnswer('');
    setIsEditorOpen(true);
  };

  const openEditModal = (q: Question) => {
    setEditingQuestion(q);
    setFormText(q.text);
    setFormType(q.type);
    setFormMarks(q.marks || 1);
    setFormClass(q.classLevel);
    setFormSubject(q.subject);
    setFormChapter(q.chapter);
    setFormOptions(q.options || ['Option A', 'Option B', 'Option C', 'Option D']);
    setFormCorrectAnswer(q.correctAnswer || '');
    setFormDifficulty(q.difficulty || 'Medium');
    setIsEditorOpen(true);
  };

  const handleSaveQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formText.trim()) return;

    const newQ: Question = {
      id: editingQuestion ? editingQuestion.id : `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: formText.trim(),
      type: formType,
      marks: Number(formMarks) || 1,
      classLevel: formClass,
      subject: formSubject,
      chapter: formChapter || 'General',
      options: formType === 'mcq' ? formOptions : undefined,
      correctAnswer: formCorrectAnswer.trim() || undefined,
      difficulty: formDifficulty,
      createdAt: editingQuestion ? editingQuestion.createdAt : Date.now(),
      language: lang,
    };

    const updated = saveQuestion(newQ);
    onQuestionsUpdated(updated);
    setIsEditorOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm(strings.confirmDeleteQuestion)) {
      const updated = deleteQuestion(id);
      onQuestionsUpdated(updated);
    }
  };

  const handleGenerateAi = async () => {
    setIsGeneratingAi(true);
    try {
      const LIVE_BACKEND_ORIGIN = 'https://ais-pre-glegq5qdvn2afn4burio42-431245731112.asia-southeast1.run.app';
      const isNetlifyOrExternal =
        typeof window !== 'undefined' &&
        (window.location.hostname.includes('netlify.app') || !window.location.hostname.includes('run.app'));
      const endpoint = isNetlifyOrExternal
        ? `${LIVE_BACKEND_ORIGIN}/api/ai-generate-questions`
        : '/api/ai-generate-questions';

      let res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classLevel: selectedClass === 'all' ? 'Class 10' : selectedClass,
          subject: selectedSubject === 'all' ? 'Mathematics' : selectedSubject,
          chapter: 'Core Chapter Topics',
          count: 3,
          language: lang,
        }),
      });

      if (!res.ok && res.status === 404 && endpoint !== `${LIVE_BACKEND_ORIGIN}/api/ai-generate-questions`) {
        res = await fetch(`${LIVE_BACKEND_ORIGIN}/api/ai-generate-questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            classLevel: selectedClass === 'all' ? 'Class 10' : selectedClass,
            subject: selectedSubject === 'all' ? 'Mathematics' : selectedSubject,
            chapter: 'Core Chapter Topics',
            count: 3,
            language: lang,
          }),
        });
      }
      const data = await res.json();
      if (data.success && data.questions) {
        let currentList = questions;
        for (const genQ of data.questions) {
          const qObj: Question = {
            ...genQ,
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            createdAt: Date.now(),
          };
          currentList = saveQuestion(qObj);
        }
        onQuestionsUpdated(currentList);
        alert(isBn ? '৩টি নতুন প্রশ্ন যোগ করা হয়েছে!' : '3 new questions generated and added to bank!');
      }
    } catch (err: any) {
      alert('Could not generate questions: ' + err.message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5 pb-28">
      {/* Top Header & Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-['Plus_Jakarta_Sans',sans-serif]">
            {strings.questionBank}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5 font-['Hind_Siliguri',sans-serif]">
            {filtered.length} of {questions.length} questions available
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenOcrModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition active:scale-95 cursor-pointer"
            title="Scan Image / PDF"
          >
            <Camera className="w-4 h-4 text-[#0F2942]" />
            <span className="hidden sm:inline">{isBn ? 'ছবি স্ক্যান' : 'Scan Image'}</span>
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>{strings.addQuestion}</span>
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={strings.searchQuestions}
          className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none shadow-2xs"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 truncate"
        >
          <option value="all">{strings.allClasses}</option>
          <option value="Class 8">Class 8</option>
          <option value="Class 9">Class 9</option>
          <option value="Class 10">Class 10</option>
          <option value="Class 11">Class 11</option>
          <option value="Class 12">Class 12</option>
        </select>

        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 truncate"
        >
          <option value="all">{strings.allSubjects}</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Physics">Physics</option>
          <option value="Chemistry">Chemistry</option>
          <option value="Biology">Biology</option>
          <option value="English">English</option>
          <option value="Bengali">Bengali</option>
          <option value="ICT">ICT</option>
          <option value="History">History</option>
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="p-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 truncate"
        >
          <option value="all">{strings.allTypes}</option>
          <option value="mcq">MCQ</option>
          <option value="very_short">VSA (1 Mark)</option>
          <option value="short">Short</option>
          <option value="long">Long</option>
          <option value="true_false">True/False</option>
          <option value="fill_blank">Fill Blank</option>
        </select>
      </div>

      {/* Quick Sample Questions Helper */}
      <div className="flex items-center justify-between bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs shadow-2xs">
        <div className="flex items-center gap-2 text-[#0F2942] font-semibold">
          <PlusCircle className="w-4 h-4 text-amber-600" />
          <span>{isBn ? 'আরও নমুনা প্রশ্ন প্রয়োজন?' : 'Need more sample questions?'}</span>
        </div>
        <button
          onClick={handleGenerateAi}
          disabled={isGeneratingAi}
          className="px-3 py-1.5 bg-[#0F2942] hover:bg-[#163A5F] text-white rounded-lg text-[11px] font-bold transition disabled:opacity-50 cursor-pointer"
        >
          {isGeneratingAi
            ? (isBn ? 'যোগ হচ্ছে...' : 'Adding...')
            : (isBn ? '+ ৩টি নমুনা প্রশ্ন যোগ করুন' : '+ Add 3 Sample Questions')}
        </button>
      </div>

      {/* Questions List */}
      <div>
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-2">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p>{strings.noQuestionsFound}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((q) => (
              <div
                key={q.id}
                className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all duration-200 space-y-2.5 text-xs flex flex-col justify-between"
              >
              {/* Meta row */}
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="font-bold text-[#0F2942]">
                    {q.type.toUpperCase()}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span>{q.classLevel}</span>
                  <span className="text-slate-300">·</span>
                  <span>{q.subject}</span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-bold text-amber-800 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded tabular-nums">
                    {q.marks} {isBn ? 'নম্বর' : 'Mark'}
                  </span>
                  <button
                    onClick={() => openEditModal(q)}
                    className="p-1 hover:text-blue-600"
                    title="Edit Question"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(q.id)}
                    className="p-1 hover:text-rose-600"
                    title="Delete Question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Question Text */}
              <div className="font-normal text-slate-900 leading-relaxed text-justify">
                <MathFormattedText text={q.text} />
              </div>

              {/* MCQ Options */}
              {q.type === 'mcq' && q.options && (
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 pl-2 border-l border-slate-200">
                  {q.options.map((opt, i) => (
                    <div key={i} className="truncate">
                      <span className="font-semibold text-slate-800">
                        {String.fromCharCode(65 + i)}){' '}
                      </span>
                      <MathFormattedText text={opt} />
                    </div>
                  ))}
                </div>
              )}

              {/* Answer or Chapter */}
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                <span className="truncate max-w-[200px]">
                  Topic: {q.chapter}
                </span>
                {q.correctAnswer && (
                  <span className="text-emerald-700 font-semibold truncate max-w-[140px]">
                    Ans: {q.correctAnswer}
                  </span>
                )}
              </div>
            </div>
          ))}
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto no-print">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900 text-white shrink-0">
              <h3 className="text-sm font-bold">
                {editingQuestion ? strings.editQuestion : strings.addQuestion}
              </h3>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg"
              >
                <X className="w-5 h-5 text-slate-300" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.questionText} *
                </label>
                <textarea
                  required
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-xs"
                  placeholder="e.g. সমবাহু ত্রিভুজের ক্ষেত্রফল নির্ণয়ের সূত্রটি কী? / What is Newton's second law?"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.filterType}
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as QuestionType)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="mcq">MCQ (বহুনির্বাচনি)</option>
                    <option value="very_short">Very Short (অতি সংক্ষিপ্ত)</option>
                    <option value="short">Short Answer (সংক্ষিপ্ত)</option>
                    <option value="long">Long Answer (রচনামূলক)</option>
                    <option value="true_false">True / False (সত্য-মিথ্যা)</option>
                    <option value="fill_blank">Fill in Blank (শূন্যস্থান পূরণ)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.marks}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={formMarks}
                    onChange={(e) => setFormMarks(parseInt(e.target.value, 10) || 1)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.classLevel}
                  </label>
                  <input
                    type="text"
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Class 10"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    {strings.subject}
                  </label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                    placeholder="Mathematics"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.chapter}
                </label>
                <input
                  type="text"
                  value={formChapter}
                  onChange={(e) => setFormChapter(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  placeholder="e.g. বীজগণিত / Motion & Force"
                />
              </div>

              {/* MCQ Options if MCQ */}
              {formType === 'mcq' && (
                <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="font-semibold text-slate-800">
                    {strings.options} (MCQ 4 Choices):
                  </div>
                  {formOptions.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <span className="w-5 font-bold text-slate-600">
                        {String.fromCharCode(65 + oIdx)})
                      </span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const updated = [...formOptions];
                          updated[oIdx] = e.target.value;
                          setFormOptions(updated);
                        }}
                        className="flex-1 p-1.5 bg-white border border-slate-200 rounded text-xs"
                        placeholder={`Option ${oIdx + 1}`}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {strings.correctAnswer}
                </label>
                <input
                  type="text"
                  value={formCorrectAnswer}
                  onChange={(e) => setFormCorrectAnswer(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-xs"
                  placeholder="Optional answer key or note"
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F2942] hover:bg-[#163A5F] text-white rounded-xl font-bold shadow-xs transition cursor-pointer"
                >
                  {isBn ? 'প্রশ্ন সংরক্ষণ করুন' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
