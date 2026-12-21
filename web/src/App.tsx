import { useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent, FormEvent, ReactNode } from 'react';
import { api } from './api';
import { demoSystems, demoTasks } from './demo';
import {
  PRIORITIES,
  STATUSES,
  TASK_TYPES,
  TEST_TYPES,
  labelOf,
} from './types';
import type {
  Id,
  Priority,
  Severity,
  SystemInput,
  SystemItem,
  Task,
  TaskInput,
  TaskStatus,
} from './types';

function uid(prefix: string): Id {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDue(dueDate: string): string {
  const [y, m, d] = dueDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return dueDate;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.status === 'done') return false;
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return task.dueDate.slice(0, 10) < todayStr;
}

function checklistProgress(task: Task): { done: number; total: number; pct: number } {
  const total = task.checklist.length;
  const done = task.checklist.filter((i) => i.done).length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

function bugReportMarkdown(task: Task, systemName: string | null): string {
  const lines: string[] = [`## Bug: ${task.title}`, ''];
  const meta: [string, string | null][] = [
    ['System', systemName],
    ['Severity', task.severity ? labelOf(PRIORITIES, task.severity) : null],
    ['Priority', labelOf(PRIORITIES, task.priority)],
    ['Status', labelOf(STATUSES, task.status)],
    ['Test type', labelOf(TEST_TYPES, task.testType)],
    ['Assigned dev', task.assigneeDev],
    ['Evidence', task.evidenceUrl],
    ['External link', task.externalLink],
  ];
  for (const [key, value] of meta) {
    if (value) lines.push(`- **${key}:** ${value}`);
  }
  const section = (title: string, body: string | null) => {
    if (body) lines.push('', `### ${title}`, '', body);
  };
  section('Description', task.description);
  section('Steps to reproduce', task.stepsToReproduce);
  section('Expected result', task.expectedResult);
  section('Actual result', task.actualResult);
  if (task.checklist.length > 0) {
    lines.push('', '### Checklist', '');
    for (const item of task.checklist) lines.push(`- [${item.done ? 'x' : ' '}] ${item.text}`);
  }
  return lines.join('\n');
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 40 40" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="9" className="logo-bg" />
      <path d="M11 26.5 21.5 12a2.4 2.4 0 0 1 3.4-.4l4.6 3.4a2.4 2.4 0 0 1 .4 3.4L19.5 29H13a2 2 0 0 1-2-2.5Z" className="logo-eraser" />
      <path d="m21.5 12 8.4 6.4" className="logo-line" />
      <path d="M11 31.5h18" className="logo-line" />
    </svg>
  );
}

