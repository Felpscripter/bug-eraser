import { useState } from 'react';
import { ColumnForm } from './ColumnForm';
import { SystemsSection } from './SystemsView';
import { CreateButton } from './CreateButton';
import { COLUMN_COLORS, columnColorHex } from '../lib/types';
import type { BoardColumn, ColumnInput, ColumnPatch, SystemItem, Task } from '../lib/types';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import { WALLPAPERS } from '../lib/wallpaper';
import type { Wallpaper } from '../lib/wallpaper';

export function SettingsView({
  columns,
  systems,
  tasks,
  saving,
  onCreateColumn,
  onUpdateColumn,
  onDeleteColumn,
  onNewSystem,
  onEditSystem,
  onDeleteSystem,
  wallpaper,
  onWallpaperChange,
}: {
  columns: BoardColumn[];
  systems: SystemItem[];
  tasks: Task[];
  saving: boolean;
  onCreateColumn: (input: ColumnInput) => void;
  onUpdateColumn: (column: BoardColumn, patch: ColumnPatch) => void;
  onDeleteColumn: (column: BoardColumn) => void;
  onNewSystem: () => void;
  onEditSystem: (system: SystemItem) => void;
  onDeleteSystem: (system: SystemItem) => void;
  wallpaper: Wallpaper;
  onWallpaperChange: (wallpaper: Wallpaper) => void;
}) {
  const { t, taskCount, columnName, language } = useI18n();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <div className="systems-header">
        <h2 className="page-title">{t('nav.settings')}</h2>
      </div>
      <section className="settings-section" aria-label={t('settings.appearance')}>
        <div className="settings-section-head">
          <h3>{t('settings.appearance')}</h3>
        </div>
        <p className="settings-hint">{t('settings.wallpaperHint')}</p>
        <div className="wallpaper-picker" role="radiogroup" aria-label={t('settings.appearance')}>
          {WALLPAPERS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={wallpaper === option}
              className={`wallpaper-option${wallpaper === option ? ' wallpaper-option-selected' : ''}`}
              onClick={() => onWallpaperChange(option)}
            >
              <span className={`wallpaper-preview wallpaper-preview-${option}`} aria-hidden="true" />
              <span className="wallpaper-option-label">
                {t(`wallpaper.${option}` as MessageKey)}
                {wallpaper === option && <span className="wallpaper-check" aria-hidden="true">✓</span>}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section" aria-label={t('settings.boardColumns')}>
        <div className="settings-section-head">
          <h3>{t('settings.boardColumns')}</h3>
          <CreateButton label={t('form.newColumn')} onClick={() => setCreating(true)} />
        </div>
        <p className="settings-hint">{t('settings.columnsHint')}</p>
        <div className="settings-list">
          {columns.map((column, index) => {
            const count = tasks.filter((task) => task.status === column.id).length;
            const displayName = columnName(column);
            return (
              <article key={column.id} className="settings-row">
                <span
                  className="column-dot"
                  style={{ background: columnColorHex(column.color) }}
                  aria-hidden="true"
                />
                <input
                  key={`${language}-${column.name}`}
                  className="settings-name"
                  defaultValue={displayName}
                  maxLength={60}
                  aria-label={t('settings.renameColumn', { column: displayName })}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== column.name && name !== displayName) {
                      onUpdateColumn(column, { name });
                    } else {
                      e.target.value = displayName;
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') {
                      e.currentTarget.value = displayName;
                      e.currentTarget.blur();
                    }
                  }}
                />
                <span className="muted settings-count">{taskCount(count)}</span>
                <div className="color-swatches" role="radiogroup" aria-label={t('settings.colorOf', { column: displayName })}>
                  {COLUMN_COLORS.map((entry) => (
                    <button
                      key={entry.value}
                      type="button"
                      role="radio"
                      aria-checked={column.color === entry.value}
                      aria-label={t(`color.${entry.value}` as MessageKey)}
                      title={t(`color.${entry.value}` as MessageKey)}
                      className={`color-swatch color-swatch-small${column.color === entry.value ? ' color-swatch-selected' : ''}`}
                      style={{ background: columnColorHex(entry.value) }}
                      onClick={() => {
                        if (column.color !== entry.value) {
                          onUpdateColumn(column, { color: entry.value });
                        }
                      }}
                    />
                  ))}
                </div>
                <div className="settings-actions">
                  <button
                    type="button"
                    className="icon-btn icon-btn-small"
                    aria-label={t('settings.moveUpAria', { column: displayName })}
                    title={t('settings.moveUp')}
                    disabled={index === 0}
                    onClick={() => onUpdateColumn(column, { position: index - 1 })}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 10 5-5 5 5" /></svg>
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-small"
                    aria-label={t('settings.moveDownAria', { column: displayName })}
                    title={t('settings.moveDown')}
                    disabled={index === columns.length - 1}
                    onClick={() => onUpdateColumn(column, { position: index + 1 })}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-small"
                    disabled={columns.length <= 1}
                    title={columns.length <= 1 ? t('settings.lastColumn') : undefined}
                    onClick={() => onDeleteColumn(column)}
                  >
                    {t('common.delete')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <SystemsSection
        systems={systems}
        tasks={tasks}
        onNewSystem={onNewSystem}
        onEditSystem={onEditSystem}
        onDeleteSystem={onDeleteSystem}
      />

      {creating && (
        <ColumnForm
          saving={saving}
          onClose={() => setCreating(false)}
          onSave={(input) => {
            setCreating(false);
            onCreateColumn(input);
          }}
        />
      )}
    </>
  );
}
