import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import type { SystemEditor } from '../lib/editorState';
import { orNull } from '../lib/formUtils';
import type { SystemInput } from '../lib/types';
import { useI18n } from '../lib/i18n';

export function SystemForm({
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
  const { t } = useI18n();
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
    <Modal title={existing ? t('form.editSystem') : t('form.newSystem')} subtitle={t('form.systemSubtitle')} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body form-grid form-grid-single">
          <FormField label={t('common.nameRequired')}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.systemNamePlaceholder')} required autoFocus />
          </FormField>
          <FormField label={t('form.devUrl')}>
            <input className="input" type="url" value={devUrl} onChange={(e) => setDevUrl(e.target.value)} placeholder="https://dev.…" />
          </FormField>
          <FormField label={t('form.stagingUrl')}>
            <input className="input" type="url" value={stagingUrl} onChange={(e) => setStagingUrl(e.target.value)} placeholder="https://staging.…" />
          </FormField>
          <FormField label={t('form.productionUrl')}>
            <input className="input" type="url" value={productionUrl} onChange={(e) => setProductionUrl(e.target.value)} placeholder="https://…" />
          </FormField>
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim() || saving}>
            {saving ? t('common.saving') : existing ? t('common.saveChanges') : t('form.createSystem')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
