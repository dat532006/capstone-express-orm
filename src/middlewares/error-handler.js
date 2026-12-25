import { AppError } from "../common/app-error.js";
import { sendError } from "../common/response.js";

export const notFoundHandler = (req, res) => {
  sendError(res, 404, "Không tìm thấy đường dẫn");
};

// Express nhận ra middleware xử lý lỗi nhờ đủ 4 tham số, nên phải giữ next.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return sendError(res, err.statusCode, err.message, err.errors);
  }

  // Lỗi 4xx do Express và express.json() tạo ra, ví dụ JSON hỏng hoặc URL mã hóa sai.
  if (err.status === 413) {
    return sendError(res, 413, "Dữ liệu gửi lên quá lớn");
  }
  if (err.status >= 400 && err.status < 500) {
    return sendError(res, 400, "Dữ liệu gửi lên không đúng định dạng");
  }

  console.error(err);
  return sendError(res, 500, "Lỗi máy chủ");
};
