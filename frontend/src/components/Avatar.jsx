import { toImageUrl } from "../api/client.js";

// Chưa có ảnh thì hiện chữ cái đầu của tên gọi, là từ cuối trong tên tiếng Việt.
export function Avatar({ user, size = 32, previewUrl }) {
  const src = previewUrl ?? (user.anh_dai_dien && toImageUrl(user.anh_dai_dien));
  const initial = user.ho_ten.split(/\s+/).at(-1).charAt(0).toUpperCase();
  return (
    <span className="avatar" style={{ "--size": `${size}px` }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : initial}
    </span>
  );
}
