import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { DownloadApkModal } from './DownloadApkModal';
import { Smartphone, Download } from 'lucide-react';
import { Lang } from '../utils/translations';

interface PWAInstallButtonProps {
  lang: Lang;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ lang }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  // If already running inside standalone app, don't show install button
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (!outcome) {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer"
        title={lang === 'bn' ? 'মোবাইলে ইনস্টল করুন' : 'Install on Mobile'}
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span>{lang === 'bn' ? 'ফোনে ইনস্টল' : 'Install App'}</span>
      </button>

      <DownloadApkModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        language={lang}
      />
    </>
  );
};
