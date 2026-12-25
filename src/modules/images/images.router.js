import { Router } from "express";
import { imageParamsSchema, paginationSchema } from "../../common/validators.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { discardUploadOnError, uploadImage } from "../../middlewares/upload-image.js";
import { validate } from "../../middlewares/validate.js";
import * as imagesController from "./images.controller.js";
import { createImageSchema, searchSchema } from "./images.schema.js";

export const imagesRouter = Router();

imagesRouter.use(requireAuth);

imagesRouter.get("/", validate({ query: paginationSchema }), imagesController.list);
// Phải đứng trước /:hinh_id.
imagesRouter.get("/search", validate({ query: searchSchema }), imagesController.search);
imagesRouter.get("/:hinh_id", validate({ params: imageParamsSchema }), imagesController.getById);
imagesRouter.post(
  "/",
  uploadImage("hinh_anh", { required: true }),
  validate({ body: createImageSchema }),
  imagesController.create,
  discardUploadOnError,
);
imagesRouter.delete("/:hinh_id", validate({ params: imageParamsSchema }), imagesController.remove);
