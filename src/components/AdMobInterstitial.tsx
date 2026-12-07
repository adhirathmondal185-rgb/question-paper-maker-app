import React, { useState, useEffect } from 'react';
import { getAdMobConfig, incrementAdImpression } from '../services/storageService';
import { X, GraduationCap, ExternalLink } from 'lucide-react';

interface AdMobInterstitialProps {
  isOpen: boolean;
  onClose: () => void;
  onAdFinished?: () => void;
  actionTitle?: string;
}

export const AdMobInterstitial: React.FC<AdMobInterstitialProps> = ({
  isOpen,
  onClose,
  onAdFinished,
  actionTitle = 'Paper Saved Successfully!',
}) => {
  const [countdown, setCountdown] = useState(5);
  const [canSkip, setCanSkip] = useState(false);
  const config = getAdMobConfig();

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      setCanSkip(false);
      return;
    }

    incrementAdImpression();

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen || !config.interstitialEnabled) {
    return null;
  }

  const handleDismiss = () => {
    onClose();
    if (onAdFinished) onAdFinished();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-fade-in no-print">
      <div className="relative w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white text-xs">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-slate-900 text-[10px] font-bold px-1.5 py-0.5 rounded">
              {config.testMode ? 'Test Ad' : 'Ad'}
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              AdMob Interstitial ({config.interstitialId.slice(-8)})
            </span>
          </div>

          {canSkip ? (
            <button
              onClick={handleDismiss}
              className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white px-2.5 py-1 rounded-md text-xs font-semibold transition"
            >
              Skip <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="text-[11px] text-slate-300 font-medium">
              Reward in <span className="font-bold text-white">{countdown}s</span>
            </div>
          )}
        </div>

        {/* Ad Body Content */}
        <div className="p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#0F2942] to-[#1E4E79] text-amber-400 flex items-center justify-center mx-auto shadow-md">
            <GraduationCap className="w-8 h-8" />
          </div>

          <div>
            <div className="text-xs font-semibold text-amber-700 mb-1">
              {actionTitle}
            </div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              Academic Cloud & Grading Suite
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Empower your institution with question paper analytics, automated student report cards, and digital attendance.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleDismiss}
              className="w-full py-2.5 px-4 bg-[#0F2942] hover:bg-[#163A5F] text-white text-sm font-semibold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              Learn More <ExternalLink className="w-4 h-4 text-amber-400" />
            </button>
          </div>

          {canSkip && (
            <button
              onClick={handleDismiss}
              className="text-xs text-slate-600 hover:text-slate-800 underline block mx-auto"
            >
              Return to Question Paper Maker
            </button>
          )}
        </div>

        {/* Natural break advisory */}
        <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 text-[10px] text-slate-600 text-center">
          Natural break ad · Ads never appear inside question editors or PDFs.
        </div>
      </div>
    </div>
  );
};
