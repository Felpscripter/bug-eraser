import { Logo } from './Logo';

export type View = 'board' | 'systems' | 'settings';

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
  return (
    <header className={`sidebar${closing ? ' sidebar-closing' : ''}`}>
      <div className="brand">
        <Logo />
        <h1>Bug Eraser</h1>
        <button
          type="button"
          className="sidebar-toggle"
          aria-label="Hide sidebar"
          title="Hide sidebar"
          onClick={onHide}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="M6 2.5v11" /></svg>
        </button>
      </div>
      <nav className="nav" aria-label="Main">
        <button type="button" className={`nav-btn${view === 'board' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('board')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5v9M8 3.5v6M13.5 3.5v8" /></svg>
          Board
        </button>
        <button type="button" className={`nav-btn${view === 'systems' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('systems')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4.5" rx="1.5" /><rect x="2.5" y="9" width="11" height="4.5" rx="1.5" /></svg>
          Systems
        </button>
        <button type="button" className={`nav-btn${view === 'settings' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('settings')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.2" /><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6l1.4 1.4M11 11l1.4 1.4M12.4 3.6L11 5M5 11l-1.4 1.4" /></svg>
          Settings
        </button>
      </nav>
      <div className="sidebar-spacer" />
      {demoMode && !loading && (
        <p className="demo-note" role="status">
          Demo mode — sample data saved in this browser.
        </p>
      )}
    </header>
  );
}
