import React from 'react';
import { Lang, t } from '../utils/translations';
import { TemplateId, QuestionPaper } from '../types/questionPaper';
import { LayoutTemplate, ArrowRight } from 'lucide-react';

interface TemplatesScreenProps {
  lang: Lang;
  onSelectTemplate: (templateId: TemplateId) => void;
  onStartWithTemplate: (templateId: TemplateId) => void;
}

interface TemplateCard {
  id: TemplateId;
  name: string;
  badge: string;
  description: string;
  previewHeader: React.ReactNode;
}

export const TemplatesScreen: React.FC<TemplatesScreenProps> = ({
  lang,
  onSelectTemplate,
  onStartWithTemplate,
}) => {
  const isBn = lang === 'bn';

  const templates: TemplateCard[] = [
    {
      id: 'classic',
      name: isBn ? 'ক্লাসিক স্কুল ফরম্যাট' : 'Classic School',
      badge: isBn ? 'বোর্ড স্ট্যান্ডার্ড' : 'Board Standard',
      description: isBn
        ? 'ঐতিহ্যবাহী সেন্টারড হেডার, ডাবল রুলড লাইন ও পরিপাটি সেকশন বিন্যাস।'
        : 'Traditional centered header with ruled sections and clean metadata layout.',
      previewHeader: (
        <div className="text-center space-y-1 p-3 bg-white border border-slate-200 rounded-lg">
          <div className="font-bold text-xs text-slate-900 uppercase">MODEL HIGH SCHOOL & COLLEGE</div>
          <div className="text-[10px] text-slate-600">Annual Examination • Class 10 • Mathematics</div>
          <div className="border-b-2 border-slate-900 my-1" />
          <div className="flex justify-between text-[9px] text-slate-500 font-semibold px-2">
            <span>Time: 2.5 Hours</span>
            <span>Full Marks: 100</span>
          </div>
        </div>
      ),
    },
    {
      id: 'modern',
      name: isBn ? 'মডার্ন কোচিং স্টাইল' : 'Modern Academic',
      badge: isBn ? 'জনপ্রিয়' : 'Popular',
      description: isBn
        ? 'বাম-সারিবদ্ধ হেডার, নীল অ্যাকসেন্ট ও ব্যাজ মেটাডাটা।'
        : 'Clean left-aligned header, badge metadata, colored accents for modern institutes.',
      previewHeader: (
        <div className="p-3 bg-blue-50/40 border border-blue-200 rounded-lg space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-blue-900">ACADEMIA ADVANCED COACHING</span>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-600 text-white font-bold">100 MARKS</span>
          </div>
          <div className="flex gap-2 text-[9px] text-blue-800">
            <span className="bg-white px-1.5 py-0.5 rounded border border-blue-100">Class 10</span>
            <span className="bg-white px-1.5 py-0.5 rounded border border-blue-100">General Math</span>
            <span className="bg-white px-1.5 py-0.5 rounded border border-blue-100">2.5 Hrs</span>
          </div>
        </div>
      ),
    },
    {
      id: 'bengali',
      name: isBn ? 'বাংলা স্কুল লেআউট' : 'Bengali School',
      badge: isBn ? 'বাংলা ফন্ট স্পেশাল' : 'Bengali First',
      description: isBn
        ? 'বাংলা পরীক্ষার জন্য বিশেষ কালপুরুষ/শিলিগুড়ি ব্যান্ড হেডার ও স্পষ্ট নম্বর।'
        : 'Bengali-first layout with bold header band, Siliguri typography, and Bengali numerals.',
      previewHeader: (
        <div className="text-center space-y-1 p-3 bg-white border border-slate-200 rounded-lg font-['Hind_Siliguri',sans-serif]">
          <div className="font-bold text-xs text-slate-900">মতিঝিল মডেল স্কুল অ্যান্ড কলেজ</div>
          <div className="text-[10px] text-slate-700">বার্ষিক মূল্যায়ন পরীক্ষা — ২০২৬ | শ্রেণি: দশম</div>
          <div className="border-t-2 border-b border-slate-800 my-1 py-0.5 text-[9px] flex justify-between font-semibold">
            <span>বিষয়: বাংলা ১ম পত্র</span>
            <span>সময়: ৩ ঘণ্টা</span>
            <span>পূর্ণমান: ১০০</span>
          </div>
        </div>
      ),
    },
    {
      id: 'formal',
      name: isBn ? 'ফর্মাল ইনস্টিটিউশনাল' : 'Formal Institutional',
      badge: isBn ? 'অফিসিয়াল সিল' : 'Official Seal',
      description: isBn
        ? 'বড় বড় সরকারি ও বেসরকারি কলেজের জন্য অফিশিয়াল ডাবল বর্ডার ও আনুষ্ঠানিক রূপ।'
        : 'Uppercase institutional header, double borders, official seal look for colleges and universities.',
      previewHeader: (
        <div className="p-3 bg-white border-2 border-slate-900 rounded-lg text-center space-y-1">
          <div className="text-[9px] tracking-widest text-slate-500 uppercase">GOVERNMENT APPROVED HIGHER EDUCATION</div>
          <div className="font-serif font-bold text-xs text-slate-900 uppercase tracking-wide">CENTRAL RESIDENTIAL MODEL COLLEGE</div>
          <div className="border-y border-double border-slate-800 py-0.5 text-[9px] flex justify-around">
            <span>SEMESTER FINAL</span>
            <span>CLASS XII</span>
            <span>MARKS: 50</span>
          </div>
        </div>
      ),
    },
    {
      id: 'border',
      name: isBn ? 'এলিগেন্ট বর্ডার ফ্রেম' : 'Elegant Border Frame',
      badge: isBn ? 'আলংকারিক' : 'Decorative',
      description: isBn
        ? 'পুরো পেপারে আকর্ষণীয় মার্জিন ফ্রেম ও সেকশন ডিভাইডার সহ রাজকীয় ডিজাইন।'
        : 'Decorative full-page border with ornate section dividers and academic crest styling.',
      previewHeader: (
        <div className="p-3 bg-white border-2 border-indigo-900 rounded-lg space-y-1 text-center relative" style={{ outline: '1px solid #312e81', outlineOffset: '2px' }}>
          <div className="font-bold text-xs text-indigo-950">ST. JOSEPH HIGHER SECONDARY SCHOOL</div>
          <div className="text-[10px] text-indigo-800 italic">Continuous Comprehensive Evaluation 2026</div>
          <div className="text-[9px] text-slate-600 flex justify-between px-2 pt-1 border-t border-indigo-200">
            <span>Science Stream</span>
            <span>Duration: 2 Hours</span>
            <span>Marks: 50</span>
          </div>
        </div>
      ),
    },
    {
      id: 'minimal',
      name: isBn ? 'মিনিমালিস্ট প্রিন্টার-ফ্রেন্ডলি' : 'Minimalist Photocopy',
      badge: isBn ? 'কালি সাশ্রয়ী' : 'Ink Saver',
      description: isBn
        ? 'কম কালিতে পরিষ্কার ফটোস্ট্যাট ও জেনেরিক প্রিন্টারের জন্য হালকা টাইপোগ্রাফি।'
        : 'Zero unnecessary heavy fills, designed for high-volume economical photocopying.',
      previewHeader: (
        <div className="p-3 bg-white border border-dashed border-slate-300 rounded-lg space-y-1 text-left">
          <div className="font-mono text-xs font-bold text-slate-800">Ideal Coaching Centre // Weekly Test</div>
          <div className="text-[9px] font-mono text-slate-600 flex justify-between border-b border-slate-300 pb-1">
            <span>Sub: Physics (Chap 1-3)</span>
            <span>Time: 45m</span>
            <span>Marks: 25</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6 pb-28">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#0B1F33] via-[#0F2942] to-[#1A4269] text-white p-6 sm:p-7 rounded-3xl shadow-xl shadow-[#0F2942]/15 space-y-2 border border-[#1E4E79]/60 relative overflow-hidden">
        <div className="absolute inset-0 academic-hero-grid pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold tracking-wide uppercase font-['Plus_Jakarta_Sans',sans-serif]">
            <LayoutTemplate className="w-4 h-4 shrink-0" />
            <span>{isBn ? '৬টি প্রাতিষ্ঠানিক লেআউট' : '6 Professional Exam Layouts'}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white font-['Plus_Jakarta_Sans','Hind_Siliguri',sans-serif]">
            {isBn ? 'প্রশ্নপত্রের টেমপ্লেট গ্যালারি' : 'Question Paper Templates'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 max-w-xl font-['Hind_Siliguri',sans-serif] leading-relaxed">
            {isBn
              ? 'পছন্দমতো যেকোনো টেমপ্লেট নির্বাচন করুন। বাংলা ও ইংরেজি উভয় ভাষায় প্রিন্ট ও PDF ডাউনলোডের জন্য প্রস্তুত।'
              : 'Select any layout for your question papers. Fully styled for Bengali and English academic standards.'}
          </p>
        </div>
      </div>

      {/* Grid of Templates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#0F2942]/35 card-hover-lift p-5 flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3.5">
              {/* Clean Unboxed Top Metadata */}
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-700 text-[11px]">
                  {tpl.badge}
                </span>
                <span className="font-semibold text-slate-400 text-[11px]">
                  A4 / Booklet Ready
                </span>
              </div>

              <div>
                <h3 className="text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-[#0F2942] transition-colors font-['Plus_Jakarta_Sans','Hind_Siliguri',sans-serif]">
                  {tpl.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed font-['Hind_Siliguri',sans-serif]">
                  {tpl.description}
                </p>
              </div>

              {/* Preview card */}
              <div className="pt-1">
                {tpl.previewHeader}
              </div>
            </div>

            {/* Action Button */}
            <button
              onClick={() => onStartWithTemplate(tpl.id)}
              className="w-full py-2.5 px-3 bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all duration-150 active:scale-95 cursor-pointer"
            >
              <span>{isBn ? 'এই টেমপ্লেট দিয়ে তৈরি করুন' : 'Use This Template'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
