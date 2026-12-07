import React from 'react';
import { ShieldCheck, X, Lock, Database, Camera, Bell, Mail } from 'lucide-react';
import { Lang } from '../utils/translations';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose?: () => void;
  lang: Lang;
  standalone?: boolean;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  lang,
  standalone = false,
}) => {
  if (!isOpen) return null;
  const isBn = lang === 'bn';

  const content = (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden max-w-2xl w-full flex flex-col max-h-[90vh]">
      <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight">
              {isBn ? 'গোপনীয়তা নীতি (Privacy Policy)' : 'Privacy Policy'}
            </h2>
            <p className="text-[11px] text-slate-300">
              Question Paper Maker • Web & Android App
            </p>
          </div>
        </div>
        {!standalone && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 leading-relaxed">
        <p className="text-slate-600">
          <strong>Effective Date:</strong> December 2026 &nbsp;|&nbsp;{' '}
          <strong>Package ID:</strong>{' '}
          <code className="px-1.5 py-0.5 bg-slate-100 rounded text-[11px]">
            com.questionpapermaker.app
          </code>
        </p>

        <p>
          {isBn
            ? 'Question Paper Maker (ওয়েব ও অ্যান্ড্রয়েড অ্যাপ) শিক্ষক ও শিক্ষাপ্রতিষ্ঠানের জন্য নিরাপদ প্রশ্নপত্র তৈরি, স্ক্যান ও সংরক্ষণের একটি প্ল্যাটফর্ম। আমরা ব্যবহারকারীর ব্যক্তিগত তথ্যের সর্বোচ্চ সুরক্ষা নিশ্চিত করি।'
            : 'Question Paper Maker (Web & Android App) helps educators create, scan, organize, and print exam question papers. We are committed to protecting your personal and institutional information.'}
        </p>

        <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <h3 className="font-bold text-[#0F2942] flex items-center gap-1.5">
            <Database className="w-4 h-4 text-[#0F2942]" />
            <span>1. Data We Collect & Firebase Services</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Firebase Authentication:</strong> When you sign in with Google, we store your display name, verified email address, and profile photo to synchronize your data securely across Web and Android.
            </li>
            <li>
              <strong>Cloud Firestore & Firebase Storage:</strong> Your saved question papers, custom Question Bank entries, institute header details, logos, and exported PDFs are stored strictly under your private user account path and protected by Firebase Security Rules.
            </li>
            <li>
              <strong>Firebase Cloud Messaging (FCM):</strong> On Android, a device notification token may be stored under your private profile to deliver important app updates or exam sync alerts.
            </li>
            <li>
              <strong>Firebase Analytics & Crash Diagnostics:</strong> Aggregated usage metrics and crash logs are collected solely to improve performance and stability on Android and Web.
            </li>
          </ul>
        </div>

        <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <h3 className="font-bold text-[#0F2942] flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-[#0F2942]" />
            <span>2. Android Permissions Explained</span>
          </h3>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Camera & Photo Gallery:</strong> Used strictly when you tap Scan Paper or Upload Logo to digitize printed/handwritten question sheets. Images are never collected in the background.
            </li>
            <li>
              <strong>Storage / Files:</strong> Used only to save or share your generated A4 PDF and Booklet question papers.
            </li>
            <li>
              <strong>Network State & Internet:</strong> Used for cloud synchronization, OCR digitization, and displaying offline notices.
            </li>
            <li>
              <strong>Post Notifications (Android 13+):</strong> Optional permission for push updates.
            </li>
          </ul>
        </div>

        <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <h3 className="font-bold text-[#0F2942] flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-[#0F2942]" />
            <span>3. Data Security, Sharing & Account Deletion</span>
          </h3>
          <p>
            All traffic between the Web app (Vercel HTTPS), Android app, and Firebase servers is encrypted in transit (TLS/HTTPS). We never sell your personal data or exam papers to third parties. You may export your data or delete your saved papers and account at any time from the Settings screen.
          </p>
        </div>

        <div className="space-y-1 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
          <h3 className="font-bold text-amber-950 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-amber-700" />
            <span>4. Advertising Disclosures</span>
          </h3>
          <p className="text-amber-900">
            This app may display non-intrusive ads (such as Google AdMob / AdSense) to support free access for educators. Advertising partners adhere to Google Play Families & Data Safety standards.
          </p>
        </div>

        <div className="flex items-center gap-2 text-slate-600 pt-1">
          <Mail className="w-4 h-4 text-[#0F2942] shrink-0" />
          <span>
            Contact & Data Deletion Requests:{' '}
            <strong className="text-slate-900">im6291436@gmail.com</strong>
          </span>
        </div>
      </div>

      {!standalone && onClose && (
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5F] text-white font-bold text-xs cursor-pointer transition"
          >
            {isBn ? 'বন্ধ করুন' : 'Close'}
          </button>
        </div>
      )}
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-4">
        {content}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl">
        {content}
      </div>
    </div>
  );
};
