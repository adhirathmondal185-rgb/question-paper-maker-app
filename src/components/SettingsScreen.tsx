import React, { useState, useRef } from 'react';
import { Lang, t } from '../utils/translations';
import { SchoolProfile, AdMobConfig } from '../types/questionPaper';
import {
  saveSchoolProfile,
  getAdMobConfig,
  saveAdMobConfig,
  exportAllDataAsJson,
  importAllDataFromJson,
  resetQuestionBank,
  getAdminPin,
  saveAdminPin,
  verifyAdminPin,
  isAdminSessionActive,
  setAdminSessionActive,
} from '../services/storageService';
import { DEFAULT_ACADEMIC_LOGO } from '../data/defaultData';
import { DownloadApkModal } from './DownloadApkModal';
import { CloudSyncCard } from './CloudSyncCard';
import { useFirebase } from '../contexts/FirebaseContext';
import { uploadFileToFirebaseStorage } from '../services/firebaseSyncService';
import {
  School,
  GraduationCap,
  Upload,
  Phone,
  MapPin,
  User,
  Shield,
  DollarSign,
  Download,
  RotateCcw,
  Languages,
  CheckCircle2,
  FileCode,
  HelpCircle,
  Award,
  ScanLine,
  X,
  Lock,
  Unlock,
  Key,
  Eye,
  EyeOff,
  ShieldCheck,
  Smartphone,
  Globe,
  TrendingUp,
  LogOut,
  AlertCircle,
} from 'lucide-react';

