import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { api, toImageUrl } from "../api/client.js";
import { useAuth } from "../auth/auth-context.js";
import { Avatar } from "../components/Avatar.jsx";
import { CommentSection } from "../components/CommentSection.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { ErrorMessage, Spinner } from "../components/Status.jsx";

function SaveButton({ hinhId, initialSaved, onError }) {
  const [saved, setSaved] = useState(initialSaved);
  const [submitting, setSubmitting] = useState(false);

  const toggle = async () => {
    setSubmitting(true);
    onError(null);
    try {
      const path = `/images/${hinhId}/saved`;
      const data = await (saved ? api.delete(path) : api.post(path));
      setSaved(data.da_luu);
    } catch (err) {
      onError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      className={`button ${saved ? "button--dark" : "button--primary"}`}
      aria-pressed={saved}
      disabled={submitting}
      onClick={toggle}
    >
      {saved ? "Đã lưu" : "Lưu"}
    </button>
  );
}

function ImageDetail({ hinhId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [actionError, setActionError] = useState(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get(`/images/${hinhId}`, options), api.get(`/images/${hinhId}/saved`, options)])
      .then(([image, { da_luu }]) => setData({ image, saved: da_luu }))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err);
      });
    return () => controller.abort();
  }, [hinhId, attempt]);

  if (error) {
    const retry = () => {
      setError(null);
      setAttempt((value) => value + 1);
    };
    const missing = error.status === 404 || error.status === 400;
    return (
      <ErrorMessage
        message={missing ? "Không tìm thấy ảnh này." : error.message}
        onRetry={missing ? undefined : retry}
      />
    );
  }
  if (!data) return <Spinner />;

  const { image, saved } = data;
  const isOwner = image.nguoi_dung.nguoi_dung_id === user.nguoi_dung_id;
  const remove = async () => {
    await api.delete(`/images/${hinhId}`);
    navigate("/profile", { replace: true });
  };

  return (
    <article className="detail">
      <title>{`${image.ten_hinh} | My Picture`}</title>
      <div className="detail__image">
        <img src={toImageUrl(image.duong_dan)} alt={image.ten_hinh} />
      </div>
      <div className="detail__content">
        <div className="detail__actions">
          {isOwner && (
            <button type="button" className="button" onClick={() => setConfirming(true)}>
              Xóa ảnh
            </button>
          )}
          <SaveButton hinhId={hinhId} initialSaved={saved} onError={setActionError} />
        </div>
        {actionError && (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        )}
        <h1>{image.ten_hinh}</h1>
        {image.mo_ta && <p className="detail__description">{image.mo_ta}</p>}
        <p className="detail__creator">
          <Avatar user={image.nguoi_dung} size={44} />
          <strong>{image.nguoi_dung.ho_ten}</strong>
        </p>
        <CommentSection hinhId={hinhId} />
      </div>
      {confirming && (
        <ConfirmDialog
          title="Xóa ảnh này?"
          description={`“${image.ten_hinh}” cùng bình luận và lượt lưu sẽ bị xóa vĩnh viễn.`}
          confirmLabel="Xóa ảnh"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </article>
  );
}

export function ImageDetailPage() {
  const { hinhId } = useParams();
  return <ImageDetail key={hinhId} hinhId={encodeURIComponent(hinhId)} />;
}
