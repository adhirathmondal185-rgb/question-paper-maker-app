import React from 'react';
import { Lang, t } from '../utils/translations';
import { HelpCircle, X, BookOpen, Printer, Type, Shield, WifiOff } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, lang }) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 no-print overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2942] text-white shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold">
              {isBn ? 'ব্যবহার নির্দেশিকা ও টিপস' : 'User Guide & Best Practices'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg cursor-pointer">
            <X className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 flex-1 leading-relaxed">
          {/* Section 1: How to make paper */}
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-blue-900 text-sm">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <span>{isBn ? '১. প্রশ্নপত্র তৈরির সহজ ৩টি ধাপ' : '1. Three Simple Steps to Build Papers'}</span>
            </div>
            <p className="text-[11px] text-blue-800">
              {isBn
                ? '১. পরীক্ষার নাম, পূর্ণমান ও সময় পূরণ করুন।\n২. প্রশ্ন ভাণ্ডার থেকে প্রশ্ন যোগ করুন বা নতুন প্রশ্ন লিখুন। বিভাগ অনুযায়ী (MCQ, সংক্ষিপ্ত, রচনামূলক) সাজান।\n৩. টেমপ্লেট নির্বাচন করে তাৎক্ষণিক PDF ডাউনলোড বা প্রিন্ট করুন।'
                : '1. Fill examination name, class, subject, duration & full marks.\n2. Add questions from the Question Bank into sections (MCQ, Short, Long).\n3. Pick your favorite template and export a crisp printable PDF.'}
            </p>
          </div>

          {/* Section 2: Bengali fonts and math */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Type className="w-4 h-4 text-amber-600" />
              <span>{isBn ? '২. বাংলা ফন্ট ও গণিত সমীকরণ সমর্থন' : '2. Bengali Fonts & Math Formulas'}</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isBn
                ? 'এই অ্যাপটি ১০০% ইউনিকোড বাংলা (Hind Siliguri / Kalpurush) ফন্ট সাপোর্ট করে। যেকোনো গাণিতিক ভগ্নাংশ, সমীকরণ বা বীজগণিতীয় সূত্র অক্ষুণ্ন থাকে।'
                : 'Full Unicode Bengali and English mathematical typography supported natively. All conjuncts, matras, and formulas render cleanly.'}
            </p>
          </div>

          {/* Section 3: OCR tips */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>{isBn ? '৩. ছবি/ডকুমেন্ট স্ক্যান করার নিয়ম (OCR)' : '3. OCR Document Scanning Tips'}</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isBn
                ? 'স্পষ্ট আলোতে বই বা পুরোনো পরীক্ষার পেজের ছবি তুলুন। স্ক্যান করার পর প্রতিটি প্রশ্ন নিজে পড়ে দেখে নম্বর ও অপশন সংশোধন করে সংরক্ষণ করুন।'
                : 'Take photos in bright lighting without glare. Always review detected questions and verify marks before adding to your bank.'}
            </p>
          </div>

          {/* Section 4: Offline usage */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <WifiOff className="w-4 h-4 text-indigo-600" />
              <span>{isBn ? '৪. অফলাইন সুবিধা' : '4. 100% Offline Capability'}</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isBn
                ? 'ইন্টারনেট ছাড়াই আপনার প্রশ্ন ভাণ্ডার, প্রশ্নপত্র তৈরি ও PDF জেনারেট করা সম্ভব। আপনার সকল ডাটা ডিভাইসের মেমরিতে সম্পূর্ণ নিরাপদে থাকে।'
                : 'Create papers, manage question banks, and export PDFs completely offline without internet. Your exams remain private on your device.'}
            </p>
          </div>

          {/* Section 5: Printing */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <Printer className="w-4 h-4 text-purple-600" />
              <span>{isBn ? '৫. প্রিন্ট ও ফটোকপির পরামর্শ' : '5. Printing & Photocopy Tips'}</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isBn
                ? 'ফটোকপি করার জন্য "মিনিমাল ক্লিন" বা "ক্লাসিক স্কুল" টেমপ্লেট ব্যবহার করলে কালি কম খরচ হয় এবং লেখা অত্যন্ত স্পষ্ট আসে।'
                : 'For high-volume photocopy distribution, choose the Minimal or Classic template for crisp text and zero ink smudging.'}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="py-2 px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
          >
            {isBn ? 'বুঝেছি' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
