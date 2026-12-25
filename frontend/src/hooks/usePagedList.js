import { useEffect, useState } from "react";
import { api } from "../api/client.js";

const PAGE_SIZE = 20;

// Tải danh sách có phân trang và nối dần các trang.
// Khi path thay đổi, component dùng hook phải có key={path} để bắt đầu lại từ trang 1.
export function usePagedList(path, idKey) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const separator = path.includes("?") ? "&" : "?";
    api
      .get(`${path}${separator}page=${page}&pageSize=${PAGE_SIZE}`, { signal: controller.signal })
      .then((data) => {
        // Dữ liệu có thể xê dịch giữa hai lần tải, nên bỏ các phần tử đã có.
        setItems((current) => {
          const known = new Set(current.map((item) => item[idKey]));
          return [...current, ...data.items.filter((item) => !known.has(item[idKey]))];
        });
        setPagination(data.pagination);
        setError(null);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [path, idKey, page, attempt]);

  const loading = !error && (pagination === null || pagination.page < page);

  return {
    items,
    total: pagination?.totalItems ?? 0,
    error,
    loading,
    hasMore: pagination !== null && pagination.page < pagination.totalPages,
    loadMore: () => setPage(pagination.page + 1),
    retry: () => {
      setError(null);
      setAttempt((value) => value + 1);
    },
    prepend: (item) => {
      setItems((current) => [item, ...current]);
      setPagination((current) => current && { ...current, totalItems: current.totalItems + 1 });
    },
    remove: (id) => {
      setItems((current) => current.filter((item) => item[idKey] !== id));
      // Các dòng phía sau dồn lên một chỗ, tải lại trang hiện tại để không sót dòng.
      setAttempt((value) => value + 1);
    },
  };
}