function Badge({ kind, value, children }: { kind: string; value: string; children: ReactNode }) {
  return <span className={`badge badge-${kind} badge-${kind}-${value}`}>{children}</span>;
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface ConfirmState {
  title: string;
  message: string;
  actionLabel: string;
  onConfirm: () => void;
}

type TaskEditor = { mode: 'new'; status: TaskStatus } | { mode: 'edit'; task: Task };
type SystemEditor = { mode: 'new' } | { mode: 'edit'; system: SystemItem };

function TaskCard({
  task,
  systemName,
  onOpen,
  onMove,
}: {
  task: Task;
  systemName: string | null;
  onOpen: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const progress = checklistProgress(task);
  const statusIndex = STATUSES.findIndex((s) => s.value === task.status);

  const onDragStart = (e: DragEvent) => {
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <article
      className="card"
      draggable
      onDragStart={onDragStart}
      onClick={onOpen}
      tabIndex={0}
      role="button"
      aria-label={`Open task: ${task.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
    >
      <div className="card-badges">
        <Badge kind="type" value={task.taskType}>{labelOf(TASK_TYPES, task.taskType)}</Badge>
        <Badge kind="test" value={task.testType}>{labelOf(TEST_TYPES, task.testType)}</Badge>
        <Badge kind="priority" value={task.priority}>{labelOf(PRIORITIES, task.priority)}</Badge>
      </div>
      <h3 className="card-title">{task.title}</h3>
      {systemName && <p className="card-system">{systemName}</p>}
      {progress.total > 0 && (
        <div className="card-progress" aria-label={`Checklist ${progress.done} of ${progress.total} done`}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
          <span className="progress-label">{progress.done}/{progress.total}</span>
        </div>
      )}
      <div className="card-footer">
        {task.dueDate ? (
          <span className={`card-due${isOverdue(task) ? ' card-due-overdue' : ''}`}>
            {isOverdue(task) ? 'Overdue · ' : 'Due '}{formatDue(task.dueDate)}
          </span>
        ) : (
          <span />
        )}
        <span className="card-move">
          <button
            type="button"
            className="move-btn"
            disabled={statusIndex <= 0}
            aria-label="Move to previous column"
            title="Move to previous column"
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5" /></svg>
          </button>
          <button
            type="button"
            className="move-btn"
            disabled={statusIndex >= STATUSES.length - 1}
            aria-label="Move to next column"
            title="Move to next column"
            onClick={(e) => {
              e.stopPropagation();
              onMove(1);
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </button>
        </span>
      </div>
    </article>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-field">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{children}</span>
    </div>
  );
}

function TaskDetail({
  task,
  systemName,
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
    const ok = await copyText(bugReportMarkdown(task, systemName));
    notify(ok ? 'Bug report copied as Markdown.' : 'Could not copy automatically — your browser blocked it.');
  };

  return (
    <Modal title={task.title} subtitle={systemName ?? undefined} onClose={onClose} wide>
      <div className="modal-body">
        <div className="card-badges">
          <Badge kind="type" value={task.taskType}>{labelOf(TASK_TYPES, task.taskType)}</Badge>
          <Badge kind="test" value={task.testType}>{labelOf(TEST_TYPES, task.testType)}</Badge>
          <Badge kind="priority" value={task.priority}>{labelOf(PRIORITIES, task.priority)} priority</Badge>
          <Badge kind="status" value={task.status}>{labelOf(STATUSES, task.status)}</Badge>
          {isBug && task.severity && (
            <Badge kind="severity" value={task.severity}>{labelOf(PRIORITIES, task.severity)} severity</Badge>
          )}
        </div>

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
            {task.externalLink ? (
              <a href={task.externalLink} target="_blank" rel="noreferrer">Open link</a>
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
                Copy bug report (Markdown)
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
              <p className="muted">No reproduction details yet. Edit the task to add steps, expected and actual results.</p>
            )}
            {task.evidenceUrl && (
              <p className="detail-text">
                Evidence: <a href={task.evidenceUrl} target="_blank" rel="noreferrer">{task.evidenceUrl}</a>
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
            {task.checklist.length === 0 && <li className="muted checklist-empty">No checklist items yet. Add the first test step below.</li>}
          </ul>
          <form className="checklist-add" onSubmit={submitNewItem}>
            <input
              className="input"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add a checklist item…"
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

function Field({ label, children, span }: { label: string; children: ReactNode; span?: boolean }) {
  return (
    <label className={`field${span ? ' field-span' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}

const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());

function TaskForm({
  editor,
  systems,
  onClose,
  onSave,
  saving,
}: {
  editor: TaskEditor;
  systems: SystemItem[];
  onClose: () => void;
  onSave: (input: TaskInput) => void;
  saving: boolean;
}) {
  const existing = editor.mode === 'edit' ? editor.task : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [taskType, setTaskType] = useState<Task['taskType']>(existing?.taskType ?? 'feature');
  const [testType, setTestType] = useState<Task['testType']>(existing?.testType ?? 'functional');
  const [systemId, setSystemId] = useState<string>(existing?.systemId ?? '');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'medium');
  const [status, setStatus] = useState<TaskStatus>(existing?.status ?? (editor.mode === 'new' ? editor.status : 'todo'));
  const [description, setDescription] = useState(existing?.description ?? '');
  const [externalLink, setExternalLink] = useState(existing?.externalLink ?? '');
  const [dueDate, setDueDate] = useState(existing?.dueDate?.slice(0, 10) ?? '');
  const [stepsToReproduce, setStepsToReproduce] = useState(existing?.stepsToReproduce ?? '');
  const [expectedResult, setExpectedResult] = useState(existing?.expectedResult ?? '');
  const [actualResult, setActualResult] = useState(existing?.actualResult ?? '');
  const [severity, setSeverity] = useState<string>(existing?.severity ?? '');
  const [evidenceUrl, setEvidenceUrl] = useState(existing?.evidenceUrl ?? '');
  const [assigneeDev, setAssigneeDev] = useState(existing?.assigneeDev ?? '');

  const isBug = taskType === 'bug';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    onSave({
      title: title.trim(),
      taskType,
      testType,
      systemId: systemId === '' ? null : systemId,
      priority,
      status,
      description: orNull(description),
      externalLink: orNull(externalLink),
      dueDate: orNull(dueDate),
      stepsToReproduce: isBug ? orNull(stepsToReproduce) : (existing?.stepsToReproduce ?? null),
      expectedResult: isBug ? orNull(expectedResult) : (existing?.expectedResult ?? null),
      actualResult: isBug ? orNull(actualResult) : (existing?.actualResult ?? null),
      severity: isBug && severity !== '' ? (severity as Severity) : isBug ? null : (existing?.severity ?? null),
      evidenceUrl: isBug ? orNull(evidenceUrl) : (existing?.evidenceUrl ?? null),
      assigneeDev: isBug ? orNull(assigneeDev) : (existing?.assigneeDev ?? null),
    });
  };

  return (
    <Modal title={existing ? 'Edit task' : 'New task'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <div className="modal-body form-grid">
          <Field label="Title *" span>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be tested?" required autoFocus />
          </Field>
          <Field label="Task type">
            <select className="input" value={taskType} onChange={(e) => setTaskType(e.target.value as Task['taskType'])}>
              {TASK_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Test type">
            <select className="input" value={testType} onChange={(e) => setTestType(e.target.value as Task['testType'])}>
              {TEST_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="System">
            <select className="input" value={systemId} onChange={(e) => setSystemId(e.target.value)}>
              <option value="">No system</option>
              {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              {STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Due date">
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          <Field label="External link" span>
            <input className="input" type="url" value={externalLink} onChange={(e) => setExternalLink(e.target.value)} placeholder="https://…" />
          </Field>
          <Field label="Description" span>
            <textarea className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Context, scope, acceptance criteria…" />
          </Field>

          {isBug && (
            <>
              <div className="form-section-title field-span">Bug details</div>
              <Field label="Severity">
                <select className="input" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="">Not set</option>
                  {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field label="Assigned dev">
                <input className="input" value={assigneeDev} onChange={(e) => setAssigneeDev(e.target.value)} placeholder="Who will fix it?" />
              </Field>
              <Field label="Steps to reproduce" span>
                <textarea className="input textarea" value={stepsToReproduce} onChange={(e) => setStepsToReproduce(e.target.value)} rows={4} placeholder={'1. …\n2. …\n3. …'} />
              </Field>
              <Field label="Expected result" span>
                <textarea className="input textarea" value={expectedResult} onChange={(e) => setExpectedResult(e.target.value)} rows={2} />
              </Field>
              <Field label="Actual result" span>
                <textarea className="input textarea" value={actualResult} onChange={(e) => setActualResult(e.target.value)} rows={2} />
              </Field>
              <Field label="Evidence URL" span>
                <input className="input" type="url" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="Screenshot, video or log link" />
              </Field>
            </>
          )}
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!title.trim() || saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SystemForm({
  editor,
  onClose,
  onSave,
  saving,
}: {
  editor: SystemEditor;
  onClose: () => void;
  onSave: (input: SystemInput) => void;
  saving: boolean;
}) {
  const existing = editor.mode === 'edit' ? editor.system : null;
  const [name, setName] = useState(existing?.name ?? '');
  const [devUrl, setDevUrl] = useState(existing?.devUrl ?? '');
  const [stagingUrl, setStagingUrl] = useState(existing?.stagingUrl ?? '');
  const [productionUrl, setProductionUrl] = useState(existing?.productionUrl ?? '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    onSave({ name: name.trim(), devUrl: orNull(devUrl), stagingUrl: orNull(stagingUrl), productionUrl: orNull(productionUrl) });
  };

  return (
    <Modal title={existing ? 'Edit system' : 'New system'} subtitle="Name and environment links for the system under test." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body form-grid form-grid-single">
          <Field label="Name *">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Storefront Web" required autoFocus />
          </Field>
          <Field label="Dev URL">
            <input className="input" type="url" value={devUrl} onChange={(e) => setDevUrl(e.target.value)} placeholder="https://dev.…" />
          </Field>
          <Field label="Staging URL">
            <input className="input" type="url" value={stagingUrl} onChange={(e) => setStagingUrl(e.target.value)} placeholder="https://staging.…" />
          </Field>
          <Field label="Production URL">
            <input className="input" type="url" value={productionUrl} onChange={(e) => setProductionUrl(e.target.value)} placeholder="https://…" />
          </Field>
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim() || saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Create system'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function App() {
  const [view, setView] = useState<'board' | 'systems'>('board');
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [systems, setSystems] = useState<SystemItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [search, setSearch] = useState('');
  const [systemFilter, setSystemFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<Id | null>(null);
  const [taskEditor, setTaskEditor] = useState<TaskEditor | null>(null);
  const [systemEditor, setSystemEditor] = useState<SystemEditor | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [loadedSystems, loadedTasks] = await Promise.all([api.listSystems(), api.listTasks()]);
        if (cancelled) return;
        setSystems(loadedSystems);
        setTasks(loadedTasks);
        setDemoMode(false);
      } catch {
        if (cancelled) return;
        setSystems(demoSystems());
        setTasks(demoTasks());
        setDemoMode(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const systemName = (systemId: Id | null): string | null =>
    systemId ? (systems.find((s) => s.id === systemId)?.name ?? null) : null;

  const selectedTask = selectedTaskId ? (tasks.find((t) => t.id === selectedTaskId) ?? null) : null;

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (systemFilter && task.systemId !== systemFilter) return false;
      if (priorityFilter && task.priority !== priorityFilter) return false;
      if (!query) return true;
      const haystack = [task.title, task.description ?? '', task.assigneeDev ?? '', systemName(task.systemId) ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, search, systemFilter, priorityFilter, systems]);

  const hasFilters = search.trim() !== '' || systemFilter !== '' || priorityFilter !== '';

  const patchTaskLocal = (taskId: Id, patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));

  const moveTask = async (task: Task, status: TaskStatus) => {
    if (task.status === status) return;
    const previous = task.status;
    patchTaskLocal(task.id, { status });
    if (demoMode) return;
    try {
      await api.updateTask(task.id, { status });
    } catch {
      patchTaskLocal(task.id, { status: previous });
      notify('Could not move the task — the API did not respond. The card was put back.');
    }
  };

  const moveTaskBy = (task: Task, direction: -1 | 1) => {
    const index = STATUSES.findIndex((s) => s.value === task.status);
    const next = STATUSES[index + direction];
    if (next) void moveTask(task, next.value);
  };

  const saveTask = async (input: TaskInput) => {
    if (!taskEditor || saving) return;
    setSaving(true);
    try {
      if (taskEditor.mode === 'new') {
        if (demoMode) {
          setTasks((prev) => [{ ...input, id: uid('task'), checklist: [] }, ...prev]);
        } else {
          const created = await api.createTask(input);
          if (created) setTasks((prev) => [created, ...prev]);
          else setTasks(await api.listTasks());
        }
        notify('Task created.');
      } else {
        const id = taskEditor.task.id;
        if (demoMode) {
          patchTaskLocal(id, input);
        } else {
          const updated = await api.updateTask(id, input);
          if (updated) {
            setTasks((prev) => prev.map((t) => (t.id === id ? { ...updated, checklist: updated.checklist.length ? updated.checklist : t.checklist } : t)));
          } else {
            patchTaskLocal(id, input);
          }
        }
        notify('Task saved.');
      }
      setTaskEditor(null);
    } catch {
      notify('Could not save the task — the API did not respond.');
    } finally {
      setSaving(false);
    }
  };

  const askDeleteTask = (task: Task) => {
    setConfirm({
      title: 'Delete task?',
      message: `"${task.title}" and its checklist will be permanently deleted.`,
      actionLabel: 'Delete task',
      onConfirm: () => {
        setConfirm(null);
        void (async () => {
          try {
            if (!demoMode) await api.deleteTask(task.id);
            setTasks((prev) => prev.filter((t) => t.id !== task.id));
            setSelectedTaskId(null);
            notify('Task deleted.');
          } catch {
            notify('Could not delete the task — the API did not respond.');
          }
        })();
      },
    });
  };

  const addChecklistItem = async (task: Task, text: string) => {
    const position = task.checklist.length;
    const tempId = uid('item');
    patchTaskLocal(task.id, {
      checklist: [...task.checklist, { id: tempId, text, done: false, origin: 'manual', position }],
    });
    if (demoMode) return;
    try {
      const result = await api.addChecklistItem(task.id, text, position);
      if (result && 'checklist' in result) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? result : t)));
      } else if (result) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === task.id ? { ...t, checklist: t.checklist.map((i) => (i.id === tempId ? result : i)) } : t,
          ),
        );
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, checklist: t.checklist.filter((i) => i.id !== tempId) } : t)),
      );
      notify('Could not add the checklist item — the API did not respond.');
    }
  };

  const updateChecklistItem = async (task: Task, itemId: Id, patch: { text?: string; done?: boolean }) => {
    const previous = task.checklist;
    patchTaskLocal(task.id, {
      checklist: task.checklist.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    });
    if (demoMode) return;
    try {
      const result = await api.updateChecklistItem(task.id, itemId, patch);
      if (result && 'checklist' in result) {
        setTasks((prev) => prev.map((t) => (t.id === task.id ? result : t)));
      }
    } catch {
      patchTaskLocal(task.id, { checklist: previous });
      notify('Could not update the checklist item — the API did not respond.');
    }
  };

  const deleteChecklistItem = async (task: Task, itemId: Id) => {
    const previous = task.checklist;
    patchTaskLocal(task.id, { checklist: task.checklist.filter((i) => i.id !== itemId) });
    if (demoMode) return;
    try {
      await api.deleteChecklistItem(task.id, itemId);
    } catch {
      patchTaskLocal(task.id, { checklist: previous });
      notify('Could not delete the checklist item — the API did not respond.');
    }
  };

  const saveSystem = async (input: SystemInput) => {
    if (!systemEditor || saving) return;
    setSaving(true);
    try {
      if (systemEditor.mode === 'new') {
        if (demoMode) {
          setSystems((prev) => [...prev, { ...input, id: uid('system') }]);
        } else {
          const created = await api.createSystem(input);
          if (created) setSystems((prev) => [...prev, created]);
          else setSystems(await api.listSystems());
        }
        notify('System created.');
      } else {
        const id = systemEditor.system.id;
        if (demoMode) {
          setSystems((prev) => prev.map((s) => (s.id === id ? { ...s, ...input } : s)));
        } else {
          const updated = await api.updateSystem(id, input);
          setSystems((prev) => prev.map((s) => (s.id === id ? (updated ?? { ...s, ...input }) : s)));
        }
        notify('System saved.');
      }
      setSystemEditor(null);
    } catch {
      notify('Could not save the system — the API did not respond.');
    } finally {
      setSaving(false);
    }
  };

  const askDeleteSystem = (system: SystemItem) => {
    const linked = tasks.filter((t) => t.systemId === system.id).length;
    setConfirm({
      title: 'Delete system?',
      message:
        linked > 0
          ? `"${system.name}" will be deleted. Its ${linked} linked task${linked === 1 ? '' : 's'} will stay on the board without a system.`
          : `"${system.name}" will be permanently deleted.`,
      actionLabel: 'Delete system',
      onConfirm: () => {
        setConfirm(null);
        void (async () => {
          try {
            if (!demoMode) await api.deleteSystem(system.id);
            setSystems((prev) => prev.filter((s) => s.id !== system.id));
            setTasks((prev) => prev.map((t) => (t.systemId === system.id ? { ...t, systemId: null } : t)));
            if (systemFilter === system.id) setSystemFilter('');
            notify('System deleted.');
          } catch {
            notify('Could not delete the system — the API did not respond.');
          }
        })();
      },
    });
  };

  const onDrop = (e: DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOverStatus(null);
    const taskId = e.dataTransfer.getData('text/plain');
    const task = tasks.find((t) => t.id === taskId);
    if (task) void moveTask(task, status);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <Logo />
            <div>
              <h1>Bug Eraser</h1>
              <p className="tagline">Find it. Report it. Erase it.</p>
            </div>
          </div>
          <nav className="nav" aria-label="Main">
            <button type="button" className={`nav-btn${view === 'board' ? ' nav-btn-active' : ''}`} onClick={() => setView('board')}>
              Board
            </button>
            <button type="button" className={`nav-btn${view === 'systems' ? ' nav-btn-active' : ''}`} onClick={() => setView('systems')}>
              Systems
            </button>
          </nav>
          {view === 'board' ? (
            <button type="button" className="btn btn-primary" onClick={() => setTaskEditor({ mode: 'new', status: 'todo' })}>
              New task
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setSystemEditor({ mode: 'new' })}>
              New system
            </button>
          )}
        </div>
        {demoMode && !loading && (
          <div className="demo-bar" role="status">
            Demo mode — the API is unreachable, so sample data is loaded and changes are kept only in this tab.
          </div>
        )}
      </header>

      <main className="main">
        {loading ? (
          <div className="loading" role="status">
            <div className="spinner" aria-hidden="true" />
            <p>Loading your board…</p>
          </div>
        ) : view === 'board' ? (
          <>
            <div className="toolbar">
              <input
                className="input toolbar-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks, systems, devs…"
                aria-label="Search tasks"
              />
              <select className="input toolbar-select" value={systemFilter} onChange={(e) => setSystemFilter(e.target.value)} aria-label="Filter by system">
                <option value="">All systems</option>
                {systems.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <select className="input toolbar-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
                <option value="">All priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
              {hasFilters && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setSearch('');
                    setSystemFilter('');
                    setPriorityFilter('');
                  }}
                >
                  Clear filters
                </button>
              )}
              <span className="toolbar-count">
                {filteredTasks.length} of {tasks.length} task{tasks.length === 1 ? '' : 's'}
              </span>
            </div>

            {tasks.length === 0 ? (
              <div className="empty-state">
                <h2>No tasks yet</h2>
                <p>Create your first test task and start erasing bugs.</p>
                <button type="button" className="btn btn-primary" onClick={() => setTaskEditor({ mode: 'new', status: 'todo' })}>
                  New task
                </button>
              </div>
            ) : (
              <div className="board">
                {STATUSES.map((column) => {
                  const columnTasks = filteredTasks.filter((t) => t.status === column.value);
                  return (
                    <section
                      key={column.value}
                      className={`column column-${column.value}${dragOverStatus === column.value ? ' column-dragover' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        setDragOverStatus(column.value);
                      }}
                      onDragLeave={() => setDragOverStatus((prev) => (prev === column.value ? null : prev))}
                      onDrop={(e) => onDrop(e, column.value)}
                      aria-label={`${column.label} column`}
                    >
                      <div className="column-header">
                        <span className="column-dot" aria-hidden="true" />
                        <h2>{column.label}</h2>
                        <span className="column-count">{columnTasks.length}</span>
                        <button
                          type="button"
                          className="icon-btn icon-btn-small column-add"
                          aria-label={`Add task to ${column.label}`}
                          title={`Add task to ${column.label}`}
                          onClick={() => setTaskEditor({ mode: 'new', status: column.value })}
                        >
                          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
                        </button>
                      </div>
                      <div className="column-cards">
                        {columnTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            systemName={systemName(task.systemId)}
                            onOpen={() => setSelectedTaskId(task.id)}
                            onMove={(direction) => moveTaskBy(task, direction)}
                          />
                        ))}
                        {columnTasks.length === 0 && (
                          <p className="column-empty">{hasFilters ? 'No tasks match the filters.' : 'Nothing here. Drag a card in or add a task.'}</p>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="systems-header">
              <div>
                <h2>Systems under test</h2>
                <p className="muted">Each system with its dev, staging and production links.</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setSystemEditor({ mode: 'new' })}>
                New system
              </button>
            </div>
            {systems.length === 0 ? (
              <div className="empty-state">
                <h2>No systems yet</h2>
                <p>Add the first system you test, with its environment links.</p>
                <button type="button" className="btn btn-primary" onClick={() => setSystemEditor({ mode: 'new' })}>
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
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => setSystemEditor({ mode: 'edit', system })}>
                          Edit
                        </button>
                        <button type="button" className="btn btn-danger-ghost btn-small" onClick={() => askDeleteSystem(system)}>
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="footer">
        <span>Bug Eraser — the QA hub.</span>
        <span className="muted">Find it. Report it. Erase it.</span>
      </footer>

      {selectedTask && !taskEditor && (
        <TaskDetail
          task={selectedTask}
          systemName={systemName(selectedTask.systemId)}
          onClose={() => setSelectedTaskId(null)}
          onEdit={() => setTaskEditor({ mode: 'edit', task: selectedTask })}
          onDelete={() => askDeleteTask(selectedTask)}
          onAddChecklist={(text) => void addChecklistItem(selectedTask, text)}
          onToggleChecklist={(itemId, done) => void updateChecklistItem(selectedTask, itemId, { done })}
          onEditChecklist={(itemId, text) => void updateChecklistItem(selectedTask, itemId, { text })}
          onDeleteChecklist={(itemId) => void deleteChecklistItem(selectedTask, itemId)}
          notify={notify}
        />
      )}

      {taskEditor && (
        <TaskForm editor={taskEditor} systems={systems} onClose={() => setTaskEditor(null)} onSave={(input) => void saveTask(input)} saving={saving} />
      )}

      {systemEditor && (
        <SystemForm editor={systemEditor} onClose={() => setSystemEditor(null)} onSave={(input) => void saveSystem(input)} saving={saving} />
      )}

      {confirm && (
        <Modal title={confirm.title} onClose={() => setConfirm(null)}>
          <div className="modal-body">
            <p className="detail-text">{confirm.message}</p>
          </div>
          <div className="modal-footer">
            <span className="footer-spacer" />
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={confirm.onConfirm}>{confirm.actionLabel}</button>
          </div>
        </Modal>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
