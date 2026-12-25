import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { toImageUrl } from "../api/client.js";
import { useColumnCount } from "../hooks/useColumnCount.js";
import { Avatar } from "./Avatar.jsx";
import { ErrorMessage, Spinner } from "./Status.jsx";

function ImageCard({ image, onDelete }) {
  return (
    <article className="card">
      <Link to={`/images/${image.hinh_id}`} className="card__link">
        <img src={toImageUrl(image.duong_dan)} alt="" loading="lazy" />
        <h2 className="card__title">{image.ten_hinh}</h2>
      </Link>
      <p className="card__creator">
        <Avatar user={image.nguoi_dung} size={24} />
        {image.nguoi_dung.ho_ten}
      </p>
      {onDelete && (
        <button
          type="button"
          className="button card__delete"
          aria-label={`Xóa ảnh ${image.ten_hinh}`}
          onClick={() => onDelete(image)}
        >
          Xóa
        </button>
      )}
    </article>
  );
}

// Tự tải trang tiếp theo khi cuộn gần tới nút.
function LoadMoreButton({ onClick }) {
  const ref = useRef(null);

  useEffect(() => {
    const button = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) button.click();
      },
      { rootMargin: "400px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="status">
      <button type="button" className="button" ref={ref} onClick={onClick}>
        Xem thêm
      </button>
    </div>
  );
}

export function ImageGrid({ list, empty, onDelete }) {
  const columnCount = useColumnCount();
  const { items, error, loading, hasMore, loadMore, retry } = list;

  // Chia lần lượt vào từng cột, để ảnh đang hiển thị không nhảy chỗ khi tải thêm.
  const columns = Array.from({ length: columnCount }, (_, column) =>
    items.filter((_item, index) => index % columnCount === column),
  );

  return (
    <>
      {items.length > 0 && (
        <div className="grid">
          {columns.map((images, column) => (
            // Số cột cố định theo màn hình, nên vị trí cột là khóa ổn định.
            <div className="grid__column" key={column}>
              {images.map((image) => (
                <ImageCard key={image.hinh_id} image={image} onDelete={onDelete} />
              ))}
            </div>
          ))}
        </div>
      )}
      {error && <ErrorMessage message={error.message} onRetry={retry} />}
      {loading && <Spinner />}
      {!error && !loading && items.length === 0 && empty}
      {!error && !loading && hasMore && <LoadMoreButton key={items.length} onClick={loadMore} />}
    </>
  );
}
