import { randomUUID } from "node:crypto";
import { open, rename, rm } from "node:fs/promises";
import multer from "multer";
import { AppError } from "../common/app-error.js";
import { env } from "../common/env.js";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const upload = multer({
  storage: multer.diskStorage({
    destination: env.UPLOAD_DIR,
    filename: (req, file, callback) => callback(null, randomUUID()),
  }),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 10, fieldSize: 100 * 1024 },
});

const toUploadError = (err, field) => {
  // Lỗi của hệ điều hành, ví dụ hết dung lượng đĩa, không phải do client.
  if (err.syscall) return err;
  if (err.code === "LIMIT_FILE_SIZE") return new AppError(413, "File tối đa 20MB");
  if (err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT") {
    return invalidFile(field, `Chỉ gửi một file, trong trường ${field}`);
  }
  return new AppError(400, "Dữ liệu gửi lên không đúng định dạng");
};

const invalidFile = (field, message) =>
  new AppError(400, "Dữ liệu không hợp lệ", [{ field, message }]);

// Xác định loại ảnh bằng các byte đầu của file, vì mimetype và tên file do client tự khai.
const detectExtension = async (filePath) => {
  const handle = await open(filePath);
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    const header = buffer.subarray(0, bytesRead).toString("latin1");
    if (header.startsWith("\xff\xd8\xff")) return ".jpg";
    if (header.startsWith("\x89PNG\r\n\x1a\n")) return ".png";
    if (header.startsWith("RIFF") && header.slice(8) === "WEBP") return ".webp";
    return null;
  } finally {
    await handle.close();
  }
};

// Phải đặt sau requireAuth, và route phải kết thúc bằng discardUploadOnError.
export const uploadImage = (field, { required }) => {
  const receive = upload.single(field);

  return async (req, res, next) => {
    await new Promise((resolve, reject) => {
      receive(req, res, (err) => (err ? reject(toUploadError(err, field)) : resolve()));
    });

    if (!req.file) {
      if (required) throw invalidFile(field, "File ảnh là bắt buộc");
      return next();
    }

    const extension = await detectExtension(req.file.path);
    if (!extension) throw invalidFile(field, "Chỉ nhận file JPG, PNG hoặc WEBP");

    await rename(req.file.path, req.file.path + extension);
    req.file.path += extension;
    req.file.filename += extension;
    next();
  };
};

// Xóa file vừa nhận khi request thất bại. Service chỉ được throw khi chưa ghi database,
// nếu không file đang được database trỏ tới sẽ bị xóa.
export const discardUploadOnError = async (err, req, res, next) => {
  if (req.file) {
    await rm(req.file.path, { force: true }).catch((rmError) => console.error(rmError));
  }
  next(err);
};
