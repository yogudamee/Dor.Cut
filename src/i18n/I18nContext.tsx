import React, { createContext, useContext } from 'react';
import { Locale, TRANSLATIONS, TranslationDict } from './translations';

interface I18nContextValue {
  locale: Locale;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  t: TRANSLATIONS.en,
});

export const I18nProvider: React.FC<{
  locale: Locale;
  children: React.ReactNode;
}> = ({ locale, children }) => {
  return (
    <I18nContext.Provider value={{ locale, t: TRANSLATIONS[locale] }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
