import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./common/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { authRouter } from "./modules/auth/auth.router.js";
import { commentsRouter } from "./modules/comments/comments.router.js";
import { imagesRouter } from "./modules/images/images.router.js";
import { savedRouter } from "./modules/saved/saved.router.js";
import { usersRouter } from "./modules/users/users.router.js";

export const app = express();

// Front End chạy ở origin khác vẫn phải hiển thị được ảnh bằng thẻ <img>.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.use("/images", express.static(env.UPLOAD_DIR, { index: false }));

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/images/:hinh_id/comments", commentsRouter);
app.use("/api/images/:hinh_id/saved", savedRouter);
app.use("/api/images", imagesRouter);

app.use(notFoundHandler);
app.use(errorHandler);
