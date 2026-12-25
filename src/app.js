import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./common/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";

export const app = express();

// Front End chạy ở origin khác vẫn phải hiển thị được ảnh bằng thẻ <img>.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.use("/images", express.static(env.UPLOAD_DIR, { index: false }));

app.use(notFoundHandler);
app.use(errorHandler);
