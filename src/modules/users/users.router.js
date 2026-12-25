import { Router } from "express";
import { paginationSchema } from "../../common/validators.js";
import { requireAuth } from "../../middlewares/require-auth.js";
import { discardUploadOnError, uploadImage } from "../../middlewares/upload-image.js";
import { validate } from "../../middlewares/validate.js";
import * as usersController from "./users.controller.js";
import { updateProfileSchema } from "./users.schema.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/me", usersController.getMe);
usersRouter.put(
  "/me",
  uploadImage("anh_dai_dien", { required: false }),
  validate({ body: updateProfileSchema }),
  usersController.updateMe,
  discardUploadOnError,
);
usersRouter.get(
  "/me/saved-images",
  validate({ query: paginationSchema }),
  usersController.listSavedImages,
);
usersRouter.get(
  "/me/created-images",
  validate({ query: paginationSchema }),
  usersController.listCreatedImages,
);
