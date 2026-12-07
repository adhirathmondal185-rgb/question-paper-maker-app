import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  RefreshCw,
  LogIn,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Smartphone,
  Megaphone,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { saveGlobalAppConfig } from '../services/firebaseSyncService';
import { isAndroidNative } from '../services/nativeBridge';
import { getSavedBackendUrl, setSavedBackendUrl } from '../services/ocrService';
import { Lang } from '../utils/translations';

interface CloudSyncCardProps {
  lang: Lang;
  onOpenPrivacyPolicy: () => void;
}

export const CloudSyncCard: React.FC<CloudSyncCardProps> = ({
  lang,
  onOpenPrivacyPolicy,
}) => {
  const isBn = lang === 'bn';
  const {
    user,
    authReady,
    isCloudAdmin,
    syncStatus,
    authError,
    globalConfig,
    signInWithGoogle,
    signOutUser,
    syncLocalDataToCloud,
    refreshGlobalConfig,
    clearAuthError,
  } = useFirebase();

  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [announcementBn, setAnnouncementBn] = useState(globalConfig?.announcementBn || '');
  const [announcementEn, setAnnouncementEn] = useState(globalConfig?.announcementEn || '');
  const [savingAdminConfig, setSavingAdminConfig] = useState(false);
  const [backendUrl, setBackendUrl] = useState<string>(() => getSavedBackendUrl());
  const [backendSaved, setBackendSaved] = useState(false);

  const handleSaveBackendUrl = () => {
    const saved = setSavedBackendUrl(backendUrl);
    setBackendUrl(saved);
    setBackendSaved(true);
    setTimeout(() => setBackendSaved(false), 3000);
  };

  const handleManualSync = async () => {
    setIsManualSyncing(true);
    setSyncMessage('');
    try {
      const { papersCount, questionsCount } = await syncLocalDataToCloud();
      setSyncMessage(
        isBn
          ? `সফলভাবে সিঙ্ক হয়েছে (${papersCount}টি প্রশ্নপত্র ও ${questionsCount}টি প্রশ্ন Firebase ক্লাউডে সংরক্ষিত)।`
          : `Synced successfully (${papersCount} papers & ${questionsCount} questions backed up to Firebase).`
      );
      setTimeout(() => setSyncMessage(''), 4500);
    } catch {
      setSyncMessage(
        isBn
          ? 'ক্লাউড সিঙ্ক ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।'
          : 'Cloud sync failed. Please check your internet connection.'
      );
    } finally {
      setIsManualSyncing(false);
    }
  };

  const handleSaveGlobalAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isCloudAdmin) return;
    setSavingAdminConfig(true);
    try {
      await saveGlobalAppConfig(user.uid, {
        bannerEnabled: globalConfig?.bannerEnabled ?? true,
        interstitialEnabled: globalConfig?.interstitialEnabled ?? true,
        rewardedEnabled: globalConfig?.rewardedEnabled ?? true,
        announcementBn: announcementBn.trim(),
        announcementEn: announcementEn.trim(),
        minAndroidVersion: globalConfig?.minAndroidVersion || '2.0.0',
      });
      await refreshGlobalConfig();
      setSyncMessage(
        isBn
          ? 'অ্যাডমিন ঘোষণা Web ও Android অ্যাপে লাইভ আপডেট হয়েছে!'
          : 'Admin announcement updated live for Web & Android!'
      );
      setTimeout(() => setSyncMessage(''), 4000);
    } catch {
      setSyncMessage(isBn ? 'আপডেট করা যায়নি।' : 'Failed to update admin config.');
    } finally {
      setSavingAdminConfig(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <div className="bg-gradient-to-r from-[#0B1F33] via-[#0F2942] to-[#1A4269] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            {user ? (
              <Cloud className="w-5 h-5 text-amber-400" />
            ) : (
              <CloudOff className="w-5 h-5 text-slate-300" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
              {isBn ? 'Firebase ক্লাউড অ্যাকাউন্ট ও সিঙ্ক' : 'Firebase Cloud Account & Sync'}
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isBn
                ? 'ওয়েবসাইট (Vercel) এবং Android অ্যাপ—দুই জায়গাতেই সব প্রশ্নপত্র রিয়েল-টাইম সিঙ্ক থাকবে'
                : 'Real-time cross-platform sync across Vercel Web & Android App'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-amber-200">
          <Smartphone className="w-3.5 h-3.5" />
          <span>{isAndroidNative() ? 'Android App' : 'Web Studio'}</span>
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {authError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-rose-700 font-bold underline cursor-pointer"
            >
              OK
            </button>
          </div>
        )}

        {!authReady ? (
          <div className="py-3 text-slate-500 text-xs flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#0F2942]" />
            <span>{isBn ? 'ক্লাউড সংযোগ যাচাই হচ্ছে...' : 'Checking cloud connection...'}</span>
          </div>
        ) : user ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-10 h-10 rounded-full border border-slate-300 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#0F2942] text-white font-bold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'T').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 truncate">
                      {user.displayName || (isBn ? 'শিক্ষক অ্যাকাউন্ট' : 'Teacher Account')}
                    </span>
                    {isCloudAdmin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                        <ShieldCheck className="w-3 h-3" />
                        <span>ADMIN</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={isManualSyncing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] disabled:opacity-60 text-white font-bold text-xs transition cursor-pointer active:scale-95"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isManualSyncing || syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>{isBn ? 'ক্লাউডে সিঙ্ক করুন' : 'Sync to Cloud'}</span>
                </button>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs transition cursor-pointer active:scale-95"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লগআউট' : 'Sign Out'}</span>
                </button>
              </div>
            </div>

            {syncMessage && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 font-semibold text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{syncMessage}</span>
              </div>
            )}

            {/* Admin-only Cross-Platform Notice Broadcast */}
            {isCloudAdmin && (
              <form
                onSubmit={handleSaveGlobalAnnouncement}
                className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5"
              >
                <div className="flex items-center gap-1.5 font-extrabold text-amber-950 text-xs">
                  <Megaphone className="w-4 h-4 text-amber-700" />
                  <span>
                    {isBn
                      ? 'অ্যাডমিন কন্ট্রোল: Web ও Android নোটিশ আপডেট'
                      : 'Admin Control: Global Web & Android Notice'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={announcementBn}
                    onChange={(e) => setAnnouncementBn(e.target.value)}
                    maxLength={400}
                    placeholder={isBn ? 'বাংলা নোটিশ (ঐচ্ছিক)' : 'Bengali Notice (optional)'}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs text-slate-900 focus:outline-none focus:border-[#0F2942]"
                  />
                  <input
                    type="text"
                    value={announcementEn}
                    onChange={(e) => setAnnouncementEn(e.target.value)}
                    maxLength={400}
                    placeholder="English Notice (optional)"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-amber-300 text-xs text-slate-900 focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingAdminConfig}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs cursor-pointer transition"
                >
                  {savingAdminConfig
                    ? isBn ? 'সেভ হচ্ছে...' : 'Saving...'
                    : isBn ? 'গ্লোবাল নোটিশ প্রকাশ করুন' : 'Publish Notice'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="space-y-1">
              <p className="font-bold text-slate-900">
                {isBn
                  ? 'Google দিয়ে লগইন করে সব প্রশ্নপত্র ক্লাউডে সুরক্ষিত রাখুন'
                  : 'Sign in with Google to sync papers across Web & Android'}
              </p>
              <p className="text-[11px] text-slate-500">
                {isBn
                  ? 'মোবাইল বদলালেও বা ওয়েবসাইট থেকে খুললেও আপনার সব প্রশ্নপত্র, প্রশ্ন ভাণ্ডার ও স্কুল প্রোফাইল সাথে সাথেই পেয়ে যাবেন।'
                  : 'Access your papers, question bank, and institute profile seamlessly on both Vercel Web and Android App.'}
              </p>
            </div>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer shrink-0"
            >
              <LogIn className="w-4 h-4 text-amber-400" />
              <span>{isBn ? 'Google দিয়ে লগইন করুন' : 'Sign in with Google'}</span>
            </button>
          </div>
        )}

        {/* Vercel OCR Backend Domain setting (connects Android APK to live Vercel /api/ocr-extract) */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-800">
              {isBn ? 'স্ক্যান সার্ভার URL (Vercel ডোমেইন)' : 'OCR Backend URL (Vercel Domain)'}
            </span>
            {backendSaved && (
              <span className="text-[11px] font-bold text-emerald-700">
                {isBn ? 'সেভ হয়েছে ✓' : 'Saved ✓'}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            {isBn
              ? 'Android অ্যাপে স্ক্যান চালু রাখতে আপনার Vercel ওয়েবসাইটের লিংক এখানে বসিয়ে সেভ করুন।'
              : 'Paste your deployed Vercel domain here so Android Scan/OCR connects directly without CORS errors.'}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="https://question-paper-maker.vercel.app"
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#0F2942]"
            />
            <button
              type="button"
              onClick={handleSaveBackendUrl}
              className="px-3.5 py-2 rounded-lg bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold text-xs shrink-0 cursor-pointer transition active:scale-95"
            >
              {isBn ? 'সেভ' : 'Save'}
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {isBn
                ? 'Firebase Security Rules ও HTTPS দ্বারা সুরক্ষিত'
                : 'Protected by Firebase Security Rules & HTTPS'}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenPrivacyPolicy}
            className="inline-flex items-center gap-1 font-bold text-[#0F2942] hover:underline cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isBn ? 'Privacy Policy (Play Store)' : 'Privacy Policy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
