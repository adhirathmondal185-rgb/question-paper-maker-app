import React, { useState, useEffect, useRef } from 'react';
import { Lang } from './utils/translations';
import {
  Question,
  QuestionPaper,
  SchoolProfile,
  TemplateId,
} from './types/questionPaper';
import {
  getQuestions,
  getSavedPapers,
  getSchoolProfile,
  getAppLanguage,
  getAdMobConfig,
  saveAppLanguage,
  saveBulkQuestions,
  savePaper,
  saveSchoolProfile,
} from './services/storageService';
import { Header } from './components/Header';
import { BottomNav, TabId } from './components/BottomNav';
import { HomeScreen } from './components/HomeScreen';
import { ScanPaperScreen } from './components/ScanPaperScreen';
import { QuestionBankScreen } from './components/QuestionBankScreen';
import { PaperBuilderScreen } from './components/PaperBuilderScreen';
import { SavedPapersScreen } from './components/SavedPapersScreen';
import { TemplatesScreen } from './components/TemplatesScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { RandomPaperModal } from './components/RandomPaperModal';
import { OcrImportModal } from './components/OcrImportModal';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import { HelpModal } from './components/HelpModal';
import { DownloadApkModal } from './components/DownloadApkModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { PaperMakerLogo } from './components/PaperMakerLogo';
import { AdMobInterstitial } from './components/AdMobInterstitial';
import { AdMobRewarded } from './components/AdMobRewarded';
import { DEFAULT_PAPER_SETTINGS } from './data/defaultData';
import { useFirebase } from './contexts/FirebaseContext';
import {
  subscribeToUserCloudData,
  syncPaperToCloud,
  syncQuestionToCloud,
  syncSchoolProfileToCloud,
  saveFcmTokenToCloud,
} from './services/firebaseSyncService';
import { initNativeAndroidShell, isNativeMobile } from './services/nativeBridge';
import { WifiOff, Bell, X, Megaphone } from 'lucide-react';

