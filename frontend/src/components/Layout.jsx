import { Outlet, useSearchParams } from "react-router";
import { Header } from "./Header.jsx";

export function Layout() {
  const [params] = useSearchParams();
  const keyword = params.get("q") ?? "";
  return (
    <>
      <Header key={keyword} keyword={keyword} />
      <main>
        <Outlet />
      </main>
    </>
  );
}
