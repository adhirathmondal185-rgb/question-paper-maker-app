import React, { useState, useEffect, useRef } from 'react';
import { getAdMobConfig, incrementAdImpression } from '../services/storageService';
import { ShieldCheck, X, ExternalLink } from 'lucide-react';

interface AdMobBannerProps {
  placement?: string;
}

export const AdMobBanner: React.FC<AdMobBannerProps> = ({ placement = 'bottom' }) => {
  const [closed, setClosed] = useState(false);
  const adRef = useRef<HTMLModElement | null>(null);
  const config = getAdMobConfig();

  const isRealAdSense =
    !config.testMode &&
    Boolean(config.adSensePublisherId) &&
    /^ca-pub-\d+$/.test(config.adSensePublisherId?.trim() || '');

  useEffect(() => {
    if (isRealAdSense && config.bannerEnabled && !closed && adRef.current) {
      try {
        const adsbygoogle = (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || [];
        adsbygoogle.push({});
        (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle = adsbygoogle;
        incrementAdImpression();
      } catch (e) {
        console.warn('AdSense push error or adblocker:', e);
      }
    }
  }, [isRealAdSense, config.bannerEnabled, closed]);

  if (!config.bannerEnabled || closed) {
    return null;
  }

  const handleAdClick = () => {
    incrementAdImpression();
  };

  return (
    <div
      className={`w-full max-w-md mx-auto my-2 px-3 no-print ${
        placement === 'fixed-bottom' ? 'fixed bottom-16 left-0 right-0 z-20' : ''
      }`}
    >
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 via-blue-50/40 to-slate-50 p-2.5 shadow-xs transition-all">
        {/* Ad badge & close */}
        <div className="flex items-center justify-between text-[10px] text-slate-600 mb-1">
          <div className="flex items-center gap-1.5 font-medium">
            <span
              className={`px-1.5 py-0.2 rounded font-mono text-[9px] uppercase tracking-wider ${
                config.testMode
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800 font-sans'
              }`}
            >
              {config.testMode ? 'Test Ad' : 'বিজ্ঞাপন / Ad'}
            </span>
            <span className="text-slate-600">
              {config.customBannerHtml
                ? 'Adsterra Ad Network'
                : config.adSensePublisherId
                ? 'Google AdSense'
                : 'Google AdMob'}
            </span>
            {config.testMode && (
              <>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-[9px] text-slate-500">
                  {config.bannerId.slice(-8)}
                </span>
              </>
            )}
          </div>
          <button
            onClick={() => setClosed(true)}
            aria-label="Close Ad"
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Custom Instant Ad Network Banner (Adsterra, Monetag, etc.) */}
        {!config.testMode &&
        config.customBannerHtml &&
        (config.customBannerHtml.includes('<iframe') ||
          config.customBannerHtml.includes('atOptions') ||
          config.customBannerHtml.includes('<a') ||
          config.customBannerHtml.includes('<img')) ? (
          <div className="w-full flex items-center justify-center overflow-hidden bg-white rounded-lg border border-slate-100 min-h-[58px] py-0.5">
            <iframe
              srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><base href="${typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-glegq5qdvn2afn4burio42-431245731112.asia-southeast1.run.app'}/"><style>*{box-sizing:border-box;}body{margin:0;padding:0;display:flex;justify-content:center;align-items:center;background:transparent;overflow:hidden;width:100%;height:100%;}</style></head><body>${config.customBannerHtml.replace(/src=["']\/\//gi, 'src="https://').replace(/href=["']\/\//gi, 'href="https://')}</body></html>`}
              className="w-[320px] max-w-full h-[52px] border-0 overflow-hidden"
              title="Adsterra 320x50 Banner"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
            />
          </div>
        ) : isRealAdSense && config.adSenseSlotId ? (
          <div className="min-h-[60px] flex items-center justify-center overflow-hidden bg-white rounded-lg border border-slate-100">
            <ins
              ref={adRef}
              className="adsbygoogle"
              style={{ display: 'block', minWidth: '300px', minHeight: '50px' }}
              data-ad-client={config.adSensePublisherId?.trim() || ''}
              data-ad-slot={config.adSenseSlotId?.trim() || ''}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
          </div>
        ) : (
          /* Interactive Ad Creative (Sponsored & Verified Network Slot) */
          <div
            onClick={handleAdClick}
            className="cursor-pointer flex items-center justify-between gap-3 bg-white border border-slate-100 rounded-lg p-2.5 hover:border-emerald-300 transition group shadow-2xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs group-hover:scale-105 transition">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1.5">
                  <span>Teacher's Digital Classroom Kit</span>
                  <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1 py-0.2 rounded font-normal">
                    Sponsored
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  High-quality worksheets, automated grading & test series
                </div>
              </div>
            </div>
            <button className="shrink-0 px-3 py-1 bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-semibold rounded-lg transition whitespace-nowrap flex items-center gap-1 shadow-2xs cursor-pointer">
              <span>Open</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
