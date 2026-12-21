import { Modal } from './Modal';
import type { ConfirmState } from '../lib/editorState';

export function ConfirmDialog({ confirm, onClose }: { confirm: ConfirmState; onClose: () => void }) {
  return (
    <Modal title={confirm.title} onClose={onClose}>
      <div className="modal-body">
        <p className="detail-text">{confirm.message}</p>
      </div>
      <div className="modal-footer">
        <span className="footer-spacer" />
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-danger" onClick={confirm.onConfirm}>{confirm.actionLabel}</button>
      </div>
    </Modal>
  );
}
