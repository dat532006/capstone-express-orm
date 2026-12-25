import { useState } from "react";
import { ACCEPTED_TYPES, pickImage } from "../utils/image-file.js";

// onPick nhận { file, previewUrl } hoặc { error }.
export function ImagePicker({ previewUrl, error, onPick }) {
  const [dragging, setDragging] = useState(false);

  const pick = (files) => {
    if (files.length > 0) onPick(pickImage(files[0]));
  };

  return (
    <div className="picker">
      {/* Kéo thả chỉ là cách chọn thêm, bàn phím vẫn dùng được input bên trong. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <label
        className={`picker__zone${dragging ? " picker__zone--dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          pick(event.dataTransfer.files);
        }}
      >
        <input
          type="file"
          className="visually-hidden"
          accept={ACCEPTED_TYPES}
          onChange={(event) => {
            pick(event.target.files);
            // Cho phép chọn lại đúng file vừa chọn.
            event.target.value = "";
          }}
        />
        {previewUrl ? (
          <img src={previewUrl} alt="Ảnh đã chọn, nhấp để đổi" />
        ) : (
          <span className="picker__hint">
            <span className="picker__icon" aria-hidden="true">
              ↑
            </span>
            Kéo và thả hoặc nhấp vào để tải lên
            <small>Bạn nên sử dụng tập tin .jpg chất lượng cao có kích thước dưới 20MB</small>
          </span>
        )}
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
