import { useRef, useState } from "react";
import { api } from "../api/client.js";
import { useAuth } from "../auth/auth-context.js";
import { Avatar } from "../components/Avatar.jsx";
import { Field } from "../components/Field.jsx";
import { ACCEPTED_TYPES, pickImage } from "../utils/image-file.js";

export function EditProfilePage() {
  const { user, setUser } = useAuth();
  const formRef = useRef(null);
  const [picked, setPicked] = useState({});
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    formRef.current.reset();
    setPicked({});
    setError(null);
    setSaved(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (picked.file) form.set("anh_dai_dien", picked.file);
    setSubmitting(true);
    setError(null);
    setSaved(false);
    try {
      setUser(await api.put("/users/me", form));
      setPicked({});
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const fields = error?.fields ?? {};
  const hasFieldError = Object.keys(fields).length > 0;
  const avatarError = picked.error ?? fields.anh_dai_dien;
  return (
    <form className="edit-profile" ref={formRef} onSubmit={submit} onChange={() => setSaved(false)}>
      <title>Chỉnh sửa hồ sơ | My Picture</title>
      <h1>Hồ sơ công khai</h1>
      <p>Mọi người sẽ thấy ảnh và tên của bạn. Tuổi và email chỉ mình bạn thấy.</p>
      <div className="edit-profile__avatar">
        <Avatar user={user} size={72} previewUrl={picked.previewUrl} />
        <label className="button">
          Thay đổi
          <input
            type="file"
            className="visually-hidden"
            accept={ACCEPTED_TYPES}
            aria-label="Thay đổi ảnh đại diện"
            onChange={(event) => {
              if (event.target.files.length > 0) setPicked(pickImage(event.target.files[0]));
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {avatarError && (
        <p className="field__error" role="alert">
          {avatarError}
        </p>
      )}
      <Field
        label="Họ tên"
        name="ho_ten"
        defaultValue={user.ho_ten}
        autoComplete="name"
        required
        maxLength={255}
        error={fields.ho_ten}
      />
      <Field
        label="Tuổi"
        name="tuoi"
        type="number"
        defaultValue={user.tuoi}
        required
        min={1}
        max={120}
        error={fields.tuoi}
      />
      {error && !hasFieldError && (
        <p className="form-error" role="alert">
          {error.message}
        </p>
      )}
      <div className="edit-profile__actions">
        {saved && <output>Đã lưu thay đổi</output>}
        <button type="button" className="button" onClick={reset}>
          Thiết lập lại
        </button>
        <button type="submit" className="button button--primary" disabled={submitting}>
          Lưu
        </button>
      </div>
    </form>
  );
}
