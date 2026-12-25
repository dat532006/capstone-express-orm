import { NavLink, useNavigate } from "react-router";
import { UserMenu } from "./UserMenu.jsx";

export function Header({ keyword }) {
  const navigate = useNavigate();

  const search = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get("q").trim();
    navigate(q ? `/search?${new URLSearchParams({ q })}` : "/");
  };

  return (
    <header className="header">
      <nav className="header__nav" aria-label="Chính">
        <NavLink to="/" className="header__logo" aria-label="My Picture, về trang chủ">
          <img src="/favicon.svg" alt="" width="32" height="32" />
        </NavLink>
        <NavLink to="/" end className="header__link header__link--home">
          Trang chủ
        </NavLink>
        <NavLink to="/create" className="header__link">
          Tạo
        </NavLink>
      </nav>
      <search className="header__search">
        <form onSubmit={search}>
          <input
            type="search"
            name="q"
            defaultValue={keyword}
            placeholder="Tìm kiếm"
            aria-label="Tìm kiếm ảnh theo tên"
            maxLength={255}
          />
        </form>
      </search>
      <UserMenu />
    </header>
  );
}
