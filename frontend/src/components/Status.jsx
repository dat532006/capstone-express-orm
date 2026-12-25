// Server miễn phí ngủ khi không ai dùng. CSS chỉ hiện dòng này sau vài giây chờ.
export function SlowServerHint() {
  return <p className="slow-hint">Máy chủ đang khởi động, có thể mất khoảng 1 phút.</p>;
}

export function Spinner() {
  return (
    <output className="status">
      <span className="spinner" aria-hidden="true" />
      <span className="visually-hidden">Đang tải</span>
      <SlowServerHint />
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
