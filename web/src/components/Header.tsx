import { Logo } from './Logo';

export type View = 'board' | 'systems';

export function Header({
  view,
  onViewChange,
  demoMode,
  loading,
  onNewTask,
  onNewSystem,
}: {
  view: View;
  onViewChange: (view: View) => void;
  demoMode: boolean;
  loading: boolean;
  onNewTask: () => void;
  onNewSystem: () => void;
}) {
  return (
    <header className="sidebar">
      <div className="brand">
        <Logo />
        <h1>Bug Eraser</h1>
      </div>
      {view === 'board' ? (
        <button type="button" className="btn btn-primary btn-new" onClick={onNewTask}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
          New task
        </button>
      ) : (
        <button type="button" className="btn btn-primary btn-new" onClick={onNewSystem}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
          New system
        </button>
      )}
      <nav className="nav" aria-label="Main">
        <button type="button" className={`nav-btn${view === 'board' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('board')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5v9M8 3.5v6M13.5 3.5v8" /></svg>
          Board
        </button>
        <button type="button" className={`nav-btn${view === 'systems' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('systems')}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="4.5" rx="1.5" /><rect x="2.5" y="9" width="11" height="4.5" rx="1.5" /></svg>
          Systems
        </button>
      </nav>
      <div className="sidebar-spacer" />
      {demoMode && !loading && (
        <p className="demo-note" role="status">
          Demo mode — sample data, changes stay in this tab.
        </p>
      )}
    </header>
  );
}
