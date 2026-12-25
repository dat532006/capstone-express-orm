import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Thiếu biến này thì bản deploy sẽ gọi về localhost, nên dừng build để thấy lỗi ngay.
if (process.env.VERCEL && !process.env.VITE_API_ORIGIN) {
  throw new Error("Chưa đặt VITE_API_ORIGIN trong Environment Variables của Vercel");
}

export default defineConfig({
  plugins: [react()],
});
