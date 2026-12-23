import { Modal } from './Modal';
import type { ConfirmState } from '../lib/editorState';
import { useI18n } from '../lib/i18n';

export function ConfirmDialog({ confirm, onClose }: { confirm: ConfirmState; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Modal title={confirm.title} onClose={onClose}>
      <div className="modal-body">
        <p className="detail-text">{confirm.message}</p>
      </div>
      <div className="modal-footer">
        <span className="footer-spacer" />
        <button type="button" className="btn btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
        <button type="button" className="btn btn-danger" onClick={confirm.onConfirm}>{confirm.actionLabel}</button>
      </div>
    </Modal>
  );
}
