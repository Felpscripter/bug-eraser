import type { SystemItem, Task } from '../lib/types';

export function SystemsView({
  systems,
  tasks,
  onNewSystem,
  onEditSystem,
  onDeleteSystem,
}: {
  systems: SystemItem[];
  tasks: Task[];
  onNewSystem: () => void;
  onEditSystem: (system: SystemItem) => void;
  onDeleteSystem: (system: SystemItem) => void;
}) {
  return (
    <>
      <div className="systems-header">
        <div>
          <h2>Systems under test</h2>
          <p className="muted">Each system with its dev, staging and production links.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNewSystem}>
          New system
        </button>
      </div>
      {systems.length === 0 ? (
        <div className="empty-state">
          <h2>No systems yet</h2>
          <p>Add the first system you test, with its environment links.</p>
          <button type="button" className="btn btn-primary" onClick={onNewSystem}>
            New system
          </button>
        </div>
      ) : (
        <div className="systems-grid">
          {systems.map((system) => {
            const taskCount = tasks.filter((t) => t.systemId === system.id).length;
            const envs: [string, string | null][] = [
              ['Dev', system.devUrl],
              ['Staging', system.stagingUrl],
              ['Production', system.productionUrl],
            ];
            return (
              <article key={system.id} className="system-card">
                <div className="system-card-header">
                  <h3>{system.name}</h3>
                  <span className="muted">{taskCount} task{taskCount === 1 ? '' : 's'}</span>
                </div>
                <ul className="env-list">
                  {envs.map(([label, url]) => (
                    <li key={label}>
                      <span className={`env-label env-${label.toLowerCase()}`}>{label}</span>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer" className="env-link">{url}</a>
                      ) : (
                        <span className="muted">Not set</span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="system-card-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => onEditSystem(system)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger-ghost btn-small" onClick={() => onDeleteSystem(system)}>
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
