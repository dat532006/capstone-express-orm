import { useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../api/client.js";
import { useAuth } from "../auth/auth-context.js";
import { Avatar } from "../components/Avatar.jsx";
import { Field } from "../components/Field.jsx";
import { ImagePicker } from "../components/ImagePicker.jsx";

export function CreateImagePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [picked, setPicked] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!picked.file) {
      setPicked({ error: "Hãy chọn một ảnh" });
      return;
    }
    const form = new FormData(event.currentTarget);
    form.set("hinh_anh", picked.file);
    setSubmitting(true);
    setError(null);
    try {
      const image = await api.post("/images", form);
      navigate(`/images/${image.hinh_id}`, { replace: true });
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  };

  const fields = error?.fields ?? {};
  const hasFieldError = Object.keys(fields).length > 0;
  return (
    <div className="create">
      <title>Thêm ảnh | My Picture</title>
      <h1 className="visually-hidden">Thêm ảnh</h1>
      <form className="create__form" onSubmit={submit}>
        <ImagePicker
          previewUrl={picked.previewUrl}
          error={picked.error ?? fields.hinh_anh}
          onPick={(result) => {
            setError(null);
            setPicked(result);
          }}
        />
        <div className="create__fields">
          <Field
            label="Tiêu đề"
            name="ten_hinh"
            placeholder="Tạo tiêu đề"
            required
            maxLength={255}
            error={fields.ten_hinh}
          />
          <p className="detail__creator">
            <Avatar user={user} size={44} />
            <strong>{user.ho_ten}</strong>
          </p>
          <Field
            label="Mô tả"
            name="mo_ta"
            placeholder="Cho mọi người biết ảnh của bạn giới thiệu điều gì"
            multiline
            rows={4}
            maxLength={1000}
            error={fields.mo_ta}
          />
          {error && !hasFieldError && (
            <p className="form-error" role="alert">
              {error.message}
            </p>
          )}
          <button type="submit" className="button button--primary" disabled={submitting}>
            {submitting ? "Đang tải lên…" : "Đăng ảnh"}
          </button>
        </div>
      </form>
    </div>
  );
}
