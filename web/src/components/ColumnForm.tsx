import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import { COLUMN_COLORS, columnColorHex } from '../lib/types';
import type { ColumnColor, ColumnInput } from '../lib/types';

export function ColumnForm({
  onClose,
  onSave,
  saving,
}: {
  onClose: () => void;
  onSave: (input: ColumnInput) => void;
  saving: boolean;
}) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColumnColor>('blue');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    onSave({ name: name.trim(), color });
  };

  return (
    <Modal title="New column" subtitle="A new stage on the board, after the last column." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body form-grid form-grid-single">
          <FormField label="Name *">
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Blocked, Waiting on dev, QA pass…"
              maxLength={60}
              required
              autoFocus
            />
          </FormField>
          <FormField label="Color">
            <div className="color-swatches" role="radiogroup" aria-label="Column color">
              {COLUMN_COLORS.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  role="radio"
                  aria-checked={color === entry.value}
                  aria-label={entry.label}
                  title={entry.label}
                  className={`color-swatch${color === entry.value ? ' color-swatch-selected' : ''}`}
                  style={{ background: columnColorHex(entry.value) }}
                  onClick={() => setColor(entry.value)}
                />
              ))}
            </div>
          </FormField>
        </div>
        <div className="modal-footer">
          <span className="footer-spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
            {saving ? 'Saving…' : 'Create column'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
