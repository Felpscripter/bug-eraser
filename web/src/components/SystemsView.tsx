import { CreateButton } from './CreateButton';
import type { SystemItem, Task } from '../lib/types';
import { isPlaceholderUrl } from '../lib/url';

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
        <h2 className="page-title">Systems</h2>
        <span className="toolbar-count">{systems.length}</span>
      </div>
      <div className="toolbar-filters systems-toolbar">
        <CreateButton label="New system" onClick={onNewSystem} />
      </div>
      {systems.length === 0 ? (
        <div className="empty-state">
          <h2>No systems yet</h2>
          <p>Add the first system you test.</p>
        </div>
      ) : (
        <div className="systems-list">
          {systems.map((system) => {
            const taskCount = tasks.filter((t) => t.systemId === system.id).length;
            const envs: [string, string | null][] = [
              ['Dev', system.devUrl],
              ['Staging', system.stagingUrl],
              ['Production', system.productionUrl],
            ];
            return (
              <article key={system.id} className="system-row">
                <div className="system-main">
                  <h3>{system.name}</h3>
                  <span className="muted">{taskCount} task{taskCount === 1 ? '' : 's'}</span>
                </div>
                <div className="env-links">
                  {envs.map(([label, url]) =>
                    url && !isPlaceholderUrl(url) ? (
                      <a key={label} href={url} target="_blank" rel="noreferrer" className="env-link" title={url}>
                        {label}
                      </a>
                    ) : (
                      <span
                        key={label}
                        className={`env-link${url ? '' : ' env-link-off'}`}
                        title={url ? `Sample ${label} link — edit the system to set the real URL` : `${label} not set`}
                      >
                        {label}
                      </span>
                    ),
                  )}
                </div>
                <div className="system-actions">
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