export const App: React.FC = () => {
  const { user, authReady, globalConfig } = useFirebase();

  // Direct standalone route for Google Play Store Privacy Policy URL (/privacy-policy)
  const isPrivacyPolicyPath =
    typeof window !== 'undefined' &&
    window.location.pathname.replace(/\/+$/, '') === '/privacy-policy';

  // App Language
  const [lang, setLang] = useState<Lang>(getAppLanguage());

  // Navigation Tab
  const [currentTab, setCurrentTab] = useState<TabId>('home');

  // Shared Data State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [savedPapers, setSavedPapers] = useState<QuestionPaper[]>([]);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(getSchoolProfile());

  // Builder Target Paper & Step
  const [activeBuilderPaper, setActiveBuilderPaper] = useState<QuestionPaper | undefined>(undefined);
  const [builderStep, setBuilderStep] = useState<1 | 2 | 3 | 4>(1);

  // Modals State
  const [isRandomModalOpen, setIsRandomModalOpen] = useState(false);
  const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // Native Android / Mobile UX State (Network, Splash, Push Notification Toast)
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showSplash, setShowSplash] = useState<boolean>(isNativeMobile());
  const [pushBanner, setPushBanner] = useState<{ title?: string; body?: string } | null>(null);
  const [pendingFcmToken, setPendingFcmToken] = useState<string | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState<boolean>(false);

  // AdMob Modals State
  const [isInterstitialOpen, setIsInterstitialOpen] = useState(false);
  const [interstitialTitle, setInterstitialTitle] = useState('Paper Saved Successfully!');
  const [interstitialCallback, setInterstitialCallback] = useState<(() => void) | undefined>(undefined);

  const [isRewardedOpen, setIsRewardedOpen] = useState(false);
  const [rewardedFeature, setRewardedFeature] = useState('Bonus Crest Seal Template');
  const [rewardedCallback, setRewardedCallback] = useState<(() => void) | undefined>(undefined);

  // Keep latest state in a ref for Android Hardware Back Button handler
  const navRef = useRef({
    currentTab,
    isRandomModalOpen,
    isOcrModalOpen,
    isTemplateModalOpen,
    isHelpModalOpen,
    isDownloadModalOpen,
    isPrivacyModalOpen,
    isInterstitialOpen,
    isRewardedOpen,
  });

  useEffect(() => {
    navRef.current = {
      currentTab,
      isRandomModalOpen,
      isOcrModalOpen,
      isTemplateModalOpen,
      isHelpModalOpen,
      isDownloadModalOpen,
      isPrivacyModalOpen,
      isInterstitialOpen,
      isRewardedOpen,
    };
  }, [
    currentTab,
    isRandomModalOpen,
    isOcrModalOpen,
    isTemplateModalOpen,
    isHelpModalOpen,
    isDownloadModalOpen,
    isPrivacyModalOpen,
    isInterstitialOpen,
    isRewardedOpen,
  ]);

  // Initialize Native Capacitor Android Shell (Back Button, Network, StatusBar, Splash, Push)
  useEffect(() => {
    const cleanupNative = initNativeAndroidShell({
      onBackButton: () => {
        const s = navRef.current;
        if (s.isPrivacyModalOpen) { setIsPrivacyModalOpen(false); return true; }
        if (s.isHelpModalOpen) { setIsHelpModalOpen(false); return true; }
        if (s.isDownloadModalOpen) { setIsDownloadModalOpen(false); return true; }
        if (s.isTemplateModalOpen) { setIsTemplateModalOpen(false); return true; }
        if (s.isOcrModalOpen) { setIsOcrModalOpen(false); return true; }
        if (s.isRandomModalOpen) { setIsRandomModalOpen(false); return true; }
        if (s.isInterstitialOpen) { setIsInterstitialOpen(false); return true; }
        if (s.isRewardedOpen) { setIsRewardedOpen(false); return true; }
        if (s.currentTab !== 'home') {
          setCurrentTab('home');
          return true;
        }
        return false;
      },
      onNetworkChange: (connected) => {
        setIsOnline(connected);
      },
      onPushToken: (token) => {
        setPendingFcmToken(token);
      },
      onPushNotification: (notification) => {
        setPushBanner(notification);
        setTimeout(() => setPushBanner(null), 6000);
      },
    });

    const splashTimer = setTimeout(() => setShowSplash(false), 450);
    return () => {
      cleanupNative();
      clearTimeout(splashTimer);
    };
  }, []);

  // Save Android FCM push token once user signs in
  useEffect(() => {
    if (pendingFcmToken && user && user.emailVerified) {
      saveFcmTokenToCloud(user.uid, user.email || '', pendingFcmToken).catch(() => {});
    }
  }, [pendingFcmToken, user]);

  // Real-time Cross-Platform Cloud Firestore Sync (Web <-> Android)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const unsubscribe = subscribeToUserCloudData(user.uid, {
      onPapers: (cloudPapers) => {
        if (cloudPapers.length === 0) return;
        const localPapers = getSavedPapers();
        const mergedMap = new Map<string, QuestionPaper>();
        localPapers.forEach((p) => mergedMap.set(p.id, p));
        cloudPapers.forEach((cp) => {
          const existing = mergedMap.get(cp.id);
          if (!existing || (cp.updatedAt || 0) >= (existing.updatedAt || 0)) {
            mergedMap.set(cp.id, cp);
          }
        });
        const mergedList = Array.from(mergedMap.values()).sort(
          (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
        );
        try {
          localStorage.setItem('qpm_saved_papers_v1', JSON.stringify(mergedList));
        } catch {}
        setSavedPapers(mergedList);
      },
      onQuestions: (cloudQuestions) => {
        if (cloudQuestions.length === 0) return;
        const localQs = getQuestions();
        const mergedMap = new Map<string, Question>();
        localQs.forEach((q) => mergedMap.set(q.id, q));
        cloudQuestions.forEach((cq) => mergedMap.set(cq.id, cq));
        const mergedQs = Array.from(mergedMap.values());
        try {
          localStorage.setItem('qpm_questions_v1', JSON.stringify(mergedQs));
        } catch {}
        setQuestions(mergedQs);
      },
      onSchoolProfile: (cloudProfile) => {
        const current = getSchoolProfile();
        const merged: SchoolProfile = {
          ...current,
          ...(cloudProfile.schoolName ? { schoolName: cloudProfile.schoolName } : {}),
          ...(cloudProfile.subHeading ? { subHeading: cloudProfile.subHeading } : {}),
          ...(cloudProfile.address ? { address: cloudProfile.address } : {}),
          ...(cloudProfile.phone ? { phone: cloudProfile.phone } : {}),
          ...(cloudProfile.teacherName ? { teacherName: cloudProfile.teacherName } : {}),
          ...(cloudProfile.headerFormat ? { headerFormat: cloudProfile.headerFormat } : {}),
          ...(cloudProfile.bannerColorMode ? { bannerColorMode: cloudProfile.bannerColorMode } : {}),
          ...(cloudProfile.logoBase64 ? { logoBase64: cloudProfile.logoBase64 } : {}),
        };
        saveSchoolProfile(merged);
        setSchoolProfile(merged);
      },
    });

    return unsubscribe;
  }, [authReady, user]);

  // Load initial local data & ad network scripts (preserved unchanged)
  useEffect(() => {
    setQuestions(getQuestions());
    setSavedPapers(getSavedPapers());
    setSchoolProfile(getSchoolProfile());

    // Initialize Google AdSense for web if publisher ID is configured
    try {
      const config = getAdMobConfig();
      if (config.adSensePublisherId && !config.testMode) {
        const pubId = config.adSensePublisherId.trim();
        if (/^ca-pub-\d+$/.test(pubId)) {
          const existing = document.querySelector(`script[src*="${pubId}"]`);
          if (!existing) {
            const script = document.createElement('script');
            script.async = true;
            script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pubId}`;
            script.crossOrigin = 'anonymous';
            document.head.appendChild(script);
          }
        }
      }
      // Initialize Adsterra Social Bar script globally so push ads run across screens
      if (!document.querySelector('script[src*="1d124c2691b2045766e2c6b237e82ca5"]')) {
        const socialScript = document.createElement('script');
        socialScript.type = 'text/javascript';
        socialScript.src = 'https://bauval.org/22/1d124c2691b2045766e2c6b237e82ca5';
        socialScript.async = true;
        document.head.appendChild(socialScript);
      }

      // Initialize Custom Ad Network Script (Adsterra Banner / Monetag)
      if (!config.testMode && config.customBannerHtml) {
        const srcMatch = config.customBannerHtml.match(/src=["']([^"']+)["']/i);
        if (srcMatch && srcMatch[1]) {
          let src = srcMatch[1];
          if (src.startsWith('//')) src = 'https:' + src;
          if (!document.querySelector(`script[src="${src}"]`)) {
            const script = document.createElement('script');
            script.type = 'text/javascript';
            script.src = src;
            script.async = true;
            document.head.appendChild(script);
          }
        }
      }
    } catch (e) {
      console.warn('Ad network init error:', e);
    }
  }, []);

  // Helper to sync paper cleanly in background when signed in
  const pushPaperToCloudIfSignedIn = (paper: QuestionPaper) => {
    if (user && user.emailVerified && isOnline) {
      syncPaperToCloud(user.uid, paper).catch(() => {});
    }
  };

  const pushQuestionsToCloudIfSignedIn = (qs: Question[]) => {
    if (user && user.emailVerified && isOnline) {
      qs.slice(0, 25).forEach((q) => {
        syncQuestionToCloud(user.uid, q).catch(() => {});
      });
    }
  };

  const handleProfileUpdated = (updated: SchoolProfile) => {
    setSchoolProfile(updated);
    if (user && user.emailVerified && isOnline) {
      syncSchoolProfileToCloud(user.uid, user.email || '', updated).catch(() => {});
    }
  };

  const handleToggleLang = () => {
    const nextLang = lang === 'bn' ? 'en' : 'bn';
    setLang(nextLang);
    saveAppLanguage(nextLang);
  };

  const handleNavigateToBuilder = (paperId?: string, step: 1 | 2 | 3 | 4 = 2) => {
    const freshPapers = getSavedPapers();
    setSavedPapers(freshPapers);
    if (paperId) {
      const target = freshPapers.find((p) => p.id === paperId);
      setActiveBuilderPaper(target);
      setBuilderStep(step);
    } else {
      setActiveBuilderPaper(undefined);
      setBuilderStep(1);
    }
    setCurrentTab('builder');
  };

  const handlePaperSaved = (savedPaper: QuestionPaper) => {
    setSavedPapers(getSavedPapers());
    setActiveBuilderPaper((prev) => (prev?.id === savedPaper.id ? prev : savedPaper));
    pushPaperToCloudIfSignedIn(savedPaper);
  };

  // Called when ScanPaperScreen completes: saves paper & questions, and opens Builder!
  const handleScanPaperReady = (newPaper: QuestionPaper) => {
    const extractedQuestions = Object.values(newPaper.questionsMap || {});
    if (extractedQuestions.length > 0) {
      const updatedQs = saveBulkQuestions(extractedQuestions);
      setQuestions(updatedQs);
      pushQuestionsToCloudIfSignedIn(extractedQuestions);
    }
    const updatedPapers = savePaper(newPaper);
    setSavedPapers(updatedPapers);
    setSchoolProfile(getSchoolProfile());
    pushPaperToCloudIfSignedIn(newPaper);
    setActiveBuilderPaper(newPaper);
    setBuilderStep(4);
    setCurrentTab('builder');
  };

  // Called when user picks a template from TemplatesScreen
  const handleStartWithTemplate = (templateId: TemplateId) => {
    if (activeBuilderPaper) {
      const updated: QuestionPaper = {
        ...activeBuilderPaper,
        templateId,
        updatedAt: Date.now(),
      };
      savePaper(updated);
      setSavedPapers(getSavedPapers());
      pushPaperToCloudIfSignedIn(updated);
      setActiveBuilderPaper(updated);
      setBuilderStep(4);
      setCurrentTab('builder');
      return;
    }

    const newPaper: QuestionPaper = {
      id: `paper-${Date.now()}`,
      title: `${lang === 'bn' ? 'মডেল টেস্ট পেপার' : 'Model Test Paper'}`,
      examName: lang === 'bn' ? 'বার্ষিক মূল্যায়ন পরীক্ষা ২০২৬' : 'Annual Examination 2026',
      classLevel: 'Class 10',
      subject: 'Mathematics',
      fullMarks: 50,
      examDate: new Date().toLocaleDateString(lang === 'bn' ? 'bn-IN' : 'en-US'),
      duration: lang === 'bn' ? '২ ঘণ্টা ৩০ মিনিট' : '2.5 Hours',
      instructions: [
        lang === 'bn' ? 'সকল প্রশ্নের উত্তর দেওয়া আবশ্যক।' : 'Answer all questions according to directions.',
        lang === 'bn' ? 'ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান নির্দেশ করে।' : 'Figures in the margin indicate full marks.',
      ],
      schoolProfile,
      sections: [
        {
          id: `sec-${Date.now()}-1`,
          title: lang === 'bn' ? 'ক-বিভাগ: বহুনির্বাচনি প্রশ্ন' : 'Section A: Multiple Choice Questions',
          instructions: '',
          questionIds: [],
        },
        {
          id: `sec-${Date.now()}-2`,
          title: lang === 'bn' ? 'খ-বিভাগ: সংক্ষিপ্ত প্রশ্ন' : 'Section B: Short Questions',
          instructions: '',
          questionIds: [],
        },
      ],
      questionsMap: {},
      settings: {
        ...DEFAULT_PAPER_SETTINGS,
        language: lang,
        fontFamily: lang === 'bn' ? 'hind' : 'inter',
      },
      templateId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    savePaper(newPaper);
    setSavedPapers(getSavedPapers());
    pushPaperToCloudIfSignedIn(newPaper);
    setActiveBuilderPaper(newPaper);
    setBuilderStep(1);
    setCurrentTab('builder');
  };

  const handleSaveOcrQuestions = (newQuestions: Question[]) => {
    const updated = saveBulkQuestions(newQuestions);
    setQuestions(updated);
    pushQuestionsToCloudIfSignedIn(newQuestions);
  };

  const handleCreatePaperFromOcr = (newPaper: QuestionPaper) => {
    const extractedQuestions = Object.values(newPaper.questionsMap || {});
    if (extractedQuestions.length > 0) {
      const updatedQs = saveBulkQuestions(extractedQuestions);
      setQuestions(updatedQs);
      pushQuestionsToCloudIfSignedIn(extractedQuestions);
    }
    const updatedPapers = savePaper(newPaper);
    setSavedPapers(updatedPapers);
    setSchoolProfile(getSchoolProfile());
    pushPaperToCloudIfSignedIn(newPaper);
    setActiveBuilderPaper(newPaper);
    setBuilderStep(4);
    setCurrentTab('builder');
  };

  const handleInsertOcrIntoActivePaper = (scannedQuestions: Question[]) => {
    const freshPapers = getSavedPapers();
    const currentPaper =
      (activeBuilderPaper && freshPapers.find((p) => p.id === activeBuilderPaper.id)) ||
      activeBuilderPaper;

    if (!currentPaper) {
      handleCreatePaperFromOcr({
        id: `paper-${Date.now()}`,
        title: `${scannedQuestions[0]?.classLevel || 'Class 10'} - Scanned Paper`,
        examName: lang === 'bn' ? 'স্ক্যানকৃত মূল্যায়ন পরীক্ষা' : 'Scanned Exam Paper',
        classLevel: scannedQuestions[0]?.classLevel || 'Class 10',
        subject: scannedQuestions[0]?.subject || 'General',
        fullMarks: scannedQuestions.reduce((sum, q) => sum + (q.marks || 1), 0) || 50,
        examDate: new Date().toLocaleDateString(),
        duration: lang === 'bn' ? '২ ঘণ্টা ৩০ মিনিট' : '2.5 Hours',
        instructions: ['সকল প্রশ্নের উত্তর দিন।', 'ডান পাশের সংখ্যা পূর্ণমান নির্দেশ করে।'],
        schoolProfile,
        sections: [
          {
            id: `sec-${Date.now()}`,
            title: lang === 'bn' ? 'ক-বিভাগ: প্রশ্নাবলী' : 'Section A: Questions',
            instructions: '',
            questionIds: scannedQuestions.map((q) => q.id),
          },
        ],
        questionsMap: scannedQuestions.reduce((acc, q) => ({ ...acc, [q.id]: q }), {}),
        settings: {
          ...DEFAULT_PAPER_SETTINGS,
          language: lang,
          fontFamily: lang === 'bn' ? 'hind' : 'inter',
        },
        templateId: 'classic',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      return;
    }

    const updatedMap = { ...currentPaper.questionsMap };
    scannedQuestions.forEach((q) => {
      updatedMap[q.id] = q;
    });

    const updatedSections = [...currentPaper.sections];
    if (updatedSections.length === 0) {
      updatedSections.push({
        id: `sec-${Date.now()}`,
        title: lang === 'bn' ? 'ক-বিভাগ' : 'Section A',
        questionIds: scannedQuestions.map((q) => q.id),
      });
    } else {
      const firstSec = { ...updatedSections[0] };
      firstSec.questionIds = [...firstSec.questionIds, ...scannedQuestions.map((q) => q.id)];
      updatedSections[0] = firstSec;
    }

    const updatedPaper: QuestionPaper = {
      ...currentPaper,
      questionsMap: updatedMap,
      sections: updatedSections,
      updatedAt: Date.now(),
    };

    const updatedPapers = savePaper(updatedPaper);
    setSavedPapers(updatedPapers);
    pushPaperToCloudIfSignedIn(updatedPaper);
    setActiveBuilderPaper(updatedPaper);
    setBuilderStep(2);
    setCurrentTab('builder');
  };

  const handleRandomPaperCreated = (newPaper: QuestionPaper) => {
    savePaper(newPaper);
    setSavedPapers(getSavedPapers());
    pushPaperToCloudIfSignedIn(newPaper);
    setActiveBuilderPaper(newPaper);
    setBuilderStep(2);
    setCurrentTab('builder');
  };

  const handleTriggerInterstitial = (title: string, callback?: () => void) => {
    setInterstitialTitle(title);
    setInterstitialCallback(() => callback);
    setIsInterstitialOpen(true);
  };

  const handleTriggerRewarded = (feature: string, callback?: () => void) => {
    setRewardedFeature(feature);
    setRewardedCallback(() => callback);
    setIsRewardedOpen(true);
  };

  if (isPrivacyPolicyPath) {
    return <PrivacyPolicyModal isOpen={true} lang={lang} standalone={true} />;
  }

  const activeNotice =
    !dismissedNotice &&
    (lang === 'bn' ? globalConfig?.announcementBn : globalConfig?.announcementEn);

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col font-['Hind_Siliguri',sans-serif] selection:bg-[#0F2942] selection:text-white">
      {/* Native Android / Standalone Branded Launch Splash Overlay */}
      {showSplash && (
        <div className="fixed inset-0 z-[100] bg-gradient-to-br from-[#0B1F33] via-[#0F2942] to-[#1A4269] flex flex-col items-center justify-center text-white transition-opacity duration-300 no-print">
          <div className="w-20 h-20 rounded-2xl shadow-2xl ring-2 ring-amber-400/40 overflow-hidden mb-4">
            <PaperMakerLogo size={80} />
          </div>
          <h1 className="text-xl font-black tracking-tight font-['Plus_Jakarta_Sans',sans-serif]">
            Question Paper Maker
          </h1>
          <p className="text-xs text-amber-300 mt-1 font-semibold">
            {lang === 'bn' ? 'ডিজিটাল প্রশ্নপত্র ও পরীক্ষা নির্মাতা' : 'Academic Exam & Test Studio'}
          </p>
        </div>
      )}

      {/* Top App Bar */}
      <Header
        lang={lang}
        onToggleLang={handleToggleLang}
        profile={schoolProfile}
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onStartNewPaper={() => handleNavigateToBuilder(undefined, 1)}
      />

      {/* Offline Network Notice Banner */}
      {!isOnline && (
        <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 no-print shadow-xs">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'bn'
              ? 'ইন্টারনেট সংযোগ নেই — আপনি অফলাইনেও প্রশ্নপত্র সম্পাদনা ও সেভ করতে পারবেন; সংযোগ ফিরলে ক্লাউডে সিঙ্ক হবে।'
              : 'No internet connection — You can still edit & save offline; changes will sync when back online.'}
          </span>
        </div>
      )}

      {/* Admin Broadcast Global Announcement Banner */}
      {activeNotice && (
        <div className="bg-[#0F2942] text-amber-100 px-4 py-2 text-xs font-semibold flex items-center justify-between gap-2 no-print border-b border-amber-400/20">
          <div className="flex items-center gap-2 max-w-6xl mx-auto">
            <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{activeNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedNotice(true)}
            className="p-1 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Incoming Android Push Notification Toast */}
      {pushBanner && (
        <div className="fixed top-20 right-3 left-3 sm:left-auto sm:w-80 z-50 bg-[#0F2942] text-white p-3.5 rounded-2xl shadow-xl border border-amber-400/40 flex items-start gap-2.5 no-print">
          <Bell className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            {pushBanner.title && <p className="text-xs font-extrabold">{pushBanner.title}</p>}
            {pushBanner.body && <p className="text-[11px] text-slate-200 mt-0.5">{pushBanner.body}</p>}
          </div>
          <button
            type="button"
            onClick={() => setPushBanner(null)}
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Screen Content */}
      <main className="flex-1 w-full">
        {currentTab === 'home' && (
          <HomeScreen
            lang={lang}
            totalQuestions={questions.length}
            savedPapers={savedPapers}
            schoolProfile={schoolProfile}
            onNavigateToBuilder={handleNavigateToBuilder}
            onOpenScanScreen={() => setCurrentTab('scan')}
            onOpenQuestionBank={() => setCurrentTab('bank')}
            onOpenRandomModal={() => setIsRandomModalOpen(true)}
            onOpenTemplatesModal={() => setCurrentTab('templates')}
            onOpenSavedPapers={() => setCurrentTab('papers')}
            onOpenProfile={() => setCurrentTab('school')}
            onExportPdf={(paper) => handleNavigateToBuilder(paper.id, 4)}
          />
        )}

        {currentTab === 'scan' && (
          <ScanPaperScreen
            lang={lang}
            onPaperReady={handleScanPaperReady}
            onCancel={() => setCurrentTab('home')}
            onSkipToScratch={() => handleNavigateToBuilder(undefined, 1)}
          />
        )}

        {currentTab === 'builder' && (
          <PaperBuilderScreen
            key={activeBuilderPaper ? activeBuilderPaper.id : 'new-paper'}
            initialPaper={activeBuilderPaper}
            initialStep={builderStep}
            questionBank={questions}
            onPaperSaved={handlePaperSaved}
            lang={lang}
            onOpenTemplatesModal={() => setIsTemplateModalOpen(true)}
            onOpenOcrModal={() => setIsOcrModalOpen(true)}
            onRequestInterstitial={handleTriggerInterstitial}
            onRequestRewarded={handleTriggerRewarded}
          />
        )}

        {currentTab === 'papers' && (
          <SavedPapersScreen
            papers={savedPapers}
            onPapersUpdated={(updated) => setSavedPapers(updated)}
            onEditPaper={(id) => handleNavigateToBuilder(id, 2)}
            lang={lang}
          />
        )}

        {currentTab === 'templates' && (
          <TemplatesScreen
            lang={lang}
            onSelectTemplate={(tplId) => {
              if (activeBuilderPaper) {
                setActiveBuilderPaper({ ...activeBuilderPaper, templateId: tplId });
              }
            }}
            onStartWithTemplate={handleStartWithTemplate}
          />
        )}

        {currentTab === 'school' && (
          <SettingsScreen
            profile={schoolProfile}
            onProfileUpdated={handleProfileUpdated}
            lang={lang}
            onToggleLang={handleToggleLang}
            onOpenHelp={() => setIsHelpModalOpen(true)}
            onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
            onRequestRewarded={handleTriggerRewarded}
          />
        )}

        {currentTab === 'bank' && (
          <QuestionBankScreen
            questions={questions}
            onQuestionsUpdated={(updated) => setQuestions(updated)}
            lang={lang}
            onOpenOcrModal={() => setIsOcrModalOpen(true)}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsScreen
            profile={schoolProfile}
            onProfileUpdated={handleProfileUpdated}
            lang={lang}
            onToggleLang={handleToggleLang}
            onOpenHelp={() => setIsHelpModalOpen(true)}
            onOpenPrivacyPolicy={() => setIsPrivacyModalOpen(true)}
            onRequestRewarded={handleTriggerRewarded}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        lang={lang}
      />

      {/* Modals & Dialogs */}
      <RandomPaperModal
        isOpen={isRandomModalOpen}
        onClose={() => setIsRandomModalOpen(false)}
        allQuestions={questions}
        onPaperCreated={handleRandomPaperCreated}
        lang={lang}
      />

      <OcrImportModal
        isOpen={isOcrModalOpen}
        onClose={() => setIsOcrModalOpen(false)}
        onSaveQuestions={handleSaveOcrQuestions}
        onCreatePaperFromOcr={handleCreatePaperFromOcr}
        onInsertIntoActivePaper={handleInsertOcrIntoActivePaper}
        isBuildingPaper={currentTab === 'builder'}
        activeClassLevel={activeBuilderPaper?.classLevel || 'Class 10'}
        activeSubject={activeBuilderPaper?.subject || 'Mathematics'}
        lang={lang}
      />

      <TemplateGalleryModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        selectedTemplate={activeBuilderPaper?.templateId || 'classic'}
        onSelectTemplate={(tplId: TemplateId) => {
          if (activeBuilderPaper) {
            setActiveBuilderPaper({ ...activeBuilderPaper, templateId: tplId });
          }
        }}
        lang={lang}
      />

      <HelpModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
        lang={lang}
      />

      <DownloadApkModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        language={lang}
      />

      <PrivacyPolicyModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        lang={lang}
      />

      {/* Google AdMob Simulated Natural Break Interstitial */}
      <AdMobInterstitial
        isOpen={isInterstitialOpen}
        onClose={() => setIsInterstitialOpen(false)}
        onAdFinished={interstitialCallback}
        actionTitle={interstitialTitle}
      />

      {/* Google AdMob Simulated Rewarded Ad */}
      <AdMobRewarded
        isOpen={isRewardedOpen}
        onClose={() => setIsRewardedOpen(false)}
        rewardTitle={rewardedFeature}
        onRewardGranted={() => {
          if (rewardedCallback) rewardedCallback();
        }}
      />
    </div>
  );
};

export default App;
