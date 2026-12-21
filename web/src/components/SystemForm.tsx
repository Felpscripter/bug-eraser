import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import type { SystemEditor } from '../lib/editorState';
import { orNull } from '../lib/formUtils';
import type { SystemInput } from '../lib/types';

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
          <FormField label="Name *">
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Storefront Web" required autoFocus />
          </FormField>
          <FormField label="Dev URL">
            <input className="input" type="url" value={devUrl} onChange={(e) => setDevUrl(e.target.value)} placeholder="https://dev.…" />
          </FormField>
          <FormField label="Staging URL">
            <input className="input" type="url" value={stagingUrl} onChange={(e) => setStagingUrl(e.target.value)} placeholder="https://staging.…" />
          </FormField>
          <FormField label="Production URL">
            <input className="input" type="url" value={productionUrl} onChange={(e) => setProductionUrl(e.target.value)} placeholder="https://…" />
          </FormField>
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
