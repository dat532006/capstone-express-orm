import { Router } from "express";
import { imageParamsSchema, paginationSchema } from "../../common/validators.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { validate } from "../../middlewares/validate.js";
import * as commentsController from "./comments.controller.js";
import { createCommentSchema } from "./comments.schema.js";

// mergeParams để đọc được hinh_id trong đường dẫn khai báo ở app.js.
export const commentsRouter = Router({ mergeParams: true });

commentsRouter.use(requireAuth);

commentsRouter.get(
  "/",
  validate({ params: imageParamsSchema, query: paginationSchema }),
  commentsController.list,
);
commentsRouter.post(
  "/",
  validate({ params: imageParamsSchema, body: createCommentSchema }),
  commentsController.create,
);
