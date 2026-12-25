import { Navigate, useSearchParams } from "react-router";
import { ImageGrid } from "../components/ImageGrid.jsx";
import { EmptyMessage } from "../components/Status.jsx";
import { usePagedList } from "../hooks/usePagedList.js";

function SearchResults({ keyword }) {
  const query = new URLSearchParams({ ten_hinh: keyword });
  const list = usePagedList(`/images/search?${query}`, "hinh_id");
  return (
    <>
      <title>{`${keyword} | My Picture`}</title>
      <h1 className="page-title">Kết quả cho “{keyword}”</h1>
      <ImageGrid
        list={list}
        empty={<EmptyMessage>Không tìm thấy ảnh nào. Hãy thử từ khóa khác.</EmptyMessage>}
      />
    </>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const keyword = params.get("q")?.trim();
  if (!keyword) return <Navigate to="/" replace />;
  return <SearchResults key={keyword} keyword={keyword} />;
}
