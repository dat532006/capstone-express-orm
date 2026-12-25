import { useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/auth-context.js";
import { usePagedList } from "../hooks/usePagedList.js";
import { toRelativeTime } from "../utils/relative-time.js";
import { Avatar } from "./Avatar.jsx";
import { ErrorMessage, Spinner } from "./Status.jsx";

export function CommentSection({ hinhId }) {
  const { user } = useAuth();
  const path = `/images/${hinhId}/comments`;
  const list = usePagedList(path, "binh_luan_id");
  const [content, setContent] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      list.prepend(await api.post(path, { noi_dung: content }));
      setContent("");
    } catch (err) {
      setError(err.fields.noi_dung ?? err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">{list.total} nhận xét</h2>
      <ul className="comments__list">
        {list.items.map((comment) => (
          <li key={comment.binh_luan_id} className="comment">
            <Avatar user={comment.nguoi_dung} />
            <div>
              <p>
                <strong>{comment.nguoi_dung.ho_ten}</strong> {comment.noi_dung}
              </p>
              <time dateTime={comment.ngay_binh_luan}>{toRelativeTime(comment.ngay_binh_luan)}</time>
            </div>
          </li>
        ))}
      </ul>
      {list.error && <ErrorMessage message={list.error.message} onRetry={list.retry} />}
      {list.loading && <Spinner />}
      {!list.error && !list.loading && list.hasMore && (
        <button type="button" className="button" onClick={list.loadMore}>
          Xem thêm nhận xét
        </button>
      )}
      <form className="comments__form" onSubmit={submit}>
        <Avatar user={user} size={40} />
        <input
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Thêm nhận xét"
          aria-label="Thêm nhận xét"
          maxLength={1000}
        />
        <button
          type="submit"
          className="button button--primary"
          disabled={submitting || content.trim() === ""}
        >
          Gửi
        </button>
      </form>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
