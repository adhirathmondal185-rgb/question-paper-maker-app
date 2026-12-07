import React from 'react';
import { Lang, t } from '../utils/translations';
import { Home, FolderClock, LayoutTemplate, Camera, BookOpen } from 'lucide-react';

export type TabId = 'home' | 'scan' | 'builder' | 'papers' | 'templates' | 'school' | 'bank' | 'settings';

interface BottomNavProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  lang: Lang;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
  lang,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,41,66,0.07)] no-print pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-md mx-auto grid grid-cols-5 items-center h-16 px-2">
        {/* Tab 1: Home */}
        <button
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center h-full w-full py-1 transition-all duration-150 select-none active:scale-95 cursor-pointer relative ${
            currentTab === 'home'
              ? 'text-[#0F2942] font-bold'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          {currentTab === 'home' && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-amber-500" />
          )}
          <Home className={`w-5 h-5 transition-transform duration-150 ${currentTab === 'home' ? 'scale-105 stroke-[2.4]' : ''}`} />
          <span className="text-[10px] tracking-tight mt-1 truncate max-w-[64px] font-['Hind_Siliguri',sans-serif]">
            {strings.home}
          </span>
        </button>

        {/* Tab 2: Question Bank */}
        <button
          onClick={() => onSelectTab('bank')}
          className={`flex flex-col items-center justify-center h-full w-full py-1 transition-all duration-150 select-none active:scale-95 cursor-pointer relative ${
            currentTab === 'bank'
              ? 'text-[#0F2942] font-bold'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          {currentTab === 'bank' && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-amber-500" />
          )}
          <BookOpen className={`w-5 h-5 transition-transform duration-150 ${currentTab === 'bank' ? 'scale-105 stroke-[2.4]' : ''}`} />
          <span className="text-[10px] tracking-tight mt-1 truncate max-w-[64px] font-['Hind_Siliguri',sans-serif]">
            {isBn ? 'প্রশ্ন ভাণ্ডার' : 'Questions'}
          </span>
        </button>

        {/* Center Elevated Floating Action Button: Scan Paper */}
        <button
          onClick={() => onSelectTab('scan')}
          className="flex flex-col items-center justify-center h-full w-full -mt-5 group cursor-pointer"
          aria-label="Scan Paper"
        >
          <div
            className={`w-13 h-13 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-200 active:scale-90 border-2 border-white ${
              currentTab === 'scan'
                ? 'bg-[#0F2942] text-amber-400 ring-4 ring-[#0F2942]/15 shadow-[#0F2942]/35 scale-105'
                : 'bg-gradient-to-br from-[#0F2942] via-[#163A5F] to-[#1E4E79] text-white shadow-[#0F2942]/30 hover:shadow-[#0F2942]/45 hover:scale-105'
            }`}
          >
            <Camera className="w-5.5 h-5.5" />
          </div>
          <span className={`text-[10px] font-bold mt-1 font-['Hind_Siliguri',sans-serif] ${currentTab === 'scan' ? 'text-[#0F2942]' : 'text-slate-600'}`}>
            {isBn ? 'স্ক্যান করুন' : 'Scan'}
          </span>
        </button>

        {/* Tab 4: My Papers */}
        <button
          onClick={() => onSelectTab('papers')}
          className={`flex flex-col items-center justify-center h-full w-full py-1 transition-all duration-150 select-none active:scale-95 cursor-pointer relative ${
            currentTab === 'papers'
              ? 'text-[#0F2942] font-bold'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          {currentTab === 'papers' && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-amber-500" />
          )}
          <FolderClock className={`w-5 h-5 transition-transform duration-150 ${currentTab === 'papers' ? 'scale-105 stroke-[2.4]' : ''}`} />
          <span className="text-[10px] tracking-tight mt-1 truncate max-w-[64px] font-['Hind_Siliguri',sans-serif]">
            {isBn ? 'পেপারসমূহ' : 'My Papers'}
          </span>
        </button>

        {/* Tab 5: Templates */}
        <button
          onClick={() => onSelectTab('templates')}
          className={`flex flex-col items-center justify-center h-full w-full py-1 transition-all duration-150 select-none active:scale-95 cursor-pointer relative ${
            currentTab === 'templates'
              ? 'text-[#0F2942] font-bold'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          {currentTab === 'templates' && (
            <span className="absolute top-0 w-7 h-0.5 rounded-full bg-amber-500" />
          )}
          <LayoutTemplate className={`w-5 h-5 transition-transform duration-150 ${currentTab === 'templates' ? 'scale-105 stroke-[2.4]' : ''}`} />
          <span className="text-[10px] tracking-tight mt-1 truncate max-w-[64px] font-['Hind_Siliguri',sans-serif]">
            {isBn ? 'টেমপ্লেট' : 'Templates'}
          </span>
        </button>
      </div>
    </nav>
  );
};
