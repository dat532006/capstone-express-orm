import { useState } from "react";
import { Modal } from "./Modal.jsx";

export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onClose }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <Modal labelledBy="confirm-title" onClose={onClose}>
      <h2 id="confirm-title">{title}</h2>
      <p>{description}</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal__actions">
        <button type="button" className="button" onClick={onClose}>
          Hủy
        </button>
        <button type="button" className="button button--primary" disabled={submitting} onClick={confirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
