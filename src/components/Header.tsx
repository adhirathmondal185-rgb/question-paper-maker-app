import React from 'react';
import { Lang } from '../utils/translations';
import { SchoolProfile } from '../types/questionPaper';
import { TabId } from './BottomNav';
import { PaperMakerLogo } from './PaperMakerLogo';
import {
  Languages,
  Plus,
  Home,
  FolderClock,
  LayoutTemplate,
  School,
  BookOpen,
  Settings,
  Camera,
  Cloud,
  LogIn,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  profile: SchoolProfile;
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onStartNewPaper: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  currentTab,
  onSelectTab,
  onStartNewPaper,
}) => {
  const isBn = lang === 'bn';
  const { user, signInWithGoogle } = useFirebase();

  const desktopNavItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: isBn ? 'হোম' : 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'scan', label: isBn ? 'স্ক্যানার' : 'Scan Paper', icon: <Camera className="w-4 h-4" /> },
    { id: 'papers', label: isBn ? 'পেপারসমূহ' : 'My Papers', icon: <FolderClock className="w-4 h-4" /> },
    { id: 'templates', label: isBn ? 'টেমপ্লেট' : 'Templates', icon: <LayoutTemplate className="w-4 h-4" /> },
    { id: 'bank', label: isBn ? 'প্রশ্ন ভাণ্ডার' : 'Question Bank', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'school', label: isBn ? 'প্রতিষ্ঠান' : 'Institute', icon: <School className="w-4 h-4" /> },
    { id: 'settings', label: isBn ? 'সেটিংস' : 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(15,41,66,0.04)] no-print transition-all pt-[env(safe-area-inset-top)]">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Brand / Logo */}
        <div
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 sm:gap-3 cursor-pointer min-w-0 group select-none"
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-xs ring-1 ring-[#0F2942]/10 group-hover:scale-105 transition-transform duration-200">
            <PaperMakerLogo size={40} />
          </div>

          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-[17px] font-extrabold tracking-tight text-[#0F2942] leading-none truncate font-['Plus_Jakarta_Sans',sans-serif]">
              Question Paper Maker
            </h1>
            <span className="text-[11px] font-medium text-slate-500 truncate block mt-1 font-['Hind_Siliguri',sans-serif]">
              {isBn ? 'ডিজিটাল প্রশ্নপত্র ও পরীক্ষা নির্মাতা' : 'Academic Exam & Test Studio'}
            </span>
          </div>
        </div>

        {/* Center: Desktop Navigation Bar */}
        <nav className="hidden lg:flex items-center gap-0.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80">
          {desktopNavItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2942] text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-[#0F2942] hover:bg-white/80'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* New Paper Button */}
          <button
            onClick={onStartNewPaper}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white text-xs font-bold shadow-xs active:scale-95 transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>{isBn ? 'নতুন পেপার' : 'New Paper'}</span>
          </button>

          {/* Cloud Account / Google Sign-In */}
          {user ? (
            <button
              onClick={() => onSelectTab('settings')}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-900 text-xs font-bold transition active:scale-95 cursor-pointer"
              title={user.email || (isBn ? 'ক্লাউড সিঙ্ক চালু' : 'Cloud Sync Active')}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-5 h-5 rounded-full object-cover border border-emerald-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span className="hidden md:inline max-w-[76px] truncate">
                {user.displayName?.split(' ')[0] || (isBn ? 'সিঙ্ক' : 'Synced')}
              </span>
            </button>
          ) : (
            <button
              onClick={() => signInWithGoogle()}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#0F2942]/20 bg-[#0F2942]/5 hover:bg-[#0F2942] hover:text-white text-[#0F2942] text-xs font-bold transition active:scale-95 cursor-pointer"
              title={isBn ? 'Google দিয়ে লগইন করে ক্লাউড সিঙ্ক চালু করুন' : 'Sign in with Google for Cloud Sync'}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isBn ? 'লগইন' : 'Sign In'}</span>
            </button>
          )}

          {/* Language Switcher */}
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-[#0F2942]/30 bg-slate-50 hover:bg-white text-slate-700 text-xs font-bold transition-all duration-150 active:scale-95 cursor-pointer"
            title="Toggle Language"
            aria-label="Toggle Language"
          >
            <Languages className="w-3.5 h-3.5 text-[#0F2942]" />
            <span className="font-semibold">{lang === 'bn' ? 'বাংলা' : 'EN'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
