import { useI18n } from '../lib/i18n';

export type Theme = 'dark' | 'light';

export function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  const next = theme === 'dark' ? 'light' : 'dark';
  const label = t('theme.switch', { theme: t(next === 'light' ? 'theme.light' : 'theme.dark') });
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      {theme === 'dark' ? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13.2 10.6A5.8 5.8 0 1 1 5.4 2.8a4.7 4.7 0 0 0 7.8 7.8Z" />
        </svg>
      )}
    </button>
  );
}
