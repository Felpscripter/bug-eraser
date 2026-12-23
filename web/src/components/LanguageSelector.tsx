import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { LANGUAGES } from '../lib/locales';

export function LanguageSelector() {
  const { language, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((entry) => entry.value === language) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="language-selector" ref={rootRef}>
      <button
        type="button"
        className="language-toggle"
        aria-label={t('language.label')}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={t('language.label')}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.2" />
          <path d="M1.8 8h12.4M8 1.8c1.7 1.7 2.5 3.8 2.5 6.2S9.7 12.5 8 14.2c-1.7-1.7-2.5-3.8-2.5-6.2S6.3 3.5 8 1.8Z" />
        </svg>
        <span>{current.shortCode}</span>
      </button>
      {open && (
        <div className="language-menu" role="listbox" aria-label={t('language.label')}>
          {LANGUAGES.map((entry) => (
            <button
              key={entry.value}
              type="button"
              role="option"
              aria-selected={entry.value === language}
              lang={entry.value}
              dir={entry.dir}
              className={`language-option${entry.value === language ? ' language-option-active' : ''}`}
              onClick={() => {
                setLanguage(entry.value);
                setOpen(false);
              }}
            >
              <span className="language-option-name">{entry.nativeName}</span>
              <span className="language-option-code">{entry.shortCode}</span>
              <span className="language-option-check" aria-hidden="true">
                {entry.value === language ? (
                  <svg viewBox="0 0 16 16"><path d="m3 8.5 3.2 3L13 4.5" /></svg>
                ) : null}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
