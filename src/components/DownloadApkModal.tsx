import React, { useState } from 'react';
import {
  Smartphone,
  X,
  Check,
  Copy,
  ExternalLink,
  Download,
  Layers,
  ArrowRight,
  Code2,
  Globe,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadApkModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: 'bn' | 'en';
}

export const DownloadApkModal: React.FC<DownloadApkModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const isBn = language === 'bn';
  const { isInstallable, install } = usePWAInstall();
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipDownloaded, setZipDownloaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'make-apk' | 'install'>('make-apk');

  const handleDownloadZip = async () => {
    try {
      setDownloadingZip(true);
      const res = await fetch('/api/download-netlify-zip');
      if (!res.ok) throw new Error('Fetch failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mathmate-netlify-ready.zip';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 1000);
      setZipDownloaded(true);
      setTimeout(() => setZipDownloaded(false), 4000);
    } catch {
      window.location.href = '/api/download-netlify-zip';
    } finally {
      setDownloadingZip(false);
    }
  };

  if (!isOpen) return null;

  const currentUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : 'https://ais-pre-glegq5qdvn2afn4burio42-431245731112.asia-southeast1.run.app';

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const success = await install();
        if (success) {
          onClose();
        }
      } finally {
        setInstalling(false);
      }
    } else {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Question Paper Maker – প্রশ্নপত্র নির্মাতা',
            text: 'Create question papers with photo scan, math formulas, and PDF export.',
            url: currentUrl,
          });
        } catch {}
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                <span>{isBn ? 'Android APK ফাইল তৈরি ও ইনস্টল' : 'Create & Install Android APK'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                  APK Guide
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                {isBn
                  ? 'মোবাইল ব্যবহারকারীদের জন্য APK তৈরি করুন এবং AdMob ইনকাম শুরু করুন'
                  : 'Convert web app into Android APK for mobile users & AdMob'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('make-apk')}
            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              activeTab === 'make-apk'
                ? 'bg-white text-emerald-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>{isBn ? '১. APK ফাইল বানানোর নিয়ম' : '1. How to Make APK'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('install')}
            className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              activeTab === 'install'
                ? 'bg-white text-blue-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-blue-600" />
            <span>{isBn ? '২. ফোনে সরাসরি ইনস্টল' : '2. Instant Phone Install'}</span>
          </button>
        </div>

        {/* TAB 1: Make APK Guide */}
        {activeTab === 'make-apk' && (
          <div className="space-y-4">
            {/* Quick URL Copy Bar */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  {isBn ? 'আপনার অ্যাপের লাইভ লিংক:' : 'Your Live App URL:'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {isBn ? 'এটি APK কনভার্টারে দিতে হবে' : 'Paste into APK Builder'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  className="w-full p-2 bg-white border border-slate-200 rounded-xl text-slate-700 font-mono text-[11px] truncate shadow-2xs"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="shrink-0 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isBn ? 'কপি' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Method 1: PWABuilder & 403 Block Fix */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/40 to-slate-50 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                    ১
                  </span>
                  <div>
                    <h4 className="font-bold text-emerald-950 text-xs">
                      {isBn ? 'PWABuilder ("Host is blocking" ইরর সমাধান)' : 'PWABuilder (Fix 403 Host Blocking)'}
                    </h4>
                    <span className="text-[10px] text-emerald-700">
                      {isBn ? 'গুগল ক্লাউড প্রিভিউ লিংকের কারণে 403 ব্লকিং হলে যা করবেন' : 'Fix 403 Forbidden error'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notice why 403 happens */}
              <div className="p-2.5 rounded-xl bg-amber-100/70 border border-amber-300 text-amber-950 text-[11px] leading-relaxed">
                <strong>{isBn ? '⚠️ "Your web host is blocking PWABuilder" কেন আসে?' : 'Why 403 Block Happens:'}</strong>{' '}
                {isBn
                  ? 'গুগল ক্লাউড রান (asia-southeast1.run.app) প্রিভিউ লিংকে বাইরের কোনো রোবট/সার্ভার স্বয়ংক্রিয়ভাবে ঢুকতে গেলে গুগল নিরাপত্তা ব্যবস্থা তা আটকে দেয় (403 Error)।'
                  : 'Google Cloud Run preview URLs block automated external scrapers with 403 Forbidden.'}
              </div>

              <div className="space-y-2 text-xs text-slate-700 pl-1">
                <div className="font-bold text-slate-800 text-[11px]">
                  {isBn ? 'PWABuilder ব্লক ছাড়া APK বানানোর ২ মিনিটের নিয়ম:' : '2-Minute Fix:'}
                </div>
                <div className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>ধাপ ১:</strong> নিচের বোতামে চাপ দিয়ে অ্যাপটির প্রস্তুতকৃত <strong>Netlify ZIP</strong> ফাইলটি ডাউনলোড করুন।
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>ধাপ ২:</strong> <strong>app.netlify.com/drop</strong> সাইটে গিয়ে ফাইলটি ড্রপ করে ছাড়ুন।
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>ধাপ ৩:</strong> সেখানে পাওয়া নিজস্ব ফ্রি লিঙ্কটি PWABuilder-এ দিলে কোনো ইরর ছাড়া সঙ্গে সঙ্গে APK তৈরি হয়ে যাবে!
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    disabled={downloadingZip}
                    className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
                  >
                    <Download className={`w-3.5 h-3.5 ${downloadingZip ? 'animate-bounce' : ''}`} />
                    <span>
                      {downloadingZip
                        ? (isBn ? 'ডাউনলোড হচ্ছে...' : 'Downloading...')
                        : zipDownloaded
                        ? (isBn ? '✓ ডাউনলোড সম্পন্ন!' : '✓ Downloaded!')
                        : (isBn ? '📦 Netlify ZIP ডাউনলোড' : 'Download Netlify ZIP')}
                    </span>
                  </button>
                  <a
                    href="https://app.netlify.com/drop"
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{isBn ? 'Netlify Drop খুলুন' : 'Open Netlify Drop'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="text-[10px] text-slate-500 text-center">
                  {isBn ? 'বোতামে কাজ না করলে বিকল্প লিঙ্ক: ' : 'Alternative direct download: '}
                  <a
                    href={`${typeof window !== 'undefined' ? window.location.origin : ''}/api/download-netlify-zip`}
                    download="mathmate-netlify-ready.zip"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline font-semibold"
                  >
                    {isBn ? 'সরাসরি জিপ ডাউনলোড করুন' : 'Direct Download ZIP'}
                  </a>
                </div>
              </div>
            </div>

            {/* Method 2: Warning about AppsGeyser & 100% Clean Alternative */}
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300/80 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-xs">
                  ⚠️
                </span>
                <div>
                  <h4 className="font-bold text-amber-950 text-xs">
                    {isBn ? 'AppsGeyser ব্যানার অ্যাড কেন আসে এবং কীভাবে দূর করবেন?' : 'Why AppsGeyser banner appears & how to remove it'}
                  </h4>
                  <span className="text-[10px] text-amber-700">
                    {isBn ? 'নিচের Appsgeyser "Hide this banner" ব্যানার বন্ধ করার উপায়' : 'How to get 100% ad-free APK'}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-700 leading-relaxed">
                {isBn
                  ? 'AppsGeyser একটি থার্ড-পার্টি সাইট। তারা তাদের ফ্রি প্যাকেজে অ্যাপের নিচে জোর করে নিজস্ব ব্যানার (Hide this banner with Premium) বসিয়ে দেয়। এই ব্যানার পুরোপুরি বাদ দিতে উপরের ১ নং পদ্ধতি অর্থাৎ "PWABuilder" ব্যবহার করুন—PWABuilder মাইক্রোসফটের ফ্রি টুল, যাতে কোনো বাড়তি ব্যানার বা বিজ্ঞাপন থাকে না।'
                  : 'AppsGeyser injects their own "Hide this banner" ad. To build an APK without ANY unwanted ads or watermarks, use Method 1 (PWABuilder) which is 100% clean and free.'}
              </p>

              <div className="pt-1 flex items-center gap-2">
                <a
                  href="https://www.pwabuilder.com"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 shadow-xs transition"
                >
                  <span>{isBn ? 'PWABuilder দিয়ে বিজ্ঞাপনহীন APK বানান' : 'Build Clean APK on PWABuilder'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Method 3: Capacitor Native Code (For Developers / Real AdMob SDK) */}
            <div className="p-3.5 rounded-2xl bg-slate-900 text-slate-200 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-amber-400 font-bold">
                <Code2 className="w-4 h-4" />
                <span>{isBn ? '৩. ডেভেলপার পদ্ধতি (Android Studio ও Capacitor)' : '3. Developer Method (Android Studio)'}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {isBn
                  ? 'গুগল অ্যাডমবের অফিশিয়াল নেটিভ লাইব্রেরি (@capacitor-community/admob) দিয়ে সর্বোচ্চ আয়ের জন্য কোড দিয়ে বিল্ড করুন:'
                  : 'For 100% native AdMob SDK integration via Android Studio:'}
              </p>
              <pre className="p-2.5 bg-slate-950 rounded-xl text-[10px] font-mono text-emerald-400 overflow-x-auto border border-slate-800">
{`npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Question Paper Maker" "com.questionpapermaker.app"
npm run build
npx cap add android
npx cap open android`}
              </pre>
              <p className="text-[10px] text-slate-400">
                {isBn
                  ? 'এরপর Android Studio-তে Build > Build APK সিলেক্ট করলেই রেডি APK পেয়ে যাবেন।'
                  : 'Then in Android Studio click Build > Build APK.'}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Direct Install to Phone (PWA) */}
        {activeTab === 'install' && (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2 text-xs">
              <div className="font-bold text-[#0F2942] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-600" />
                <span>{isBn ? 'মোবাইল অ্যাপের বিশেষ সুবিধাসমূহ:' : 'Mobile App Features:'}</span>
              </div>
              <ul className="space-y-1.5 text-[11px] text-slate-700 pl-1">
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{isBn ? 'হোমস্ক্রিনে আসল অ্যাপের মতো শর্টকাট আইকন' : 'Home screen app icon'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{isBn ? 'ক্যামেরা দিয়ে সরাসরি ছবি তুলে প্রশ্ন স্ক্যান' : 'Direct camera photo capture & question scan'}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>{isBn ? 'অফলাইনে প্রশ্নপত্র ড্রাফট ও দ্রুত PDF এক্সপোর্ট' : 'Offline drafting & instant PDF downloads'}</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 active:scale-98 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isBn ? '📲 ফোনে ইনস্টল করুন' : '📲 Install to Phone'}</span>
            </button>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                {isBn ? 'মোবাইল থেকে ইনস্টল করার ৩টি সহজ ধাপ:' : 'How to install in 3 steps:'}
              </div>

              <div className="space-y-2 text-[11px] text-slate-600">
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    ১
                  </span>
                  <span>
                    {isBn
                      ? 'আপনার মোবাইলের Chrome বা Safari ব্রাউজারে লিঙ্কটি খুলুন।'
                      : 'Open the link in mobile Chrome or Safari.'}
                  </span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    ২
                  </span>
                  <span>
                    {isBn
                      ? 'ব্রাউজারের ৩-ডট (⋮) অথবা সাফারির Share আইকনে চাপ দিন।'
                      : 'Tap the 3-dots (⋮) in Chrome or the Share icon in Safari.'}
                  </span>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    ৩
                  </span>
                  <span>
                    {isBn
                      ? '"Install app" অথবা "Add to Home screen" নির্বাচন করলেই ফোনের হোম স্ক্রিনে অ্যাপ যুক্ত হয়ে যাবে!'
                      : 'Select "Install app" or "Add to Home screen" to install!'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full text-center text-xs text-slate-400 hover:text-slate-600 pt-1 cursor-pointer"
        >
          {isBn ? 'বন্ধ করুন' : 'Close'}
        </button>
      </div>
    </div>
  );
};
