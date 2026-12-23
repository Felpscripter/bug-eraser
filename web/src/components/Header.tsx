import { Logo } from './Logo';
import { useI18n } from '../lib/i18n';

export type View = 'home' | 'board' | 'settings';

export function Header({
  view,
  onViewChange,
  demoMode,
  loading,
  onHide,
  closing = false,
}: {
  view: View;
  onViewChange: (view: View) => void;
  demoMode: boolean;
  loading: boolean;
  onHide: () => void;
  closing?: boolean;
}) {
  const { t } = useI18n();
  return (
    <header className={`sidebar${closing ? ' sidebar-closing' : ''}`}>
      <div className="brand">
        <Logo />
        <h1>Bug Eraser</h1>
        <button
          type="button"
          className="sidebar-toggle"
          aria-label={t('sidebar.hide')}
          title={t('sidebar.hide')}
          onClick={onHide}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="M6 2.5v11" /></svg>
        </button>
      </div>
      <nav className="nav" aria-label={t('nav.main')}>
        <button type="button" className={`nav-btn${view === 'home' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('home')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2.5 7 5.5-4.5L13.5 7M4 6v7.5h8V6" /></svg>
          {t('nav.home')}
        </button>
        <button type="button" className={`nav-btn${view === 'board' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('board')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5v9M8 3.5v6M13.5 3.5v8" /></svg>
          {t('nav.board')}
        </button>
        <button type="button" className={`nav-btn${view === 'settings' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('settings')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.2" /><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6l1.4 1.4M11 11l1.4 1.4M12.4 3.6L11 5M5 11l-1.4 1.4" /></svg>
          {t('nav.settings')}
        </button>
      </nav>
      <div className="sidebar-spacer" />
      {demoMode && !loading && (
        <p className="demo-note" role="status">
          {t('sidebar.demo')}
        </p>
      )}
    </header>
  );
}
