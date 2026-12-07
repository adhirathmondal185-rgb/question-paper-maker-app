import React, { useState, useEffect } from 'react';
import { getAdMobConfig, incrementAdImpression } from '../services/storageService';
import { Award, CheckCircle2, Play, X } from 'lucide-react';

interface AdMobRewardedProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardGranted: () => void;
  rewardTitle: string;
}

export const AdMobRewarded: React.FC<AdMobRewardedProps> = ({
  isOpen,
  onClose,
  onRewardGranted,
  rewardTitle,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const config = getAdMobConfig();

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setProgress(0);
      setCompleted(false);
      return;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startAd = () => {
    setIsPlaying(true);
    incrementAdImpression();
    let current = 0;
    const interval = setInterval(() => {
      current += 20;
      setProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        setCompleted(true);
        onRewardGranted();
      }
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 no-print">
      <div className="relative w-full max-w-sm rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between px-4 py-3 bg-amber-500 text-slate-900 font-bold text-xs">
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4" />
            <span>Rewarded Ad ({config.testMode ? 'Test Mode' : 'Live'})</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-amber-600 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          {!isPlaying && !completed && (
            <>
              <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Award className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base">
                  Unlock Bonus: {rewardTitle}
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Watch a quick 4-second sponsor preview to unlock this feature for your session!
                </p>
              </div>
              <button
                onClick={startAd}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-sm shadow-md transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-slate-950" /> Watch Quick Sponsor Ad
              </button>
            </>
          )}

          {isPlaying && !completed && (
            <div className="space-y-4 py-4">
              <div className="text-sm font-semibold text-slate-800">
                Playing AdMob Video ({config.rewardedId.slice(-8)})
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                <div
                  className="bg-amber-500 h-full transition-all duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-slate-600">
                Please wait while the reward verifies... {Math.round(progress)}%
              </p>
            </div>
          )}

          {completed && (
            <div className="space-y-3 py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-slate-900 text-base">
                Reward Unlocked!
              </h4>
              <p className="text-xs text-slate-600">
                You have successfully unlocked: <strong>{rewardTitle}</strong>
              </p>
              <button
                onClick={onClose}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm transition"
              >
                Continue to App
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
