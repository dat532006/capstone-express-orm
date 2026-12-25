import { useEffect, useRef } from "react";

// Dùng <dialog> của trình duyệt để có sẵn phím Esc và giữ focus trong hộp thoại.
export function Modal({ labelledBy, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button type="button" className="icon-button modal__close" aria-label="Đóng" onClick={onClose}>
        ✕
      </button>
      {children}
    </dialog>
  );
}
