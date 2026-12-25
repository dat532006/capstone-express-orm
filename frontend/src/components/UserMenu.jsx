import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/auth-context.js";
import { Avatar } from "./Avatar.jsx";

export function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!ref.current.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const close = () => setOpen(false);
  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu__toggle"
        aria-label={`Tài khoản ${user.ho_ten}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Avatar user={user} />
        <span className="chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul className="user-menu__list">
          <li>
            <Link to="/profile" onClick={close}>
              Ảnh của tôi
            </Link>
          </li>
          <li>
            <Link to="/profile/edit" onClick={close}>
              Chỉnh sửa hồ sơ
            </Link>
          </li>
          <li>
            <button type="button" onClick={logout}>
              Đăng xuất
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
