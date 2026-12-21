import { CreateButton } from './CreateButton';
import { PRIORITIES } from '../lib/types';
import type { SystemItem } from '../lib/types';

export function Toolbar({
  search,
  onSearchChange,
  systemFilter,
  onSystemFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  systems,
  hasFilters,
  onClearFilters,
  filteredCount,
  totalCount,
  onNewTask,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  systemFilter: string;
  onSystemFilterChange: (value: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (value: string) => void;
  systems: SystemItem[];
  hasFilters: boolean;
  onClearFilters: () => void;
  filteredCount: number;
  totalCount: number;
  onNewTask: () => void;
}) {
  return (
    <div className="toolbar">
      <div className="toolbar-row">
        <h2 className="page-title">Board</h2>
        <span className="toolbar-count">
          {filteredCount} of {totalCount}
        </span>
      </div>
      <div className="toolbar-filters">
        <div className="search-box">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          <input
            className="search-input"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search tasks"
          />
        </div>
        <select className="input toolbar-select" value={systemFilter} onChange={(e) => onSystemFilterChange(e.target.value)} aria-label="Filter by system">
          <option value="">All systems</option>
          {systems.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select className="input toolbar-select" value={priorityFilter} onChange={(e) => onPriorityFilterChange(e.target.value)} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        {hasFilters && (
          <button type="button" className="btn btn-ghost btn-small" onClick={onClearFilters}>
            Clear
          </button>
        )}
        <CreateButton label="New task" onClick={onNewTask} />
      </div>
    </div>
  );
}
