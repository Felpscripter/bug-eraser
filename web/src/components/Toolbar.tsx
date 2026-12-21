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
}) {
  return (
    <div className="toolbar">
      <input
        className="input toolbar-search"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search tasks, systems, devs…"
        aria-label="Search tasks"
      />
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
        <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
          Clear filters
        </button>
      )}
      <span className="toolbar-count">
        {filteredCount} of {totalCount} task{totalCount === 1 ? '' : 's'}
      </span>
    </div>
  );
}