interface SettingsScreenProps {
  profile: SchoolProfile;
  onProfileUpdated: (profile: SchoolProfile) => void;
  lang: Lang;
  onToggleLang: () => void;
  onOpenHelp: () => void;
  onOpenPrivacyPolicy?: () => void;
  onRequestRewarded?: (feature: string, callback?: () => void) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  onProfileUpdated,
  lang,
  onToggleLang,
  onOpenHelp,
  onOpenPrivacyPolicy,
  onRequestRewarded,
}) => {
  const strings = t[lang];
  const isBn = lang === 'bn';
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { user } = useFirebase();

  // Profile Form
  const [schoolName, setSchoolName] = useState(profile.schoolName || '');
  const [subHeading, setSubHeading] = useState(profile.subHeading || '');
  const [address, setAddress] = useState(profile.address || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [teacherName, setTeacherName] = useState(profile.teacherName || '');
  const [logoBase64, setLogoBase64] = useState<string | undefined>(profile.logoBase64);
  const [profileSaved, setProfileSaved] = useState(false);

  // AdMob Form & Monetization
  const [admob, setAdmob] = useState<AdMobConfig>(getAdMobConfig());
  const [adSaved, setAdSaved] = useState(false);

  // Admin Authentication State
  const [isAdmin, setIsAdmin] = useState<boolean>(isAdminSessionActive());
  const [showAdminAuthModal, setShowAdminAuthModal] = useState<boolean>(false);
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [showPinPassword, setShowPinPassword] = useState<boolean>(false);

  // Admin PIN Change State
  const [newPin, setNewPin] = useState<string>('');
  const [pinChangeMsg, setPinChangeMsg] = useState<string>('');
  const [showEarningGuide, setShowEarningGuide] = useState<boolean>(true);
  const [showApkModal, setShowApkModal] = useState<boolean>(false);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPin(enteredPin)) {
      setIsAdmin(true);
      setAdminSessionActive(true);
      setShowAdminAuthModal(false);
      setEnteredPin('');
      setPinError('');
    } else {
      setPinError(
        isBn
          ? 'ভুল পিন! সঠিক অ্যাডমিন পিন প্রদান করুন (ডিফল্ট: 1234)'
          : 'Incorrect PIN! Try again (Default: 1234)'
      );
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setAdminSessionActive(false);
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPin || newPin.trim().length < 4) {
      setPinChangeMsg(
        isBn ? 'গোপন পিন অন্তত ৪ সংখ্যার হতে হবে' : 'PIN must be at least 4 digits'
      );
      return;
    }
    const success = saveAdminPin(newPin.trim());
    if (success) {
      setPinChangeMsg(
        isBn ? 'গোপন পিন সফলভাবে পরিবর্তন হয়েছে!' : 'Secret Admin PIN updated successfully!'
      );
      setNewPin('');
      setTimeout(() => setPinChangeMsg(''), 4000);
    }
  };

  // Handle Logo Upload (uploads to Firebase Storage when signed in, with instant local fallback)
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (user && user.emailVerified) {
      try {
        const downloadUrl = await uploadFileToFirebaseStorage(user.uid, 'logos', file, file.name);
        setLogoBase64(downloadUrl);
        return;
      } catch (err) {
        console.warn('Firebase Storage logo upload fallback to local base64:', err);
      }
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: SchoolProfile = {
      ...profile,
      schoolName: schoolName.trim(),
      subHeading: subHeading.trim(),
      address: address.trim(),
      phone: phone.trim(),
      teacherName: teacherName.trim(),
      logoBase64,
    };
    saveSchoolProfile(updated);
    onProfileUpdated(updated);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleClearProfile = () => {
    setSchoolName('');
    setSubHeading('');
    setAddress('');
    setPhone('');
    setTeacherName('');
    setLogoBase64('');
    const emptyProfile: SchoolProfile = {
      ...profile,
      schoolName: '',
      subHeading: '',
      address: '',
      phone: '',
      teacherName: '',
      logoBase64: '',
    };
    saveSchoolProfile(emptyProfile);
    onProfileUpdated(emptyProfile);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const normalizeAdId = (id: string) => {
    let trimmed = id.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('-app-pub-')) {
      trimmed = `ca${trimmed}`;
    } else if (trimmed.startsWith('app-pub-')) {
      trimmed = `ca-${trimmed}`;
    } else if (trimmed.startsWith('pub-') && trimmed.includes('/')) {
      trimmed = `ca-app-${trimmed}`;
    } else if (!trimmed.startsWith('ca-app-pub-') && /^\d+\/\d+$/.test(trimmed)) {
      trimmed = `ca-app-pub-${trimmed}`;
    }
    return trimmed;
  };

  const normalizeAppId = (id: string) => {
    let trimmed = id.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('-app-pub-')) {
      trimmed = `ca${trimmed}`;
    } else if (trimmed.startsWith('app-pub-')) {
      trimmed = `ca-${trimmed}`;
    } else if (trimmed.startsWith('pub-') && trimmed.includes('~')) {
      trimmed = `ca-app-${trimmed}`;
    }
    return trimmed;
  };

  const normalizeAdSensePubId = (id: string) => {
    let trimmed = id.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('pub-')) {
      trimmed = `ca-${trimmed}`;
    }
    return trimmed;
  };

  const cleanCustomBanner = (code: string) => {
    let trimmed = code.trim();
    // remove stray leading closing tag if pasted like </script> ...
    if (trimmed.startsWith('</script>')) {
      trimmed = trimmed.replace(/^<\/script>\s*/i, '');
    }
    return trimmed;
  };

  const handleSaveAdmob = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCustom = cleanCustomBanner(admob.customBannerHtml || '');
    const cleanedConfig: AdMobConfig = {
      ...admob,
      appId: normalizeAppId(admob.appId),
      bannerId: normalizeAdId(admob.bannerId),
      interstitialId: normalizeAdId(admob.interstitialId),
      rewardedId: normalizeAdId(admob.rewardedId),
      adSensePublisherId: normalizeAdSensePubId(admob.adSensePublisherId || ''),
      adSenseSlotId: admob.adSenseSlotId?.trim() || '',
      customBannerHtml: cleanedCustom,
    };
    setAdmob(cleanedConfig);
    saveAdMobConfig(cleanedConfig);

    // If Google AdSense Publisher ID is configured in Live mode, dynamically attach script
    if (cleanedConfig.adSensePublisherId && !cleanedConfig.testMode) {
      const pubId = cleanedConfig.adSensePublisherId.trim();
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

    // If Custom Ad Network script (Adsterra / Monetag) is configured in Live mode, dynamically attach script
    if (cleanedCustom && !cleanedConfig.testMode) {
      const srcMatch = cleanedCustom.match(/src=["']([^"']+)["']/i);
      if (srcMatch && srcMatch[1]) {
        const src = srcMatch[1];
        if (!document.querySelector(`script[src="${src}"]`)) {
          const script = document.createElement('script');
          script.type = 'text/javascript';
          script.src = src;
          script.async = true;
          document.head.appendChild(script);
        }
      }
    }

    setAdSaved(true);
    setTimeout(() => setAdSaved(false), 3000);
  };

  // Data Export / Import
  const handleExportData = () => {
    const jsonStr = exportAllDataAsJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `QuestionPaperMaker_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importAllDataFromJson(reader.result as string);
      alert(res.message);
      if (res.success) {
        window.location.reload();
      }
    };
    reader.readAsText(file);
  };

  const handleResetBank = () => {
    if (confirm(strings.confirmResetBank)) {
      resetQuestionBank();
      alert('Question Bank reset to default questions successfully.');
      window.location.reload();
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-28 text-xs">
      {/* Top Title */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight font-['Plus_Jakarta_Sans',sans-serif]">
            {strings.settings}
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5 font-['Hind_Siliguri',sans-serif]">
            {isBn ? 'প্রতিষ্ঠান প্রোফাইল, ভাষা ও ব্যাকআপ' : 'Institute Profile, Language & Backups'}
          </p>
        </div>
        <button
          onClick={onOpenHelp}
          className="flex items-center gap-1.5 text-blue-600 font-bold px-3 py-1.5 bg-blue-50/80 rounded-xl hover:bg-blue-100/80 transition active:scale-95 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
          <span>{strings.help}</span>
        </button>
      </div>

      {/* 0. Firebase Cloud Account & Cross-Platform Sync Card */}
      <CloudSyncCard
        lang={lang}
        onOpenPrivacyPolicy={() => {
          if (onOpenPrivacyPolicy) onOpenPrivacyPolicy();
        }}
      />

      {/* 1. School / Institute Profile Section */}
      <form
        onSubmit={handleSaveProfile}
        className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2">
            <School className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-sm">
              {strings.schoolProfile}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearProfile}
              className="text-xs text-rose-600 font-semibold hover:underline bg-rose-50 px-2 py-0.5 rounded-md"
            >
              {isBn ? 'সব মুছুন (খালি করুন)' : 'Clear All'}
            </button>
            {profileSaved && (
              <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Saved!
              </span>
            )}
          </div>
        </div>

        {/* Auto detection guidance notice */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 flex items-start gap-2.5">
          <ScanLine className="w-4 h-4 text-[#0F2942] shrink-0 mt-0.5" />
          <span>
            {isBn
              ? 'কোনো কিছু ফিক্সড রাখতে না চাইলে খালি রাখুন। প্রশ্নপত্রের ছবি স্ক্যান করার সময় স্কুলের নাম, ঠিকানা, মোবাইল নম্বর ইত্যাদি ছবির ওপর থেকেই স্বয়ংক্রিয়ভাবে শনাক্ত হয়ে যথাস্থানে বসে যাবে।'
              : 'Leave fields blank if you prefer automatic detection. School name, address, and contact details will be automatically read from your scanned photos.'}
          </span>
        </div>

        {/* Logo Picker */}
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 p-1 flex items-center justify-center shrink-0 overflow-hidden relative">
            {logoBase64 ? (
              <>
                <img
                  src={logoBase64}
                  alt="Institute Crest"
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setLogoBase64('')}
                  className="absolute top-0.5 right-0.5 bg-rose-600 text-white rounded-full p-0.5 shadow-xs"
                  title="Remove logo"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </>
            ) : (
              <GraduationCap className="w-7 h-7 text-slate-400" />
            )}
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold flex items-center gap-1.5 text-xs"
            >
              <Upload className="w-3 h-3 text-slate-600" />
              <span>{strings.uploadLogo}</span>
            </button>
            <p className="text-[10px] text-slate-600">
              Appears on question paper headers (PNG, JPG, SVG)
            </p>
            <input
              type="file"
              ref={logoInputRef}
              onChange={handleLogoUpload}
              accept="image/*"
              className="hidden"
            />
          </div>
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            {strings.schoolName} <span className="text-xs font-normal text-slate-500">({isBn ? 'ঐচ্ছিক - ছবি থেকে স্বয়ংক্রিয়' : 'Optional - Auto from photo'})</span>
          </label>
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
            placeholder={isBn ? 'স্কুল/প্রতিষ্ঠানের নাম (খালি রাখলে ছবি থেকে বসবে)' : 'Institute name (auto from photo if blank)'}
          />
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            {strings.subHeading}
          </label>
          <input
            type="text"
            value={subHeading}
            onChange={(e) => setSubHeading(e.target.value)}
            className="w-full p-2 border border-slate-200 rounded-lg"
            placeholder="e.g. Established 1995 • Govt. Reg: 10429"
          />
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            {strings.address}
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full p-2 border border-slate-200 rounded-lg"
            placeholder="e.g. Mirpur, Dhaka-1216"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              {strings.phone}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg"
              placeholder="+880 1712-345678"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              {strings.teacherName}
            </label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg"
              placeholder="e.g. Md. Rafiqul Islam"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition"
        >
          {strings.saveProfile}
        </button>
      </form>

      {/* 2. 👑 ADMIN PANEL: Google AdMob & Monetization (Only visible when Admin is logged in) */}
      {isAdmin && (
        <div className="p-5 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white rounded-3xl border-2 border-emerald-500/80 shadow-xl space-y-4 animate-fade-in">
          {/* Admin Header with Logout */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-900 flex items-center justify-center font-bold shadow-xs">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                  <span>{isBn ? 'অ্যাডমিন কনসোল: বিজ্ঞাপন ও ইনকাম' : 'Admin Console: Ads & Revenue'}</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-1.5 py-0.5 rounded border border-emerald-500/40">
                    ADMIN ACTIVE
                  </span>
                </h3>
                <p className="text-[10px] text-slate-400">
                  {isBn
                    ? '🔒 এই অংশটি সাধারণ পাবলিক দেখতে পারে না। শুধু অ্যাডমিন দেখতে ও এডিট করতে পারেন।'
                    : '🔒 Hidden from public users. Only administrator can view and edit.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="shrink-0 px-2.5 py-1.5 bg-slate-800 hover:bg-rose-900/80 text-rose-300 hover:text-white rounded-xl text-[11px] font-semibold flex items-center gap-1 transition border border-slate-700 hover:border-rose-700 shadow-xs"
              title={isBn ? 'লক করুন ও বের হন' : 'Lock & Logout'}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isBn ? 'লক করুন' : 'Lock'}</span>
            </button>
          </div>

          {/* Quick Monetization & Earnings Tracker */}
          <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-800/90 border border-slate-700/80 text-xs">
            <div>
              <div className="text-[10px] text-slate-400">{isBn ? 'বিজ্ঞাপন স্ট্যাটাস' : 'Ad Status'}</div>
              <div className="font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>
                  {admob.bannerEnabled || admob.interstitialEnabled
                    ? isBn
                      ? 'চালু আছে (Active)'
                      : 'Active'
                    : isBn
                    ? 'বন্ধ'
                    : 'Disabled'}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {admob.testMode
                  ? isBn
                    ? '🧪 টেস্ট মোড (Test Mode)'
                    : 'Test Mode'
                  : isBn
                  ? '💰 লাইভ ইনকাম মোড (Live Earnings)'
                  : 'Live Earning'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">
                {isBn ? 'মোট ইমপ্রেশন ও সম্ভাব্য আয়' : 'Impressions & Est. Revenue'}
              </div>
              <div className="font-bold text-amber-300 text-sm mt-0.5">
                {admob.impressionsCount || 0}{' '}
                <span className="text-[10px] text-slate-400 font-normal">
                  {isBn ? 'বার প্রদর্শিত' : 'views'}
                </span>
              </div>
              <div className="text-[10px] text-emerald-300 mt-0.5 font-mono">
                ≈ ৳ {((admob.impressionsCount || 0) * 0.25).toFixed(2)} (আনুমানিক eCPM)
              </div>
            </div>
          </div>

          {/* AdMob US$0.00 Root Cause & Earning Guide Callout */}
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/50 text-amber-200 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {isBn
                    ? '💡 কেন AdMob ড্যাশবোর্ডে $0.00 দেখাচ্ছে? (জরুরি সমাধান)'
                    : '💡 Why AdMob Dashboard Shows $0.00? (Solution)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowEarningGuide(!showEarningGuide)}
                className="text-[10px] text-amber-400 underline hover:text-amber-300 transition"
              >
                {showEarningGuide ? (isBn ? 'সংক্ষিপ্ত করুন' : 'Hide') : (isBn ? 'বিস্তারিত দেখুন' : 'Show Details')}
              </button>
            </div>

            {showEarningGuide && (
              <div className="space-y-2 text-[11px] text-slate-200 border-t border-amber-500/30 pt-2 leading-relaxed">
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-amber-400 shrink-0">১. ব্রাউজার বনাম APK:</span>
                  <span>
                    Google AdMob শুধুমাত্র <strong>অ্যান্ড্রয়েড APK মোবাইল অ্যাপে</strong> লাইভ কাজ করে। আপনি অ্যাপটি ব্রাউজারে চালাচ্ছেন। ব্রাউজারে অ্যাডমবের লাইভ SDK চলে না, তাই AdMob ড্যাশবোর্ডে $0.00 রয়েছে।
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-emerald-400 shrink-0">২. ব্রাউজার থেকে আয় করার নিয়ম:</span>
                  <span>
                    অনলাইনে বা ব্রাউজারে পাবলিক ভিজিটরদের মাধ্যমে টাকা আয় করতে নিচের <strong>Google AdSense</strong> বক্সে আপনার আসল AdSense Publisher ID বসাতে হবে।
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  <span className="font-bold text-blue-400 shrink-0">৩. লোকাল ট্র্যাকার হিসাব:</span>
                  <span>
                    উপরের '৮০ বার প্রদর্শিত ≈ ৳ ২০.০০' হলো অ্যাপের অভ্যন্তরীণ ডিভাইসের গণনা। আসল ইউজাররা APK বা AdSense সাইট ব্যবহার করলেই গুগলের অ্যাকাউন্টে ডলার যুক্ত হবে।
                  </span>
                </div>

                <div className="pt-2 border-t border-amber-500/30">
                  <button
                    type="button"
                    onClick={() => setShowApkModal(true)}
                    className="w-full py-2.5 px-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>{isBn ? '📱 APK ফাইল তৈরির ৩টি সহজ উপায় ও গাইড দেখুন' : '📱 View 3 Easy Ways to Build APK'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Ad Controls Form */}
          <form onSubmit={handleSaveAdmob} className="space-y-4">
            {/* Toggles */}
            <div className="space-y-2 p-3 bg-slate-800/60 border border-slate-700/80 rounded-2xl">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-bold text-white text-xs block">
                    {isBn ? 'টেস্ট মোড (Test Mode)' : 'Test Mode'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {isBn
                      ? 'টেস্ট মোড বন্ধ (OFF) করলে গুগল আসল বিজ্ঞাপন দেখাবে এবং আপনার অ্যাকাউন্টে টাকা জমা হবে।'
                      : 'Turn OFF to activate real live ads and earn money.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={admob.testMode}
                  onChange={(e) => setAdmob({ ...admob, testMode: e.target.checked })}
                  className="rounded text-emerald-500 w-4 h-4 ml-2"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-700/60">
                <div>
                  <span className="font-bold text-white text-xs block">
                    {isBn ? 'ব্যানার বিজ্ঞাপন (Banner Ads)' : 'Banner Ads'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {isBn ? 'হোমপেজ ও সেভ করা পেপারের নিচে সবসময় দেখাবে' : 'Displayed at bottom of screens'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={admob.bannerEnabled}
                  onChange={(e) => setAdmob({ ...admob, bannerEnabled: e.target.checked })}
                  className="rounded text-emerald-500 w-4 h-4 ml-2"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-700/60">
                <div>
                  <span className="font-bold text-white text-xs block">
                    {isBn
                      ? 'ফুল স্ক্রিন ইন্টারস্টিশিয়াল বিজ্ঞাপন (Interstitial Ads)'
                      : 'Interstitial Ads (Natural Breaks)'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {isBn ? 'প্রশ্নপত্র সেভ বা বড় কাজের মাঝে ৫ সেকেন্ডের বিজ্ঞাপন' : 'Displayed during paper save or export'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={admob.interstitialEnabled}
                  onChange={(e) =>
                    setAdmob({ ...admob, interstitialEnabled: e.target.checked })
                  }
                  className="rounded text-emerald-500 w-4 h-4 ml-2"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-700/60">
                <div>
                  <span className="font-bold text-white text-xs block">
                    {isBn ? 'রিওয়ার্ডেড ভিডিও বিজ্ঞাপন (Rewarded Ads)' : 'Rewarded Ads'}
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    {isBn ? 'ইউজার বোনাস ফিচার আনলক করতে ভিডিও বিজ্ঞাপন দেখবে' : 'Watched to unlock bonus features'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={admob.rewardedEnabled}
                  onChange={(e) =>
                    setAdmob({ ...admob, rewardedEnabled: e.target.checked })
                  }
                  className="rounded text-emerald-500 w-4 h-4 ml-2"
                />
              </label>
            </div>

            {/* Android Google AdMob Unit IDs */}
            <div className="space-y-2.5 p-3.5 bg-slate-800/40 border border-slate-700/80 rounded-2xl">
              <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs pb-1 border-b border-slate-700">
                <Smartphone className="w-4 h-4" />
                <span>
                  {isBn
                    ? '১. Google AdMob আইডি (Android APK ইনকামের জন্য)'
                    : '1. Google AdMob IDs (Android APK)'}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  {isBn ? 'AdMob App ID:' : 'AdMob App ID:'}
                </label>
                <input
                  type="text"
                  value={admob.appId}
                  onChange={(e) => setAdmob({ ...admob, appId: e.target.value })}
                  placeholder="ca-app-pub-3940256099942544~3347511713"
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px] focus:ring-1 focus:ring-amber-400"
                />
                {admob.appId.includes('3940256099942544') && (
                  <div className="text-[10px] text-amber-400 mt-1 flex items-center gap-1 font-medium">
                    <span>⚠️ এটি গুগলের ডেমো টেস্ট আইডি। আসল আয়ের জন্য আপনার AdMob অ্যাকাউন্ট থেকে নিজস্ব App ID দিন।</span>
                  </div>
                )}
                {admob.appId.trim().startsWith('-app-pub-') && (
                  <div className="text-[10px] text-blue-300 mt-1 flex items-center gap-1 font-medium">
                    <span>সেভ করলেই শুরুতে 'ca' স্বয়ংক্রিয়ভাবে যুক্ত হয়ে যাবে।</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    {isBn ? 'Banner Ad ID:' : 'Banner Ad ID:'}
                  </label>
                  <input
                    type="text"
                    value={admob.bannerId}
                    onChange={(e) => setAdmob({ ...admob, bannerId: e.target.value })}
                    className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px] focus:ring-1 focus:ring-amber-400"
                  />
                  {admob.bannerId.trim().startsWith('-app-pub-') && (
                    <div className="text-[9.5px] text-blue-300 mt-0.5">
                      <span>সেভ বাটনে ক্লিক করলে শুরুতে 'ca' নিজে থেকেই যোগ হবে।</span>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    {isBn ? 'Interstitial Ad ID:' : 'Interstitial Ad ID:'}
                  </label>
                  <input
                    type="text"
                    value={admob.interstitialId}
                    onChange={(e) => setAdmob({ ...admob, interstitialId: e.target.value })}
                    className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px] focus:ring-1 focus:ring-amber-400"
                  />
                  {admob.interstitialId.trim().startsWith('-app-pub-') && (
                    <div className="text-[9.5px] text-blue-300 mt-0.5">
                      <span>সেভ বাটনে ক্লিক করলে শুরুতে 'ca' নিজে থেকেই যোগ হবে।</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  {isBn ? 'Rewarded Ad ID:' : 'Rewarded Ad ID:'}
                </label>
                <input
                  type="text"
                  value={admob.rewardedId}
                  onChange={(e) => setAdmob({ ...admob, rewardedId: e.target.value })}
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px]"
                />
              </div>
            </div>

            {/* Google AdSense Web Monetization */}
            <div className="space-y-2.5 p-3.5 bg-slate-800/40 border border-slate-700/80 rounded-2xl">
              <div className="flex items-center gap-1.5 text-blue-300 font-bold text-xs pb-1 border-b border-slate-700">
                <Globe className="w-4 h-4" />
                <span>
                  {isBn
                    ? '২. Google AdSense আইডি (ওয়েবসাইট / পাবলিক ব্রাউজার ইনকামের জন্য)'
                    : '2. Google AdSense Web (Website / Browser)'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                {isBn
                  ? 'পাবলিক ব্যবহারকারীরা যখন অনলাইনে বা ক্রোম ব্রাউজারে এই অ্যাপ ব্যবহার করবে, তখন আপনার Google AdSense একাউন্টে টাকা জমা হবে।'
                  : 'Earn money when users access this app via web browser or online link.'}
              </p>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  {isBn ? 'AdSense Publisher ID (Client ID):' : 'AdSense Publisher ID:'}
                </label>
                <input
                  type="text"
                  value={admob.adSensePublisherId || ''}
                  onChange={(e) => setAdmob({ ...admob, adSensePublisherId: e.target.value })}
                  placeholder="ca-pub-1234567890123456"
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px] focus:ring-1 focus:ring-blue-400"
                />
                {!admob.adSensePublisherId && !admob.testMode && (
                  <div className="text-[10px] text-amber-300/90 mt-1 flex items-center gap-1 font-medium">
                    <span>💡 ওয়েব বা ক্রোম ব্রাউজারে ইউজারদের থেকে আয় করতে Google AdSense-এর Publisher ID (যেমন: ca-pub-XXXXXXXXXXXXXXXX) এখানে দিন।</span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  {isBn ? 'AdSense Ad Slot ID (ঐচ্ছিক):' : 'AdSense Slot ID (Optional):'}
                </label>
                <input
                  type="text"
                  value={admob.adSenseSlotId || ''}
                  onChange={(e) => setAdmob({ ...admob, adSenseSlotId: e.target.value })}
                  placeholder="1234567890"
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[11px]"
                />
              </div>
            </div>

            {/* 3. Instant Web Ad Code (Adsterra / Monetag / Custom HTML) */}
            <div className="space-y-2.5 p-3.5 bg-slate-800/40 border border-slate-700/80 rounded-2xl">
              <div className="flex items-center gap-1.5 text-emerald-300 font-bold text-xs pb-1 border-b border-slate-700">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>
                  {isBn
                    ? '৩. ইনস্ট্যান্ট লাইভ বিজ্ঞাপন (Adsterra / Monetag / কাস্টম কোড)'
                    : '3. Instant Live Ad (Adsterra / Monetag / Custom)'}
                </span>
              </div>
              <p className="text-[10px] text-slate-300 leading-relaxed">
                {isBn
                  ? '⚡ কোনো ডোমেইন ভেরিফিকেশন বা গুগলের অনুমোদনের অপেক্ষা ছাড়া আজই ১ মিনিটে সরাসরি বিজ্ঞাপন দেখাতে চাইলে Adsterra বা Monetag-এর ব্যানার কোড (HTML/Script) এখানে বসান।'
                  : '⚡ Display instant ads without Google domain approval delays. Paste banner script/HTML from Adsterra or Monetag.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://monetag.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
                >
                  <span>Monetag ওয়েবসাইট ↗</span>
                </a>
                <a
                  href="https://publishers.monetag.com/signUp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-500/40 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
                >
                  <span>Monetag সাইন-আপ লিঙ্ক ↗</span>
                </a>
                <a
                  href="https://adsterra.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
                >
                  <span>Adsterra ওয়েবসাইট ↗</span>
                </a>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  {isBn ? 'ব্যানার কোড (Script বা HTML):' : 'Banner Script or HTML:'}
                </label>
                <textarea
                  rows={3}
                  value={admob.customBannerHtml || ''}
                  onChange={(e) => setAdmob({ ...admob, customBannerHtml: e.target.value })}
                  placeholder={`<script type="text/javascript"> ... </script>\nঅথবা ব্যানার লিংক`}
                  className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-[10px] focus:ring-1 focus:ring-emerald-400 resize-none"
                />
                {admob.customBannerHtml?.includes('bauval.org') && (
                  <div className="mt-2 p-2.5 rounded-lg bg-blue-950/60 border border-blue-500/50 text-[10.5px] text-blue-200 space-y-1.5 leading-relaxed">
                    <div className="font-bold text-blue-300 flex items-center gap-1.5">
                      <span>💡 আপনার দেওয়া কোডটি Adsterra Social Bar:</span>
                    </div>
                    <p>
                      • <strong>Social Bar:</strong> এটি ব্যাকগ্রাউন্ডে স্ক্রিনে ভাসমান নোটিফিকেশন আকারে কাজ করে (নির্দিষ্ট চারকোনা বক্সে নয়)।
                    </p>
                    <p>
                      • <strong>চারকোনা বক্সে আসল ব্যানার বিজ্ঞাপন দেখতে:</strong> Adsterra ড্যাশবোর্ডে <strong>Websites → Add Unit → Banner 320×50</strong> তৈরি করে <strong>Get code</strong> থেকে কোড কপি করে এখানে বসালেই বক্সের ভেতরে আসল ছবির বিজ্ঞাপন প্রদর্শিত হবে।
                    </p>
                  </div>
                )}
              </div>
            </div>

            {onRequestRewarded && (
              <button
                type="button"
                onClick={() =>
                  onRequestRewarded('Bonus Crest Seal Template', () => {
                    alert('Bonus unlocked for this session!');
                  })
                }
                className="w-full py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 rounded-xl font-semibold flex items-center justify-center gap-1.5 text-xs transition"
              >
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>Test Rewarded Ad (Watch 4s Ad for Bonus)</span>
              </button>
            )}

            {/* Save Buttons & Toast */}
            {adSaved && (
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-1.5 animate-fade-in">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isBn
                    ? 'বিজ্ঞাপন ও ইনকাম সেটিংস সফলভাবে সংরক্ষিত হয়েছে!'
                    : 'Monetization settings saved successfully!'}
                </span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center gap-1.5 text-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isBn ? 'ইনকাম সেটিংস সংরক্ষণ করুন' : 'Save Monetization Settings'}</span>
            </button>
          </form>

          {/* Admin Secret PIN Change Box */}
          <div className="p-3.5 bg-slate-800/80 border border-slate-700/80 rounded-2xl space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-300 text-xs">
              <Key className="w-4 h-4" />
              <span>{isBn ? 'অ্যাডমিন গোপন পিন পরিবর্তন করুন (Secret PIN)' : 'Change Secret Admin PIN'}</span>
            </div>
            <p className="text-[10px] text-slate-400">
              {isBn
                ? 'আপনার পিন পরিবর্তন করে নিন যাতে অন্য কোনো ব্যক্তি এই বিজ্ঞাপন সেটিংসে কখনই ঢুকতে না পারে।'
                : 'Update your PIN so no unauthorized user can access monetization controls.'}
            </p>

            <form onSubmit={handleChangePin} className="flex items-center gap-2">
              <input
                type="text"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder={isBn ? 'নতুন ৪-৬ সংখ্যার পিন লিখুন' : 'New 4-6 digit PIN'}
                className="w-full p-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-200 font-mono text-xs"
              />
              <button
                type="submit"
                className="shrink-0 px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-900 rounded-lg font-bold text-xs transition"
              >
                {isBn ? 'পিন পরিবর্তন' : 'Update PIN'}
              </button>
            </form>

            {pinChangeMsg && (
              <div className="p-2 rounded-lg bg-amber-400/20 text-amber-300 text-[11px] font-semibold text-center">
                {pinChangeMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Data Backup & Reset Section */}
      <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">
          {strings.backupTitle}
        </h3>
        <p className="text-[11px] text-slate-500">
          Save your questions and question papers as an offline JSON backup file.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportData}
            className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Backup (JSON)</span>
          </button>

          <label className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-center">
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            <span>Restore (JSON)</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportData}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleResetBank}
          className="w-full py-2 mt-2 text-rose-600 hover:text-rose-700 text-[11px] font-semibold flex items-center justify-center gap-1"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{strings.resetBank}</span>
        </button>
      </div>

      {/* 4. Admin Access Entry for Monetization Control (When Locked) */}
      {!isAdmin && (
        <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center font-bold shrink-0 shadow-xs">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-xs text-white flex items-center gap-1.5">
                <span>{isBn ? 'বিজ্ঞাপন ও ইনকাম সেটিংস (অ্যাডমিন)' : 'Monetization & Ads (Admin)'}</span>
                <span className="text-[9px] bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded font-mono">
                  PIN Locked
                </span>
              </div>
              <div className="text-[10px] text-slate-300 truncate">
                {isBn ? 'শুধু অ্যাপ পরিচালকের গোপন পিন দিয়ে সুরক্ষিত' : 'Protected by Admin Secret PIN'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPinError('');
              setShowAdminAuthModal(true);
            }}
            className="shrink-0 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-900 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
          >
            <Key className="w-3.5 h-3.5" />
            <span>{isBn ? 'লগইন' : 'Unlock'}</span>
          </button>
        </div>
      )}

      {/* Admin PIN Verification Modal */}
      {showAdminAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in no-print">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2 font-bold text-xs">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>{isBn ? 'অ্যাডমিন নিরাপত্তা যাচাই (Admin Auth)' : 'Admin Security Verification'}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAdminAuthModal(false);
                  setEnteredPin('');
                  setPinError('');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleAdminLogin} className="p-4 space-y-3.5 text-xs">
              <p className="text-slate-600 leading-relaxed text-[11px]">
                {isBn
                  ? 'এই অংশটি সাধারণ পাবলিক ব্যবহারকারীদের জন্য নয়। এটি শুধু অ্যাপের পরিচালকের (Admin) আয় এবং বিজ্ঞাপন সেটিংস নিয়ন্ত্রণের জন্য।'
                  : 'This section is restricted to the app administrator for managing monetization and revenue.'}
              </p>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  {isBn ? 'গোপন অ্যাডমিন পিন (PIN)' : 'Admin Secret PIN'}
                </label>
                <div className="relative">
                  <input
                    type={showPinPassword ? 'text' : 'password'}
                    value={enteredPin}
                    onChange={(e) => {
                      setEnteredPin(e.target.value);
                      if (pinError) setPinError('');
                    }}
                    placeholder={isBn ? 'পিন লিখুন (যেমন: 1234)' : 'Enter PIN (e.g. 1234)'}
                    className="w-full p-2.5 pr-10 border border-slate-300 rounded-xl text-center font-mono text-sm tracking-widest focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPinPassword(!showPinPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showPinPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {pinError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{pinError}</span>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[10px] leading-relaxed">
                💡 <span className="font-semibold">{isBn ? 'ডিফল্ট পিন:' : 'Default PIN:'}</span>{' '}
                <span className="font-mono font-bold bg-amber-200/80 px-1 py-0.5 rounded">1234</span>{' '}
                {isBn
                  ? '(ভিতরে প্রবেশ করে আপনি যেকোনো সময় আপনার গোপন পিন পরিবর্তন করতে পারবেন)'
                  : '(You can change this PIN inside after unlocking)'}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminAuthModal(false);
                    setEnteredPin('');
                    setPinError('');
                  }}
                  className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{isBn ? 'আনলক করুন' : 'Unlock Panel'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* App Info Footer */}
      <div className="text-center text-[11px] text-slate-400 space-y-1">
        <div>Question Paper Maker v1.0.0 (Android PWA)</div>
        <div>Offline Ready · Free-First Academic Suite · Verified PWA</div>
      </div>

      {/* APK Generator & Install Modal */}
      <DownloadApkModal
        isOpen={showApkModal}
        onClose={() => setShowApkModal(false)}
        language={lang}
      />
    </div>
  );
};
