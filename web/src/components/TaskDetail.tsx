import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Modal } from './Modal';
import { bugReportMarkdown, copyText } from '../lib/bugReport';
import { checklistProgress, formatDue, isOverdue } from '../lib/taskUtils';
import { columnLabel } from '../lib/columns';
import { isPlaceholderUrl } from '../lib/url';
import { PRIORITIES, TASK_TYPES, TEST_TYPES, labelOf } from '../lib/types';
import type { BoardColumn, Id, Task } from '../lib/types';

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-field">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{children}</span>
    </div>
  );
}

export function TaskDetail({
  task,
  systemName,
  columns,
  onClose,
  onEdit,
  onDelete,
  onAddChecklist,
  onToggleChecklist,
  onEditChecklist,
  onDeleteChecklist,
  notify,
}: {
  task: Task;
  systemName: string | null;
  columns: BoardColumn[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddChecklist: (text: string) => void;
  onToggleChecklist: (itemId: Id, done: boolean) => void;
  onEditChecklist: (itemId: Id, text: string) => void;
  onDeleteChecklist: (itemId: Id) => void;
  notify: (message: string) => void;
}) {
  const [newItem, setNewItem] = useState('');
  const [editingItemId, setEditingItemId] = useState<Id | null>(null);
  const [editingText, setEditingText] = useState('');
  const progress = checklistProgress(task);
  const isBug = task.taskType === 'bug';

  const submitNewItem = (e: FormEvent) => {
    e.preventDefault();
    const text = newItem.trim();
    if (!text) return;
    onAddChecklist(text);
    setNewItem('');
  };

  const commitEdit = (itemId: Id) => {
    const text = editingText.trim();
    if (text) onEditChecklist(itemId, text);
    setEditingItemId(null);
  };

  const copyReport = async () => {
    const ok = await copyText(bugReportMarkdown(task, systemName, columns));
    notify(ok ? 'Bug report copied as Markdown.' : 'Could not copy automatically — your browser blocked it.');
  };

  return (
    <Modal title={task.title} subtitle={systemName ?? undefined} onClose={onClose} wide>
      <div className="modal-body">
        <p className="detail-meta">
          {[
            labelOf(TASK_TYPES, task.taskType),
            labelOf(TEST_TYPES, task.testType),
            `${labelOf(PRIORITIES, task.priority)} priority`,
            columnLabel(columns, task.status),
            ...(isBug && task.severity ? [`${labelOf(PRIORITIES, task.severity)} severity`] : []),
          ].join(' · ')}
        </p>

        <div className="detail-grid">
          <DetailField label="System">{systemName ?? '—'}</DetailField>
          <DetailField label="Due date">
            {task.dueDate ? (
              <span className={isOverdue(task) ? 'text-overdue' : undefined}>
                {formatDue(task.dueDate)}{isOverdue(task) ? ' (overdue)' : ''}
              </span>
            ) : '—'}
          </DetailField>
          {isBug && <DetailField label="Assigned dev">{task.assigneeDev ?? '—'}</DetailField>}
          <DetailField label="External link">
            {task.externalLink && !isPlaceholderUrl(task.externalLink) ? (
              <a href={task.externalLink} target="_blank" rel="noreferrer">Open link</a>
            ) : task.externalLink ? (
              <span title="Sample link — edit the task to set the real URL">Open link</span>
            ) : '—'}
          </DetailField>
        </div>

        {task.description && (
          <section className="detail-section">
            <h3>Description</h3>
            <p className="detail-text">{task.description}</p>
          </section>
        )}

        {isBug && (
          <section className="detail-section bug-section">
            <div className="section-header">
              <h3>Bug report</h3>
              <button type="button" className="btn btn-secondary btn-small" onClick={copyReport}>
                Copy as Markdown
              </button>
            </div>
            {task.stepsToReproduce && (
              <>
                <h4>Steps to reproduce</h4>
                <p className="detail-text">{task.stepsToReproduce}</p>
              </>
            )}
            {task.expectedResult && (
              <>
                <h4>Expected result</h4>
                <p className="detail-text">{task.expectedResult}</p>
              </>
            )}
            {task.actualResult && (
              <>
                <h4>Actual result</h4>
                <p className="detail-text">{task.actualResult}</p>
              </>
            )}
            {!task.stepsToReproduce && !task.expectedResult && !task.actualResult && (
              <p className="muted">No reproduction details yet.</p>
            )}
            {task.evidenceUrl && (
              <p className="detail-text">
                Evidence:{' '}
                {isPlaceholderUrl(task.evidenceUrl) ? (
                  <span title="Sample link — edit the task to set the real URL">{task.evidenceUrl}</span>
                ) : (
                  <a href={task.evidenceUrl} target="_blank" rel="noreferrer">{task.evidenceUrl}</a>
                )}
              </p>
            )}
          </section>
        )}

        <section className="detail-section">
          <div className="section-header">
            <h3>Checklist</h3>
            <span className="muted">{progress.done}/{progress.total} done</span>
          </div>
          {progress.total > 0 && (
            <div className="progress-track progress-track-large">
              <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
            </div>
          )}
          <ul className="checklist">
            {task.checklist.map((item) => (
              <li key={item.id} className={`checklist-item${item.done ? ' checklist-item-done' : ''}`}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={(e) => onToggleChecklist(item.id, e.target.checked)}
                  aria-label={`Mark "${item.text}" as ${item.done ? 'not done' : 'done'}`}
                />
                {editingItemId === item.id ? (
                  <input
                    className="input checklist-edit-input"
                    value={editingText}
                    autoFocus
                    onChange={(e) => setEditingText(e.target.value)}
                    onBlur={() => commitEdit(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit(item.id);
                      if (e.key === 'Escape') setEditingItemId(null);
                    }}
                  />
                ) : (
                  <span
                    className="checklist-text"
                    title="Click to edit"
                    onClick={() => {
                      setEditingItemId(item.id);
                      setEditingText(item.text);
                    }}
                  >
                    {item.text}
                  </span>
                )}
                <button
                  type="button"
                  className="icon-btn icon-btn-small"
                  aria-label={`Delete checklist item "${item.text}"`}
                  title="Delete item"
                  onClick={() => onDeleteChecklist(item.id)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
                </button>
              </li>
            ))}
            {task.checklist.length === 0 && <li className="muted checklist-empty">No items yet.</li>}
          </ul>
          <form className="checklist-add" onSubmit={submitNewItem}>
            <input
              className="input"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add item…"
              aria-label="New checklist item"
            />
            <button type="submit" className="btn btn-secondary" disabled={!newItem.trim()}>Add</button>
          </form>
        </section>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-danger-ghost" onClick={onDelete}>Delete task</button>
        <span className="footer-spacer" />
        <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        <button type="button" className="btn btn-primary" onClick={onEdit}>Edit task</button>
      </div>
    </Modal>
  );
}
