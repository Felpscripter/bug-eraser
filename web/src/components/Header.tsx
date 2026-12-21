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
    <header className="header">
      <div className="header-inner">
        <div className="brand">
          <Logo />
          <div>
            <h1>Bug Eraser</h1>
            <p className="tagline">Find it. Report it. Erase it.</p>
          </div>
        </div>
        <nav className="nav" aria-label="Main">
          <button type="button" className={`nav-btn${view === 'board' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('board')}>
            Board
          </button>
          <button type="button" className={`nav-btn${view === 'systems' ? ' nav-btn-active' : ''}`} onClick={() => onViewChange('systems')}>
            Systems
          </button>
        </nav>
        {view === 'board' ? (
          <button type="button" className="btn btn-primary" onClick={onNewTask}>
            New task
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onNewSystem}>
            New system
          </button>
        )}
      </div>
      {demoMode && !loading && (
        <div className="demo-bar" role="status">
          Demo mode — the API is unreachable, so sample data is loaded and changes are kept only in this tab.
        </div>
      )}
    </header>
  );
}
