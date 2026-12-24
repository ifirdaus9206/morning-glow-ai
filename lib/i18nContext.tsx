'use client';

import React, { createContext, useContext } from 'react';
import {
  getLanguageMeta,
  interpolate,
  TRANSLATIONS,
  type LanguageOption,
  type TranslationBundle,
} from './i18n';
import type { AppLanguage } from './types';

interface I18nContextValue {
  language: AppLanguage;
  meta: LanguageOption;
  t: TranslationBundle;
  setLanguage: (lang: AppLanguage) => void;
  fmt: (template: string, vars: Record<string, string | number>) => string;
}

const defaultMeta = getLanguageMeta('ms');

const I18nContext = createContext<I18nContextValue>({
  language: 'ms',
  meta: defaultMeta,
  t: TRANSLATIONS.ms,
  setLanguage: () => {},
  fmt: interpolate,
});

export function I18nProvider({
  language,
  onChangeLanguage,
  children,
}: {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  children: React.ReactNode;
}) {
  const meta = getLanguageMeta(language);
  const t = TRANSLATIONS[language] ?? TRANSLATIONS.ms;

  return (
    <I18nContext.Provider
      value={{
        language,
        meta,
        t,
        setLanguage: onChangeLanguage,
        fmt: interpolate,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
