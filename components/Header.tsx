import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const Header: React.FC = () => {
  const { t } = useLanguage();
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-500">
        Voice Accountant
      </h1>
      <p className="mt-2 text-lg text-slate-400">
        {t('headerSubtitle')}
      </p>
    </header>
  );
};

export default Header;
