import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import type { TaskEditor } from '../lib/editorState';
import { orNull } from '../lib/formUtils';
import { PRIORITIES, TASK_TYPES, TEST_TYPES } from '../lib/types';
import type { BoardColumn, Priority, Severity, SystemItem, Task, TaskInput, TaskStatus } from '../lib/types';

export function TaskForm({
  editor,
  systems,
  columns,
  onClose,
  onSave,
  saving,
}: {
  editor: TaskEditor;
  systems: SystemItem[];
  columns: BoardColumn[];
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
  const [status, setStatus] = useState<TaskStatus>(existing?.status ?? (editor.mode === 'new' ? editor.status : columns[0]?.id ?? 'todo'));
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
          <FormField label="Title *" span>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be tested?" required autoFocus />
          </FormField>
          <FormField label="Task type">
            <select className="input" value={taskType} onChange={(e) => setTaskType(e.target.value as Task['taskType'])}>
              {TASK_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Test type">
            <select className="input" value={testType} onChange={(e) => setTestType(e.target.value as Task['testType'])}>
              {TEST_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="System">
            <select className="input" value={systemId} onChange={(e) => setSystemId(e.target.value)}>
              <option value="">No system</option>
              {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormField>
          <FormField label="Priority">
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Status">
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              {columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
            </select>
          </FormField>
          <FormField label="Due date">
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </FormField>
          <FormField label="External link" span>
            <input className="input" type="url" value={externalLink} onChange={(e) => setExternalLink(e.target.value)} placeholder="https://…" />
          </FormField>
          <FormField label="Description" span>
            <textarea className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Context, scope, acceptance criteria…" />
          </FormField>

          {isBug && (
            <>
              <div className="form-section-title field-span">Bug details</div>
              <FormField label="Severity">
                <select className="input" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="">Not set</option>
                  {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </FormField>
              <FormField label="Assigned dev">
                <input className="input" value={assigneeDev} onChange={(e) => setAssigneeDev(e.target.value)} placeholder="Who will fix it?" />
              </FormField>
              <FormField label="Steps to reproduce" span>
                <textarea className="input textarea" value={stepsToReproduce} onChange={(e) => setStepsToReproduce(e.target.value)} rows={4} placeholder={'1. …\n2. …\n3. …'} />
              </FormField>
              <FormField label="Expected result" span>
                <textarea className="input textarea" value={expectedResult} onChange={(e) => setExpectedResult(e.target.value)} rows={2} />
              </FormField>
              <FormField label="Actual result" span>
                <textarea className="input textarea" value={actualResult} onChange={(e) => setActualResult(e.target.value)} rows={2} />
              </FormField>
              <FormField label="Evidence URL" span>
                <input className="input" type="url" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="Screenshot, video or log link" />
              </FormField>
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
