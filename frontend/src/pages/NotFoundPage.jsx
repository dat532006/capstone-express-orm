import { Link } from "react-router";
import { EmptyMessage } from "../components/Status.jsx";

export function NotFoundPage() {
  return (
    <EmptyMessage>
      <title>Không tìm thấy trang | My Picture</title>
      <h1>Không tìm thấy trang</h1>
      <Link to="/" className="button button--primary">
        Về trang chủ
      </Link>
    </EmptyMessage>
  );
}
