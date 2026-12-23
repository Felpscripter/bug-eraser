import { CreateButton } from './CreateButton';
import { PRIORITIES } from '../lib/types';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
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
  const { t, language } = useI18n();
  const number = (value: number) => new Intl.NumberFormat(language).format(value);
  return (
    <div className="toolbar">
      <div className="toolbar-row">
        <h2 className="page-title">{t('nav.board')}</h2>
        <span className="toolbar-count">
          {t('board.countOf', { filtered: number(filteredCount), total: number(totalCount) })}
        </span>
      </div>
      <div className="toolbar-filters">
        <div className="search-box">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          <input
            className="search-input"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('common.search')}
            aria-label={t('board.searchTasks')}
          />
        </div>
        <select className="input toolbar-select" value={systemFilter} onChange={(e) => onSystemFilterChange(e.target.value)} aria-label={t('board.filterSystem')}>
          <option value="">{t('board.allSystems')}</option>
          {systems.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select className="input toolbar-select" value={priorityFilter} onChange={(e) => onPriorityFilterChange(e.target.value)} aria-label={t('board.filterPriority')}>
          <option value="">{t('board.allPriorities')}</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>{t(`priority.${p.value}` as MessageKey)}</option>
          ))}
        </select>
        {hasFilters && (
          <button type="button" className="btn btn-ghost btn-small" onClick={onClearFilters}>
            {t('common.clear')}
          </button>
        )}
        <CreateButton label={t('board.newTask')} onClick={onNewTask} />
      </div>
    </div>
  );
}
