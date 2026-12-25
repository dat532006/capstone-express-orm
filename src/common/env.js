import path from "node:path";
import { z } from "zod";

const ROOT_DIR = path.resolve(import.meta.dirname, "../..");

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "phải bắt đầu bằng postgresql://"),
  JWT_SECRET: z.string().min(32, "phải có ít nhất 32 ký tự"),
  // jsonwebtoken hiểu chuỗi chỉ có số là mili giây, nên bắt buộc ghi đơn vị.
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/, "phải có đơn vị, ví dụ 1d hoặc 12h").default("1d"),
  UPLOAD_DIR: z.string().min(1).default("public/images"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Biến môi trường chưa đúng. Hãy so lại file .env với .env.example:");
  for (const issue of result.error.issues) {
    const name = issue.path.join(".");
    const reason = process.env[name] === undefined ? "chưa có giá trị" : issue.message;
    console.error(`- ${name}: ${reason}`);
  }
  process.exit(1);
}

export const env = {
  ...result.data,
  UPLOAD_DIR: path.resolve(ROOT_DIR, result.data.UPLOAD_DIR),
};
