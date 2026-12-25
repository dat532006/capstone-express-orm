import { truncates } from "bcryptjs";
import { z } from "zod";

// Giới hạn của kiểu INTEGER trong PostgreSQL.
const MAX_INT = 2147483647;
// PostgreSQL không lưu được ký tự NUL.
const NO_NUL = /^[^\u0000]*$/;

const stringField = (label) =>
  z
    .string({
      error: ({ input }) =>
        input === undefined ? `${label} là bắt buộc` : `${label} phải là chuỗi`,
    })
    .regex(NO_NUL, `${label} chứa ký tự không hợp lệ`);

export const requiredText = (label, max) =>
  stringField(label)
    .trim()
    .min(1, `${label} không được để trống`)
    .max(max, `${label} tối đa ${max} ký tự`);

// Không gửi hoặc gửi rỗng đều thành null.
export const optionalText = (label, max) =>
  stringField(label)
    .trim()
    .max(max, `${label} tối đa ${max} ký tự`)
    .transform((value) => value || null)
    .default(null);

export const emailField = stringField("Email")
  .trim()
  .toLowerCase()
  .max(255, "Email tối đa 255 ký tự")
  .pipe(z.email("Email không đúng định dạng"));

export const passwordField = stringField("Mật khẩu").min(1, "Mật khẩu không được để trống");

// bcrypt chỉ đọc 72 byte đầu, nên phải chặn mật khẩu dài hơn.
export const newPasswordField = stringField("Mật khẩu")
  .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
  .refine((value) => !truncates(value), "Mật khẩu tối đa 72 byte");

export const ageField = z
  .number({
    error: ({ input }) => (input === undefined ? "Tuổi là bắt buộc" : "Tuổi phải là số"),
  })
  .int("Tuổi phải là số nguyên")
  .min(1, "Tuổi phải từ 1 đến 120")
  .max(120, "Tuổi phải từ 1 đến 120");

// Số gửi dưới dạng chuỗi, trong URL hoặc form. Kiểm tra bằng regex trước để loại "1e3", "0x10", "1.5".
const integerText = (label, max) => {
  const message = `${label} phải là số nguyên từ 1 đến ${max}`;
  return z
    .string(message)
    .regex(/^\d+$/, { error: message, abort: true })
    .transform(Number)
    .pipe(z.number().min(1, message).max(max, message));
};

export const ageTextField = z
  .string("Tuổi là bắt buộc")
  .trim()
  .pipe(integerText("Tuổi", 120));

export const imageParamsSchema = z.object({ hinh_id: integerText("Id ảnh", MAX_INT) });

export const paginationSchema = z.object({
  page: integerText("page", MAX_INT).default(1),
  pageSize: integerText("pageSize", 50).default(20),
});
