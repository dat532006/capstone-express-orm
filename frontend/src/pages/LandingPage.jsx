import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/auth-context.js";
import { AuthForm } from "../components/AuthForm.jsx";
import { Modal } from "../components/Modal.jsx";

export function LandingPage({ form }) {
  const { notice } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="landing">
      <title>My Picture</title>
      <header className="landing__header">
        <span className="landing__brand">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          My Picture
        </span>
        <div className="landing__actions">
          <Link to="/login" className="button button--primary">
            Đăng nhập
          </Link>
          <Link to="/register" className="button">
            Đăng ký
          </Link>
        </div>
      </header>
      <main className="landing__main">
        {notice && <p className="form-notice">{notice}</p>}
        <h1>Lưu lại những hình ảnh bạn yêu thích</h1>
        <p>Tìm ý tưởng mới, chia sẻ ảnh của bạn và lưu ảnh của mọi người.</p>
        <Link to="/register" className="button button--primary button--large">
          Bắt đầu
        </Link>
      </main>
      {form && (
        <Modal labelledBy="auth-title" onClose={() => navigate("/")}>
          <AuthForm key={form} mode={form} />
        </Modal>
      )}
    </div>
  );
}
