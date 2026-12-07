import React, { useState } from 'react';
import { Lang, t } from '../utils/translations';
import { QuestionPaper } from '../types/questionPaper';
import { deletePaper, duplicatePaper, savePaper } from '../services/storageService';
import { generateQuestionPaperPdf } from '../services/pdfGenerator';
import { PaperPreviewSheet } from './PaperPreviewSheet';
import { AdMobBanner } from './AdMobBanner';
import {
  FolderClock,
  Edit,
  Copy,
  Trash2,
  Download,
  Share2,
  Calendar,
  Layers,
  Search,
  X,
  FileCheck,
} from 'lucide-react';

interface SavedPapersScreenProps {
  papers: QuestionPaper[];
  onPapersUpdated: (papers: QuestionPaper[]) => void;
  onEditPaper: (paperId: string) => void;
  lang: Lang;
}

export const SavedPapersScreen: React.FC<SavedPapersScreenProps> = ({
  papers,
  onPapersUpdated,
  onEditPaper,
  lang,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  const [searchTerm, setSearchTerm] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [previewPaper, setPreviewPaper] = useState<QuestionPaper | null>(null);

  const filteredPapers = papers.filter((p) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      p.title.toLowerCase().includes(term) ||
      p.examName.toLowerCase().includes(term) ||
      p.subject.toLowerCase().includes(term) ||
      p.classLevel.toLowerCase().includes(term)
    );
  });

  const handleDuplicate = (paperId: string) => {
    const duplicated = duplicatePaper(paperId);
    if (duplicated) {
      onPapersUpdated([duplicated, ...papers]);
      alert(isBn ? 'প্রশ্নপত্রটি ডুপ্লিকেট করা হয়েছে!' : 'Paper duplicated successfully as Set B!');
    }
  };

  const handleDelete = (paperId: string) => {
    if (confirm(strings.confirmDeletePaper)) {
      const updated = deletePaper(paperId);
      onPapersUpdated(updated);
      if (previewPaper?.id === paperId) {
        setPreviewPaper(null);
      }
    }
  };

  const handleStartRename = (paper: QuestionPaper) => {
    setRenamingId(paper.id);
    setRenameText(paper.examName || paper.title);
  };

  const handleSaveRename = (paper: QuestionPaper) => {
    if (!renameText.trim()) return;
    const updatedPaper: QuestionPaper = {
      ...paper,
      examName: renameText.trim(),
      title: `${paper.classLevel} - ${paper.subject} - ${renameText.trim()}`,
      updatedAt: Date.now(),
    };
    const updatedList = savePaper(updatedPaper);
    onPapersUpdated(updatedList);
    setRenamingId(null);
  };

  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDirectDownloadPdf = async (paper: QuestionPaper) => {
    setDownloadingId(paper.id);
    setPreviewPaper(paper);

    // Give DOM 300ms to mount off-screen paper
    setTimeout(async () => {
      try {
        const cleanFilename = `${paper.classLevel}_${paper.subject}_${paper.examName}`.replace(/[\s/\\?%*:|"<>]/g, '_');
        const res = await generateQuestionPaperPdf({
          elementId: 'saved-paper-render-target',
          filename: cleanFilename,
          paperSize: paper.settings?.paperSize || 'a4',
          orientation: paper.settings?.orientation || 'portrait',
          fontFamily: paper.settings?.fontFamily || 'hind',
        });
        if (res.success && res.directDownloadUrl) {
          window.location.href = res.directDownloadUrl;
        } else if (!res.success) {
          alert(isBn ? 'PDF তৈরি করতে সমস্যা হয়েছে: ' + (res.error || '') : 'PDF error: ' + (res.error || ''));
        }
      } catch (err: any) {
        alert(isBn ? 'PDF তৈরি করতে ব্যর্থ হয়েছে।' : 'Failed to download PDF.');
      } finally {
        setDownloadingId(null);
      }
    }, 350);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5 pb-28">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#0F2942] tracking-tight font-['Plus_Jakarta_Sans','Hind_Siliguri',sans-serif]">
            {strings.savedPapers}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5 font-['Hind_Siliguri',sans-serif] tabular-nums">
            {filteredPapers.length} {isBn ? 'টি সংরক্ষিত প্রশ্নপত্র' : 'papers stored locally'}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search papers by subject, exam or class..."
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

      {/* AdMob Banner (Non-editing screen) */}
      <AdMobBanner placement="inline" />

      {/* Papers List */}
      <div>
        {filteredPapers.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-2">
            <FolderClock className="w-8 h-8 text-slate-300 mx-auto" />
            <p>{strings.noRecentPapers}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredPapers.map((paper) => {
            const isRenaming = renamingId === paper.id;
            const qCount = paper.sections.reduce(
              (acc, s) => acc + s.questionIds.length,
              0
            );

            return (
              <div
                key={paper.id}
                className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:border-[#0F2942]/35 card-hover-lift transition space-y-3 text-xs"
              >
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5 mt-1">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="flex-1 p-1.5 border border-[#0F2942] rounded-lg text-xs font-semibold"
                          autoFocus
                        />
                        <button
                          onClick={() => handleSaveRename(paper)}
                          className="px-2.5 py-1.5 bg-[#0F2942] text-white rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          {isBn ? 'সেভ' : 'Save'}
                        </button>
                        <button
                          onClick={() => setRenamingId(null)}
                          className="p-1 text-slate-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-bold text-sm text-slate-900 leading-snug truncate">
                          {paper.examName || paper.title}
                        </h3>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                          <span className="font-bold text-[#0F2942]">
                            {paper.classLevel}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span>{paper.subject}</span>
                          <span className="text-slate-300">·</span>
                          <span className="font-bold text-amber-700 tabular-nums">
                            {paper.fullMarks} {isBn ? 'মান' : 'Marks'}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <span className="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                    {new Date(paper.updatedAt || paper.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Sub-info */}
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 tabular-nums">
                    <span>{paper.sections.length} {isBn ? 'টি বিভাগ' : 'sections'}</span>
                    <span className="text-slate-300">·</span>
                    <span>{qCount} {isBn ? 'টি প্রশ্ন' : 'questions'}</span>
                    <span className="text-slate-300">·</span>
                    <span className="capitalize">{paper.templateId}</span>
                  </div>

                  <button
                    onClick={() => handleStartRename(paper)}
                    className="text-slate-600 hover:text-[#0F2942] text-[11px] underline cursor-pointer"
                  >
                    {strings.renamePaper}
                  </button>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-4 gap-1.5 pt-1">
                  <button
                    onClick={() => onEditPaper(paper.id)}
                    className="py-2 px-2 bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold rounded-xl text-center flex items-center justify-center gap-1 text-[11px] cursor-pointer transition"
                  >
                    <Edit className="w-3 h-3 text-amber-400" />
                    <span>{isBn ? 'সম্পাদনা' : 'Edit'}</span>
                  </button>

                  <button
                    onClick={() => handleDirectDownloadPdf(paper)}
                    disabled={downloadingId === paper.id}
                    className="py-2 px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 font-bold rounded-xl text-center flex items-center justify-center gap-1 text-[11px] disabled:opacity-50 transition cursor-pointer"
                  >
                    <Download className={`w-3 h-3 ${downloadingId === paper.id ? 'animate-spin' : ''}`} />
                    <span>{downloadingId === paper.id ? (isBn ? 'হচ্ছে...' : 'Saving...') : 'PDF'}</span>
                  </button>

                  <button
                    onClick={() => handleDuplicate(paper.id)}
                    className="py-2 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-center flex items-center justify-center gap-1 text-[11px] cursor-pointer transition"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>

                  <button
                    onClick={() => handleDelete(paper.id)}
                    className="py-2 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-xl text-center flex items-center justify-center gap-1 text-[11px] cursor-pointer transition"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* Off-screen Render Target for Quick PDF Download */}
      {previewPaper && (
        <div
          aria-hidden="true"
          className="fixed left-0 top-0 pointer-events-none opacity-0 z-[-9999]"
          style={{ width: previewPaper.settings?.orientation === 'landscape' ? '1123px' : '794px' }}
        >
          <PaperPreviewSheet
            paper={previewPaper}
            containerId="saved-paper-render-target"
          />
        </div>
      )}
    </div>
  );
};
