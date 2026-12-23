import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Modal } from './Modal';
import { bugReportMarkdown, copyText } from '../lib/bugReport';
import { checklistProgress, formatDue, isOverdue } from '../lib/taskUtils';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import { isPlaceholderUrl } from '../lib/url';
import { columnColorHex } from '../lib/types';
import type { BoardColumn, Id, Task } from '../lib/types';

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-row">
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
  const { t, language, columnName } = useI18n();
  const number = (value: number) => new Intl.NumberFormat(language).format(value);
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
    notify(ok ? t('toast.reportCopied') : t('toast.copyBlocked'));
  };

  const column = columns.find((entry) => entry.id === task.status);
  const hasDetails = Boolean(
    systemName ||
      task.dueDate ||
      task.externalLink ||
      (isBug && (task.assigneeDev || task.buildVersion || task.deviceInfo)),
  );

  return (
    <Modal title={task.title} onClose={onClose} wide>
      <div className="modal-body detail-body">
        <div className="detail-chips">
          <span className="detail-chip">
            {column && (
              <span
                className="column-dot"
                style={{ background: columnColorHex(column.color) }}
                aria-hidden="true"
              />
            )}
            {column ? columnName(column) : task.status}
          </span>
          <span className="detail-chip">
            {t('card.priority', { priority: t(`priority.${task.priority}` as MessageKey) })}
          </span>
          {isBug && task.severity && (
            <span className="detail-chip">
              {t('detail.severitySuffix', { severity: t(`priority.${task.severity}` as MessageKey) })}
            </span>
          )}
          {isBug && task.environment && (
            <span className="detail-chip">{t(`env.${task.environment}` as MessageKey)}</span>
          )}
          {isBug && task.reproducibility && (
            <span className="detail-chip">
              {t(`reproducibility.${task.reproducibility}` as MessageKey)}
            </span>
          )}
          <span className="detail-meta">
            {t(`taskType.${task.taskType}` as MessageKey)}
            {!isBug && (
              <>
                {' · '}
                {t(`testType.${task.testType}` as MessageKey)}
              </>
            )}
          </span>
        </div>

        {hasDetails && (
          <div className="detail-group">
            {systemName && <DetailRow label={t('detail.system')}>{systemName}</DetailRow>}
            {task.dueDate && (
              <DetailRow label={t('detail.dueDate')}>
                <span className={isOverdue(task) ? 'text-overdue' : undefined}>
                  {formatDue(task.dueDate, language)}
                  {isOverdue(task) ? ` (${t('detail.overdue')})` : ''}
                </span>
              </DetailRow>
            )}
            {isBug && task.assigneeDev && (
              <DetailRow label={t('detail.assignedDev')}>{task.assigneeDev}</DetailRow>
            )}
            {isBug && task.buildVersion && (
              <DetailRow label={t('form.buildVersion')}>{task.buildVersion}</DetailRow>
            )}
            {isBug && task.deviceInfo && (
              <DetailRow label={t('form.deviceInfo')}>{task.deviceInfo}</DetailRow>
            )}
            {task.externalLink && (
              <DetailRow label={t('detail.externalLink')}>
                {!isPlaceholderUrl(task.externalLink) ? (
                  <a href={task.externalLink} target="_blank" rel="noreferrer">{t('detail.openLink')}</a>
                ) : (
                  <span title={t('detail.sampleLink')}>{t('detail.openLink')}</span>
                )}
              </DetailRow>
            )}
          </div>
        )}

        {task.description && (
          <section className="detail-section">
            <h3>{t('detail.description')}</h3>
            <p className="detail-text">{task.description}</p>
          </section>
        )}

        {isBug && (
          <section className="detail-section">
            <div className="section-header">
              <h3>{t('detail.bugReport')}</h3>
              <button type="button" className="btn btn-secondary btn-small" onClick={copyReport}>
                {t('detail.copyMarkdown')}
              </button>
            </div>
            <div className="detail-group detail-group-padded">
            {task.stepsToReproduce && (
              <>
                <h4>{t('detail.steps')}</h4>
                <p className="detail-text">{task.stepsToReproduce}</p>
              </>
            )}
            {task.expectedResult && (
              <>
                <h4>{t('detail.expected')}</h4>
                <p className="detail-text">{task.expectedResult}</p>
              </>
            )}
            {task.actualResult && (
              <>
                <h4>{t('detail.actual')}</h4>
                <p className="detail-text">{task.actualResult}</p>
              </>
            )}
            {!task.stepsToReproduce && !task.expectedResult && !task.actualResult && (
              <p className="muted">{t('detail.noRepro')}</p>
            )}
            {task.evidenceUrl && (
              <p className="detail-text">
                {t('detail.evidence')}:{' '}
                {isPlaceholderUrl(task.evidenceUrl) ? (
                  <span title={t('detail.sampleLink')}>{task.evidenceUrl}</span>
                ) : (
                  <a href={task.evidenceUrl} target="_blank" rel="noreferrer">{task.evidenceUrl}</a>
                )}
              </p>
            )}
            </div>
          </section>
        )}

        <section className="detail-section">
          <div className="section-header">
            <h3>{t('detail.checklist')}</h3>
            <span className="muted">{t('detail.doneCount', { done: number(progress.done), total: number(progress.total) })}</span>
          </div>
          <div className="detail-group detail-group-padded">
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
                  aria-label={t(item.done ? 'detail.markNotDone' : 'detail.markDone', { item: item.text })}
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
                    title={t('detail.clickEdit')}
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
                  aria-label={t('detail.deleteItemAria', { item: item.text })}
                  title={t('detail.deleteItem')}
                  onClick={() => onDeleteChecklist(item.id)}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
                </button>
              </li>
            ))}
            {task.checklist.length === 0 && <li className="muted checklist-empty">{t('detail.noItems')}</li>}
          </ul>
          <form className="checklist-add" onSubmit={submitNewItem}>
            <input
              className="input"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder={t('detail.addItem')}
              aria-label={t('detail.newItem')}
            />
            <button type="submit" className="btn btn-secondary" disabled={!newItem.trim()}>{t('common.add')}</button>
          </form>
          </div>
        </section>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-danger-ghost" onClick={onDelete}>{t('detail.deleteTask')}</button>
        <span className="footer-spacer" />
        <button type="button" className="btn btn-ghost" onClick={onClose}>{t('common.close')}</button>
        <button type="button" className="btn btn-primary" onClick={onEdit}>{t('detail.editTask')}</button>
      </div>
    </Modal>
  );
}
