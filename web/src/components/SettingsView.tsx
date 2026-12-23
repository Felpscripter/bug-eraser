import { useState } from 'react';
import { ColumnForm } from './ColumnForm';
import { SystemsSection } from './SystemsView';
import { CreateButton } from './CreateButton';
import { COLUMN_COLORS, columnColorHex } from '../lib/types';
import type { BoardColumn, ColumnInput, ColumnPatch, SystemItem, Task } from '../lib/types';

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
}) {
  const [creating, setCreating] = useState(false);

  return (
    <>
      <div className="systems-header">
        <h2 className="page-title">Settings</h2>
      </div>
      <section className="settings-section" aria-label="Board columns">
        <div className="settings-section-head">
          <h3>Board columns</h3>
          <CreateButton label="New column" onClick={() => setCreating(true)} />
        </div>
        <p className="settings-hint">
          Add, rename, recolor, reorder or remove the stages of your board.
          Deleting a column moves its tasks to the first column.
        </p>
        <div className="settings-list">
          {columns.map((column, index) => {
            const taskCount = tasks.filter((task) => task.status === column.id).length;
            return (
              <article key={column.id} className="settings-row">
                <span
                  className="column-dot"
                  style={{ background: columnColorHex(column.color) }}
                  aria-hidden="true"
                />
                <input
                  key={column.name}
                  className="settings-name"
                  defaultValue={column.name}
                  maxLength={60}
                  aria-label={`Rename ${column.name}`}
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== column.name) {
                      onUpdateColumn(column, { name });
                    } else {
                      e.target.value = column.name;
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') {
                      e.currentTarget.value = column.name;
                      e.currentTarget.blur();
                    }
                  }}
                />
                <span className="muted settings-count">
                  {taskCount} task{taskCount === 1 ? '' : 's'}
                </span>
                <div className="color-swatches" role="radiogroup" aria-label={`Color of ${column.name}`}>
                  {COLUMN_COLORS.map((entry) => (
                    <button
                      key={entry.value}
                      type="button"
                      role="radio"
                      aria-checked={column.color === entry.value}
                      aria-label={entry.label}
                      title={entry.label}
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
                    aria-label={`Move ${column.name} up`}
                    title="Move up"
                    disabled={index === 0}
                    onClick={() => onUpdateColumn(column, { position: index - 1 })}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 10 5-5 5 5" /></svg>
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-small"
                    aria-label={`Move ${column.name} down`}
                    title="Move down"
                    disabled={index === columns.length - 1}
                    onClick={() => onUpdateColumn(column, { position: index + 1 })}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-small"
                    disabled={columns.length <= 1}
                    title={columns.length <= 1 ? 'The board needs at least one column' : undefined}
                    onClick={() => onDeleteColumn(column)}
                  >
                    Delete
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
