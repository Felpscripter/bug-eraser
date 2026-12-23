import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { LANGUAGES, LOCALES } from './locales';
import type { Language, MessageKey } from './locales';
import type { BoardColumn } from './types';

export type { Language, MessageKey };

export type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
  taskCount: (count: number) => string;
  columnName: (column: BoardColumn) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function initialLanguage(): Language {
  const saved = window.localStorage.getItem('bug-eraser-language');
  return LANGUAGES.some((entry) => entry.value === saved) ? (saved as Language) : 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  useEffect(() => {
    const entry = LANGUAGES.find((item) => item.value === language);
    document.documentElement.lang = language;
    document.documentElement.dir = entry?.dir ?? 'ltr';
    window.localStorage.setItem('bug-eraser-language', language);
  }, [language]);

  const t = useCallback<Translate>(
    (key, params) => {
      let text: string = LOCALES[language][key] ?? LOCALES.en[key] ?? key;
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
      }
      return text;
    },
    [language],
  );

  const taskCount = useCallback(
    (count: number) => {
      const category = new Intl.PluralRules(language).select(count);
      const key = (
        category === 'zero'
          ? 'tasks.zero'
          : category === 'one'
            ? 'tasks.one'
            : category === 'two'
              ? 'tasks.two'
              : category === 'few'
                ? 'tasks.few'
                : category === 'many'
                  ? 'tasks.many'
                  : 'tasks.other'
      ) as MessageKey;
      return t(key, { count: new Intl.NumberFormat(language).format(count) });
    },
    [language, t],
  );

  const columnName = useCallback((column: BoardColumn) => column.name, []);

  const value = useMemo(
    () => ({ language, setLanguage, t, taskCount, columnName }),
    [language, t, taskCount, columnName],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within LanguageProvider');
  return context;
}
