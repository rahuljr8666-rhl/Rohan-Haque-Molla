import React, { createContext, useState, useContext, ReactNode, useMemo, useEffect } from 'react';
import { translations } from '../i18n/locales';

type Language = 'en' | 'es' | 'fr' | 'jp' | 'de' | 'hi' | 'pt' | 'zh' | 'ru' | 'it' | 'ko' | 'ar' | 'tr' | 'id';

type Translations = typeof translations.en;

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: keyof Translations, replacements?: Record<string, string>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const getInitialLanguage = (): Language => {
    const savedLang = localStorage.getItem('voice-accountant-language');
    if (savedLang && Object.keys(translations).includes(savedLang)) {
        return savedLang as Language;
    }
    const browserLang = navigator.language.split('-')[0];
    if (Object.keys(translations).includes(browserLang)) {
        return browserLang as Language;
    }
    return 'en';
};


export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    localStorage.setItem('voice-accountant-language', language);
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = useMemo(() => (key: keyof Translations, replacements?: Record<string, string>): string => {
    let translation = (translations as any)[language][key] || translations.en[key];
    if (replacements) {
        Object.entries(replacements).forEach(([key, value]) => {
            translation = translation.replace(`{${key}}`, value);
        });
    }
    return translation;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};