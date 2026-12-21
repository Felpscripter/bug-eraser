import { useState } from 'react';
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = (systemFilter ? 1 : 0) + (priorityFilter ? 1 : 0);

  return (
    <div className="toolbar">
      <div className="toolbar-row">
        <h2 className="page-title">Board</h2>
        <span className="toolbar-count">
          {filteredCount} of {totalCount}
        </span>
        <span className="toolbar-spacer" />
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
        <button
          type="button"
          className={`btn btn-ghost btn-filter${filtersOpen || activeFilters > 0 ? ' btn-filter-active' : ''}`}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          Filter
          {activeFilters > 0 && <span className="filter-count">{activeFilters}</span>}
        </button>
      </div>
      {filtersOpen && (
        <div className="toolbar-filters">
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
        </div>
      )}
    </div>
  );
}
