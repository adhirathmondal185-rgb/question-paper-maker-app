import React from 'react';
import { Lang } from '../utils/translations';
import { QuestionPaper, SchoolProfile } from '../types/questionPaper';
import { AdMobBanner } from './AdMobBanner';
import { DownloadApkModal } from './DownloadApkModal';
import {
  FilePlus,
  Shuffle,
  BookOpen,
  Camera,
  FolderClock,
  LayoutTemplate,
  ChevronRight,
  Calendar,
  Layers,
  GraduationCap,
  Download,
  Edit3,
  CheckCircle2,
  School,
  ArrowRight,
  ScanLine,
  FileText,
  BookMarked,
} from 'lucide-react';

interface HomeScreenProps {
  lang: Lang;
  totalQuestions: number;
  savedPapers: QuestionPaper[];
  schoolProfile: SchoolProfile;
  onNavigateToBuilder: (paperId?: string) => void;
  onOpenScanScreen: () => void;
  onOpenQuestionBank: () => void;
  onOpenRandomModal: () => void;
  onOpenTemplatesModal: () => void;
  onOpenSavedPapers: () => void;
  onOpenProfile: () => void;
  onExportPdf?: (paper: QuestionPaper) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  lang,
  totalQuestions,
  savedPapers,
  schoolProfile,
  onNavigateToBuilder,
  onOpenScanScreen,
  onOpenQuestionBank,
  onOpenRandomModal,
  onOpenTemplatesModal,
  onOpenSavedPapers,
  onOpenProfile,
  onExportPdf,
}) => {
  const isBn = lang === 'bn';
  const [showInstallModal, setShowInstallModal] = React.useState(false);

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 sm:py-7 space-y-6 pb-28">
      {/* #1 Focal Anchor: Academic Studio Hero Banner (Oxford Navy + Stationery Paper Preview) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1F33] via-[#0F2942] to-[#1A4269] text-white shadow-xl shadow-[#0F2942]/15 border border-[#1E4E79]/60">
        <div className="absolute inset-0 academic-hero-grid pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/4 w-64 h-64 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 p-5 sm:p-8 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Copy & Primary Actions */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold tracking-wide uppercase font-['Plus_Jakarta_Sans',sans-serif]">
              <ScanLine className="w-4 h-4 shrink-0" />
              <span>{isBn ? 'দ্রুত প্রশ্নপত্র তৈরি ও বুকলেট প্রিন্ট স্টুডিও' : 'Instant Exam Paper & Booklet Studio'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-black tracking-tight text-white leading-[1.2] text-balance font-['Plus_Jakarta_Sans','Hind_Siliguri',sans-serif]">
              {isBn
                ? 'ছবি স্ক্যান করে নিখুঁত প্রশ্নপত্র সাজান মিনিটেই'
                : 'Turn Any Question Sheet Into a Print-Ready Exam Paper'}
            </h2>

            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed max-w-xl font-['Hind_Siliguri',sans-serif]">
              {isBn
                ? 'মুদ্রিত বা হাতে লেখা প্রশ্নপত্রের ছবি তুলুন। স্বয়ংক্রিয়ভাবে প্রশ্ন, গণিতের ভগ্নাংশ, রুট ও MCQ অপশন আলাদা করে A4 ও বুকলেট ফরম্যাটে সাজিয়ে নিন।'
                : 'Capture a photo of printed or handwritten sheets. Automatically organize questions, math fractions, roots, and MCQ options into A4 or Booklet layouts.'}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                onClick={onOpenScanScreen}
                className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-[#0B1F33] font-extrabold text-sm rounded-2xl shadow-lg shadow-black/15 transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2.5 cursor-pointer group"
              >
                <Camera className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span>{isBn ? 'ছবি স্ক্যান করুন' : 'Scan Paper Now'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => onNavigateToBuilder()}
                className="px-5 py-3.5 bg-white/10 hover:bg-white/18 text-white font-bold text-sm rounded-2xl border border-white/20 backdrop-blur-xs transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <FilePlus className="w-4.5 h-4.5 text-amber-300" />
                <span>{isBn ? 'নিজে প্রশ্ন লিখুন' : 'Create from Scratch'}</span>
              </button>
            </div>
          </div>

          {/* Right Miniature Live Exam-Sheet Graphic (Desktop & Large Tablet) */}
          <div className="hidden lg:flex lg:col-span-5 justify-end">
            <div className="w-full max-w-[300px] bg-white text-slate-800 rounded-2xl p-4 shadow-2xl shadow-black/30 border border-white/80 rotate-1 hover:rotate-0 transition-transform duration-300">
              {/* Mini Paper Header */}
              <div className="border-2 border-double border-slate-800 rounded-lg px-3 py-2 text-center">
                <div className="text-[11px] font-extrabold tracking-wide text-slate-900 uppercase truncate">
                  {schoolProfile.schoolName || (isBn ? 'আদর্শ উচ্চ বিদ্যালয়' : 'Model High School')}
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">
                  {isBn ? 'বার্ষিক মূল্যায়ন পরীক্ষা ২০২৬ • পূর্ণমান: ৫০' : 'Annual Examination 2026 • Full Marks: 50'}
                </div>
              </div>
              {/* Mini Questions */}
              <div className="mt-3 space-y-2.5 text-[10px]">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <span className="font-bold text-[#0F2942]">{isBn ? '১. সঠিক উত্তর বেছে নাও' : '1. Choose the correct option'}</span>
                  <span className="font-bold text-slate-500 tabular-nums">[১×৫=৫]</span>
                </div>
                <div className="space-y-1 text-slate-600">
                  <div className="font-medium text-slate-800">{isBn ? '(ক) বৃত্তের বৃহত্তম জ্যা-কে কী বলে?' : '(a) The longest chord of a circle is:'}</div>
                  <div className="grid grid-cols-3 gap-1 text-[9px] text-slate-500 pl-2">
                    <span>{isBn ? '(ক) ব্যাসার্ধ' : '(a) Radius'}</span>
                    <span className="font-semibold text-[#0F2942]">{isBn ? '(খ) ব্যাস' : '(b) Diameter'}</span>
                    <span>{isBn ? '(গ) পরিধি' : '(c) Arc'}</span>
                  </div>
                </div>
                <div className="space-y-1 text-slate-600 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">{isBn ? '(খ) x² + 1/x² এর মান নির্ণয় করো।' : '(b) Find the value of x² + 1/x².'}</span>
                    <span className="text-[9px] text-slate-500 tabular-nums">[২]</span>
                  </div>
                </div>
              </div>
              {/* Mini Footer */}
              <div className="mt-3 pt-2 border-t border-dashed border-slate-200 flex items-center justify-between text-[9px] font-semibold text-slate-500">
                <span className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  {isBn ? 'A4 ও বুকলেট রেডি' : 'A4 & Booklet Ready'}
                </span>
                <span>P.T.O. →</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Light Stationery Strip: School / Institute Profile Card (Clean Secondary Surface) */}
      <div
        onClick={onOpenProfile}
        className="cursor-pointer bg-white hover:bg-slate-50/70 rounded-2xl p-4 sm:px-5 border border-slate-200/90 hover:border-[#0F2942]/30 shadow-2xs hover:shadow-sm transition-all duration-200 active:scale-[0.995] group"
      >
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#0F2942]/5 border border-[#0F2942]/12 p-1.5 flex items-center justify-center shrink-0 group-hover:bg-[#0F2942]/8 transition-colors">
            {schoolProfile.logoBase64 ? (
              <img
                src={schoolProfile.logoBase64}
                alt="Logo"
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <GraduationCap className="w-6 h-6 text-[#0F2942]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700">
              <School className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? 'বিদ্যালয় / প্রতিষ্ঠানের হেডার প্রোফাইল' : 'Institute Header Profile'}</span>
            </div>
            <h3 className="text-sm sm:text-base font-bold truncate text-slate-900 mt-0.5">
              {schoolProfile.schoolName || (isBn ? 'প্রতিষ্ঠানের নাম সেট করুন (বা ছবি থেকে স্বয়ংক্রিয়)' : 'Set Institute Name (or auto from photo)')}
            </h3>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {schoolProfile.address || (isBn ? 'লোগো, ঠিকানা ও হেডার একবার সেট করলে সব প্রশ্নপত্রে বসে যাবে' : 'Set logo and address once to appear on every paper')}
            </p>
          </div>
          <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-[#0F2942] group-hover:text-white text-slate-500 flex items-center justify-center shrink-0 transition-all duration-200">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Quick Action Studio Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Action 1: Create Blank Paper */}
        <button
          onClick={() => onNavigateToBuilder()}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-[#0F2942]/35 card-hover-lift flex flex-col items-start gap-3 text-left active:scale-[0.98] group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#0F2942]/8 text-[#0F2942] flex items-center justify-center group-hover:bg-[#0F2942] group-hover:text-white transition-colors duration-200">
            <FilePlus className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#0F2942] transition-colors">
              {isBn ? 'নতুন পেপার লিখুন' : 'Create from Scratch'}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {isBn ? 'নিজে টাইপ ও সেকশন সাজিয়ে তৈরি' : 'Manual paper builder'}
            </p>
          </div>
        </button>

        {/* Action 2: Random Paper Generator */}
        <button
          onClick={onOpenRandomModal}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-amber-400/70 card-hover-lift flex flex-col items-start gap-3 text-left active:scale-[0.98] group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-white transition-colors duration-200">
            <Shuffle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
              {isBn ? 'র‍্যান্ডম প্রশ্নপত্র' : 'Random Paper'}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {isBn ? 'ভাণ্ডার থেকে স্বয়ংক্রিয় সেট তৈরি' : 'Auto generate from bank'}
            </p>
          </div>
        </button>

        {/* Action 3: Question Bank */}
        <button
          onClick={onOpenQuestionBank}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-emerald-400/70 card-hover-lift flex flex-col items-start gap-3 text-left active:scale-[0.98] group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
              {isBn ? 'প্রশ্ন ভাণ্ডার' : 'Question Bank'}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug tabular-nums">
              {totalQuestions} {isBn ? 'টি সংরক্ষিত প্রশ্ন' : 'questions stored'}
            </p>
          </div>
        </button>

        {/* Action 4: Templates Gallery */}
        <button
          onClick={onOpenTemplatesModal}
          className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-sky-400/70 card-hover-lift flex flex-col items-start gap-3 text-left active:scale-[0.98] group cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center group-hover:bg-sky-600 group-hover:text-white transition-colors duration-200">
            <LayoutTemplate className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
              {isBn ? 'টেমপ্লেট গ্যালারি' : 'Paper Templates'}
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {isBn ? '৬টি প্রাতিষ্ঠানিক হেডার ডিজাইন' : '6 Academic header designs'}
            </p>
          </div>
        </button>
      </div>

      {/* Prominent Ad Banner */}
      <AdMobBanner placement="home_middle" />

      {/* Clean Unboxed Academic Overview Strip */}
      <div className="grid grid-cols-3 bg-white border border-slate-200/90 rounded-2xl divide-x divide-slate-200/80 shadow-2xs">
        <div className="p-4 text-center">
          <div className="text-xl sm:text-2xl font-black text-[#0F2942] font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {savedPapers.length}
          </div>
          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {isBn ? 'সংরক্ষিত পেপার' : 'Saved Papers'}
          </div>
        </div>

        <div className="p-4 text-center">
          <div className="text-xl sm:text-2xl font-black text-amber-600 font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
            {totalQuestions}
          </div>
          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {isBn ? 'মোট প্রশ্ন ভাণ্ডার' : 'Bank Questions'}
          </div>
        </div>

        <div className="p-4 text-center">
          <div className="text-xl sm:text-2xl font-black text-emerald-700 flex items-center justify-center gap-1.5 font-['Plus_Jakarta_Sans',sans-serif]">
            <BookMarked className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
            <span>A4 / 4P</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
            {isBn ? 'বুকলেট প্রিন্ট রেডি' : 'Booklet Print Ready'}
          </div>
        </div>
      </div>

      {/* Recent Question Papers Section */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-extrabold text-[#0F2942] flex items-center gap-2">
            <FolderClock className="w-4.5 h-4.5 text-amber-600" />
            {isBn ? 'সাম্প্রতিক প্রশ্নপত্রসমূহ' : 'Recent Question Papers'}
          </h3>
          {savedPapers.length > 0 && (
            <button
              onClick={onOpenSavedPapers}
              className="text-xs font-bold text-[#0F2942] hover:text-amber-700 transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>{isBn ? 'সব দেখুন' : 'View All'} ({savedPapers.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {savedPapers.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-10 text-center space-y-4 shadow-2xs academic-surface-dots">
            <div className="w-14 h-14 rounded-2xl bg-[#0F2942]/8 text-[#0F2942] flex items-center justify-center mx-auto">
              <FileText className="w-7 h-7" />
            </div>
            <div className="max-w-sm mx-auto">
              <p className="text-sm sm:text-base font-bold text-slate-900">
                {isBn ? 'এখনো কোনো প্রশ্নপত্র তৈরি করা হয়নি' : 'No question papers created yet'}
              </p>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {isBn
                  ? 'ছবি স্ক্যান করে অথবা নিজে টাইপ করে আপনার প্রথম প্রশ্নপত্রটি বানিয়ে নিন।'
                  : 'Scan a paper or create one manually to get started.'}
              </p>
            </div>
            <button
              onClick={onOpenScanScreen}
              className="px-5 py-2.5 bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-bold rounded-xl shadow-xs inline-flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>{isBn ? 'ছবি স্ক্যান করুন' : 'Scan Paper'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {savedPapers.slice(0, 6).map((paper) => (
              <div
                key={paper.id}
                className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-[#0F2942]/35 card-hover-lift flex flex-col justify-between gap-3.5 group"
              >
                <div
                  onClick={() => onNavigateToBuilder(paper.id)}
                  className="min-w-0 cursor-pointer space-y-1.5"
                >
                  {/* Clean unboxed metadata */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap font-medium">
                    <span className="font-bold text-[#0F2942]">{paper.subject}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-700">{paper.classLevel}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-amber-700 font-semibold tabular-nums">{paper.fullMarks} {isBn ? 'নম্বর' : 'marks'}</span>
                  </div>

                  <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-[#0F2942] transition-colors truncate">
                    {paper.examName}
                  </h4>

                  <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {paper.examDate}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      {Object.keys(paper.questionsMap || {}).length} {isBn ? 'টি প্রশ্ন' : 'questions'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2.5 border-t border-slate-100">
                  <button
                    onClick={() => onNavigateToBuilder(paper.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#0F2942]/6 hover:bg-[#0F2942] text-[#0F2942] hover:text-white text-xs font-bold transition-colors active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'সম্পাদনা' : 'Edit'}</span>
                  </button>

                  {onExportPdf && (
                    <button
                      onClick={() => onExportPdf(paper)}
                      className="py-2 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 text-xs font-bold transition-colors active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                      title={isBn ? 'PDF ও প্রিন্ট' : 'PDF & Print'}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AdMob Banner */}
      <AdMobBanner placement="home_footer" />

      {/* Mobile App Install Modal */}
      <DownloadApkModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        language={lang}
      />
    </div>
  );
};
