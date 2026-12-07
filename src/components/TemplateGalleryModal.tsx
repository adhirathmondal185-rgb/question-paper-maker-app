import React from 'react';
import { Lang, t } from '../utils/translations';
import { TemplateId } from '../types/questionPaper';
import { LayoutTemplate, Check, X } from 'lucide-react';

interface TemplateGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTemplate: TemplateId;
  onSelectTemplate: (templateId: TemplateId) => void;
  lang: Lang;
}

interface TemplateOption {
  id: TemplateId;
  title: string;
  badge: string;
  description: string;
  previewClass: string;
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  isOpen,
  onClose,
  selectedTemplate,
  onSelectTemplate,
  lang,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  if (!isOpen) return null;

  const templates: TemplateOption[] = [
    {
      id: 'classic',
      title: strings.classicSchool,
      badge: 'Traditional Board Standard',
      description: isBn
        ? 'চিরাচরিত স্কুল ও বোর্ড পরীক্ষার ফরম্যাট, ডাবল রুলার ডিভাইডার ও স্পষ্ট মেটাডাটা।'
        : 'Standard board exam layout with centered institution header and clean two-column metadata.',
      previewClass: 'border-b-2 border-slate-900',
    },
    {
      id: 'modern',
      title: strings.modern,
      badge: 'Clean Contemporary',
      description: isBn
        ? 'আধুনিক কোচিং ও কলেজের জন্য পরিপাটি কার্ড ও নীল অ্যাকসেন্ট সহ বিশেষ মার্কস ব্যাজ।'
        : 'Contemporary design with soft tinted metadata badges, rounded corners and marks pill.',
      previewClass: 'border-b-2 border-blue-500 bg-blue-50/30',
    },
    {
      id: 'minimal',
      title: strings.minimal,
      badge: 'Photocopy Optimized',
      description: isBn
        ? 'একদম সাদামাটা ও হালকা নকশা, ফটোস্ট্যাট ও জেনেরিক প্রিন্টারে দ্রুত ও নিখুঁত প্রিন্ট।'
        : 'Zero-distraction monochrome typography designed for cheap photocopying and stencils.',
      previewClass: 'border-b border-slate-700',
    },
    {
      id: 'border',
      title: strings.border,
      badge: 'Decorative Framed',
      description: isBn
        ? 'চারপাশে পরিচ্ছন্ন ডাবল বর্ডার ফ্রেম, বার্ষিক ও সমাপনী মূল্যায়নের জন্য মানানসই।'
        : 'Formal outer double-border frame enclosing the entire examination paper.',
      previewClass: 'border-2 border-slate-900',
    },
    {
      id: 'formal',
      title: 'Formal Academic',
      badge: 'Uppercase Institutional',
      description: isBn
        ? 'বিশ্ববিদ্যালয় ও শীর্ষ স্কুলের আদলে সেন্ট্রাল ক্রেস্ট, রোল/রুম বক্স ও ডাবল রুল।'
        : 'High-end institutional layout with uppercase title, double rule and candidate grid.',
      previewClass: 'border-b-2 border-double border-slate-900',
    },
    {
      id: 'elegant',
      title: 'Elegant Border',
      badge: 'Decorative Framed',
      description: isBn
        ? 'চারপাশে মার্জিত বর্ডার ফ্রেম, বার্ষিক পরীক্ষা ও ক্লাসিক সেরিক নকশা।'
        : 'Decorative full-page border, traditional academic seal and serif typography.',
      previewClass: 'border-2 border-slate-900',
    },
    {
      id: 'bengali',
      title: 'Bengali School (বাংলা স্কুল)',
      badge: 'Bengali-First Layout',
      description: isBn
        ? 'বাংলা পরীক্ষার জন্য বিশেষ নেভি ব্যানার হেডার, বাংলা সংখ্যা ও সুন্দর বিন্যাস।'
        : 'Bengali-first layout with bold navy header band, Kalpurush and Bengali numeral support.',
      previewClass: 'bg-[#1E3A8A] text-white p-2 rounded-t',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 no-print overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0F2942] text-white shrink-0">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold">{strings.templates}</h3>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg cursor-pointer">
            <X className="w-5 h-5 text-slate-300" />
          </button>
        </div>

        {/* Templates Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
          {templates.map((tpl) => {
            const isSelected = selectedTemplate === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => {
                  onSelectTemplate(tpl.id);
                  onClose();
                }}
                className={`cursor-pointer rounded-xl border p-4 text-xs space-y-2.5 transition-all relative flex flex-col justify-between ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}

                <div>
                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                    {tpl.badge}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 mt-1">
                    {tpl.title}
                  </h4>
                  <p className="text-slate-600 text-[11px] leading-relaxed mt-1">
                    {tpl.description}
                  </p>
                </div>

                {/* Miniature mock visual header */}
                <div
                  className={`mt-2 p-2 rounded bg-slate-50 border border-slate-200/80 text-[10px] space-y-1 ${tpl.previewClass}`}
                >
                  <div className="h-2 w-24 bg-slate-300 rounded mx-auto" />
                  <div className="h-1.5 w-16 bg-slate-200 rounded mx-auto" />
                  <div className="flex justify-between text-[8px] text-slate-600 pt-1">
                    <span>Class 10</span>
                    <span>Full Marks: 100</span>
                  </div>
                </div>

                <button
                  type="button"
                  className={`w-full py-1.5 rounded-lg font-semibold text-[11px] transition text-center ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {isSelected ? (isBn ? 'নির্বাচিত' : 'Applied') : (isBn ? 'টেমপ্লেট প্রয়োগ করুন' : 'Apply Template')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
