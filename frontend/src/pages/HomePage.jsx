import { Link } from "react-router";
import { ImageGrid } from "../components/ImageGrid.jsx";
import { EmptyMessage } from "../components/Status.jsx";
import { usePagedList } from "../hooks/usePagedList.js";

export function HomePage() {
  const list = usePagedList("/images", "hinh_id");
  return (
    <>
      <title>Trang chủ | My Picture</title>
      <h1 className="visually-hidden">Trang chủ</h1>
      <ImageGrid
        list={list}
        empty={
          <EmptyMessage>
            <p>Chưa có ảnh nào.</p>
            <Link to="/create" className="button button--primary">
              Thêm ảnh đầu tiên
            </Link>
          </EmptyMessage>
        }
      />
    </>
  );
}
