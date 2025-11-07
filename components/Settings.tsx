import React, { useState } from 'react';
import { CURRENCIES } from '../utils/currencies';
import { useLanguage } from '../contexts/LanguageContext';
import { LANGUAGES } from '../i18n/locales';
import { SearchIcon } from './icons/SearchIcon';

interface SettingsProps {
  currency: string;
  setCurrency: (currency: string) => void;
  language: string;
  setLanguage: (language: any) => void;
}

const Settings: React.FC<SettingsProps> = ({ currency, setCurrency, language, setLanguage }) => {
  const { t } = useLanguage();
  const [currencySearch, setCurrencySearch] = useState('');

  const filteredCurrencies = CURRENCIES.filter(
    c =>
      c.code.toLowerCase().includes(currencySearch.toLowerCase()) ||
      c.name.toLowerCase().includes(currencySearch.toLowerCase())
  );

  return (
    <div className="bg-slate-800/50 rounded-xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-slate-200 mb-4">{t('settingsTitle')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col space-y-2">
                <label htmlFor="currency-select" className="text-slate-400 font-medium">
                    {t('defaultCurrencyLabel')}
                </label>
                <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <SearchIcon />
                    </div>
                    <input
                        type="text"
                        placeholder={t('searchCurrencyPlaceholder')}
                        value={currencySearch}
                        onChange={(e) => setCurrencySearch(e.target.value)}
                        className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 pl-10 pr-4 py-2 mb-2"
                        aria-label={t('searchCurrencyPlaceholder')}
                    />
                </div>
                <select
                    id="currency-select"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 h-32"
                >
                    {filteredCurrencies.map((c) => (
                        <option key={c.code} value={c.code} className="p-2">
                            {c.code} - {c.name}
                        </option>
                    ))}
                </select>
            </div>
             <div className="flex flex-col space-y-2">
                <label htmlFor="language-select" className="text-slate-400 font-medium">
                    {t('languageLabel')}
                </label>
                <select
                    id="language-select"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-700 border-slate-600 text-slate-200 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                >
                    {LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                            {lang.name}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    </div>
  );
};

export default Settings;