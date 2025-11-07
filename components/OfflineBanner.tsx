import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface OfflineBannerProps {
  isOnline: boolean;
  isSyncing: boolean;
}

const OfflineBanner: React.FC<OfflineBannerProps> = ({ isOnline, isSyncing }) => {
  const { t } = useLanguage();

  if (isOnline && !isSyncing) {
    return null;
  }
  
  const message = isSyncing ? t('statusSyncing') : t('statusOffline');
  const bgColor = isSyncing ? 'bg-green-500/20' : 'bg-amber-500/20';
  const textColor = isSyncing ? 'text-green-300' : 'text-amber-300';

  return (
    <div className={`w-full p-3 text-center rounded-lg ${bgColor} ${textColor} text-sm font-medium animate-fade-in`}>
      <p>{message}</p>
    </div>
  );
};

export default OfflineBanner;