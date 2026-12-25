import { unlink } from "node:fs/promises";
import path from "node:path";
import { env } from "./env.js";

export const toImageUrl = (file) => `/images/${file.filename}`;

// Dùng sau khi đã ghi database: xóa file lỗi thì chỉ ghi log, không làm hỏng request.
export const deleteImageFile = async (duong_dan) => {
  try {
    await unlink(path.join(env.UPLOAD_DIR, path.basename(duong_dan)));
  } catch (err) {
    console.error(`Không xóa được file ${duong_dan}: ${err.message}`);
  }
};
