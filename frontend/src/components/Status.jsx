export function Spinner() {
  return (
    <output className="status">
      <span className="spinner" aria-hidden="true" />
      <span className="visually-hidden">Đang tải</span>
    </output>
  );
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="status" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}

export function EmptyMessage({ children }) {
  return <div className="status">{children}</div>;
}
