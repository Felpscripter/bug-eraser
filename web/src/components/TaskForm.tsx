import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import type { TaskEditor } from '../lib/editorState';
import { orNull } from '../lib/formUtils';
import { ENVIRONMENTS, PRIORITIES, REPRODUCIBILITIES, TASK_TYPES, TEST_TYPES } from '../lib/types';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import type { BoardColumn, Environment, Priority, Reproducibility, Severity, SystemItem, Task, TaskInput, TaskStatus } from '../lib/types';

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
  const { t, columnName } = useI18n();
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
  const [environment, setEnvironment] = useState<string>(existing?.environment ?? '');
  const [reproducibility, setReproducibility] = useState<string>(existing?.reproducibility ?? '');
  const [buildVersion, setBuildVersion] = useState(existing?.buildVersion ?? '');
  const [deviceInfo, setDeviceInfo] = useState(existing?.deviceInfo ?? '');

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
      stepsToReproduce: orNull(stepsToReproduce),
      expectedResult: orNull(expectedResult),
      actualResult: orNull(actualResult),
      severity: severity !== '' ? (severity as Severity) : null,
      evidenceUrl: orNull(evidenceUrl),
      assigneeDev: orNull(assigneeDev),
      environment: environment !== '' ? (environment as Environment) : null,
      reproducibility: reproducibility !== '' ? (reproducibility as Reproducibility) : null,
      buildVersion: orNull(buildVersion),
      deviceInfo: orNull(deviceInfo),
    });
  };

  const taskTypeField = (
    <FormField label={t('form.taskType')}>
      <select className="input" value={taskType} onChange={(e) => setTaskType(e.target.value as Task['taskType'])}>
        {TASK_TYPES.map((o) => <option key={o.value} value={o.value}>{t(`taskType.${o.value}` as MessageKey)}</option>)}
      </select>
    </FormField>
  );

  const systemField = (
    <FormField label={t('detail.system')}>
      <select className="input" value={systemId} onChange={(e) => setSystemId(e.target.value)}>
        <option value="">{t('form.noSystem')}</option>
        {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </FormField>
  );

  const priorityField = (
    <FormField label={t('form.priority')}>
      <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
        {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{t(`priority.${o.value}` as MessageKey)}</option>)}
      </select>
    </FormField>
  );

  const statusField = (
    <FormField label={t('form.status')}>
      <select className="input" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
        {columns.map((column) => <option key={column.id} value={column.id}>{columnName(column)}</option>)}
      </select>
    </FormField>
  );

  return (
    <Modal title={existing ? t('detail.editTask') : t('board.newTask')} onClose={onClose} wide>
      <form onSubmit={submit}>
        <div className="modal-body form-grid">
          {isBug ? (
            <>
              <div className="form-section-title form-section-first field-span">{t('form.bugSectionBug')}</div>
              <FormField label={t('form.titleRequired')} span>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('form.bugTitlePlaceholder')} required autoFocus />
              </FormField>
              {taskTypeField}
              {systemField}
              <FormField label={t('form.environment')}>
                <select className="input" value={environment} onChange={(e) => setEnvironment(e.target.value)}>
                  <option value="">{t('form.notSet')}</option>
                  {ENVIRONMENTS.map((o) => <option key={o.value} value={o.value}>{t(`env.${o.value}` as MessageKey)}</option>)}
                </select>
              </FormField>
              <FormField label={t('form.severity')}>
                <select className="input" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="">{t('form.notSet')}</option>
                  {PRIORITIES.map((o) => <option key={o.value} value={o.value}>{t(`priority.${o.value}` as MessageKey)}</option>)}
                </select>
              </FormField>
              {priorityField}
              {statusField}

              <div className="form-section-title field-span">{t('form.bugSectionRepro')}</div>
              <FormField label={t('detail.steps')} span>
                <textarea className="input textarea" value={stepsToReproduce} onChange={(e) => setStepsToReproduce(e.target.value)} rows={4} placeholder={'1. …\n2. …\n3. …'} />
              </FormField>
              <FormField label={t('detail.expected')}>
                <textarea className="input textarea" value={expectedResult} onChange={(e) => setExpectedResult(e.target.value)} rows={3} />
              </FormField>
              <FormField label={t('detail.actual')}>
                <textarea className="input textarea" value={actualResult} onChange={(e) => setActualResult(e.target.value)} rows={3} />
              </FormField>
              <FormField label={t('form.frequency')}>
                <select className="input" value={reproducibility} onChange={(e) => setReproducibility(e.target.value)}>
                  <option value="">{t('form.notSet')}</option>
                  {REPRODUCIBILITIES.map((o) => <option key={o.value} value={o.value}>{t(`reproducibility.${o.value}` as MessageKey)}</option>)}
                </select>
              </FormField>

              <div className="form-section-title field-span">{t('form.bugSectionEvidence')}</div>
              <FormField label={t('form.evidenceUrl')} span>
                <input className="input" type="url" value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder={t('form.evidencePlaceholder')} />
              </FormField>
              <FormField label={t('form.buildVersion')}>
                <input className="input" value={buildVersion} onChange={(e) => setBuildVersion(e.target.value)} placeholder={t('form.buildPlaceholder')} maxLength={255} />
              </FormField>
              <FormField label={t('form.deviceInfo')}>
                <input className="input" value={deviceInfo} onChange={(e) => setDeviceInfo(e.target.value)} placeholder={t('form.devicePlaceholder')} maxLength={255} />
              </FormField>
              <FormField label={t('detail.assignedDev')}>
                <input className="input" value={assigneeDev} onChange={(e) => setAssigneeDev(e.target.value)} placeholder={t('form.assignedPlaceholder')} />
              </FormField>
              <FormField label={t('detail.dueDate')}>
                <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </FormField>
              <FormField label={t('detail.externalLink')} span>
                <input className="input" type="url" value={externalLink} onChange={(e) => setExternalLink(e.target.value)} placeholder="https://…" />
              </FormField>
            </>
          ) : (
            <>
              <FormField label={t('form.titleRequired')} span>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('form.titlePlaceholder')} required autoFocus />
              </FormField>
              {taskTypeField}
              <FormField label={t('form.testType')}>
                <select className="input" value={testType} onChange={(e) => setTestType(e.target.value as Task['testType'])}>
                  {TEST_TYPES.map((o) => <option key={o.value} value={o.value}>{t(`testType.${o.value}` as MessageKey)}</option>)}
                </select>
              </FormField>
              {systemField}
              {priorityField}
              {statusField}
              <FormField label={t('detail.dueDate')}>
                <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </FormField>
              <FormField label={t('detail.externalLink')} span>
                <input className="input" type="url" value={externalLink} onChange={(e) => setExternalLink(e.target.value)} placeholder="https://…" />
              </FormField>
              <FormField label={t('detail.description')} span>
                <textarea className="input textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder={t('form.descriptionPlaceholder')} />
              </FormField>
            </>
          )}
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={!title.trim() || saving}>
            {saving ? t('common.saving') : existing ? t('common.saveChanges') : isBug ? t('form.reportBug') : t('form.createTask')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
