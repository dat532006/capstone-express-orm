import { z } from "zod";
import { requiredText } from "../../common/validators.js";

export const createCommentSchema = z.object({
  noi_dung: requiredText("Nội dung", 1000),
});
