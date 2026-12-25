import { Router } from "express";
import { imageParamsSchema } from "../../common/validators.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { validate } from "../../middlewares/validate.js";
import * as savedController from "./saved.controller.js";

// mergeParams để đọc được hinh_id trong đường dẫn khai báo ở app.js.
export const savedRouter = Router({ mergeParams: true });

const validateParams = validate({ params: imageParamsSchema });

savedRouter.use(requireAuth);

savedRouter.get("/", validateParams, savedController.get);
savedRouter.post("/", validateParams, savedController.save);
savedRouter.delete("/", validateParams, savedController.unsave);
