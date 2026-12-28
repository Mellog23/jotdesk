import Modal from './Modal';

export default function ConfirmDialog({ title, body, confirmLabel, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} closable={false}>
      <p className="mt-2 text-sm text-muted">{body}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-semibold hover:bg-field">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onConfirm();
          }}
          className="rounded-lg bg-[#c0312b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a32722]"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
