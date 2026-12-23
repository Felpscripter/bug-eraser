import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormField } from './FormField';
import { Modal } from './Modal';
import { COLUMN_COLORS, columnColorHex } from '../lib/types';
import type { ColumnColor, ColumnInput } from '../lib/types';
import { useI18n } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';

export function ColumnForm({
  onClose,
  onSave,
  saving,
}: {
  onClose: () => void;
  onSave: (input: ColumnInput) => void;
  saving: boolean;
}) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColumnColor>('blue');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    onSave({ name: name.trim(), color });
  };

  return (
    <Modal title={t('form.newColumn')} subtitle={t('form.columnSubtitle')} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="modal-body form-grid form-grid-single">
          <FormField label={t('common.nameRequired')}>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('form.columnPlaceholder')}
              maxLength={60}
              required
              autoFocus
            />
          </FormField>
          <FormField label={t('form.color')}>
            <div className="color-swatches" role="radiogroup" aria-label={t('form.columnColor')}>
              {COLUMN_COLORS.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  role="radio"
                  aria-checked={color === entry.value}
                  aria-label={t(`color.${entry.value}` as MessageKey)}
                  title={t(`color.${entry.value}` as MessageKey)}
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
            {t('common.cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
            {saving ? t('common.saving') : t('form.createColumn')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
