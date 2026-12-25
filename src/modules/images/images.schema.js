import { z } from "zod";
import { optionalText, paginationSchema, requiredText } from "../../common/validators.js";

export const searchSchema = paginationSchema.extend({
  ten_hinh: requiredText("Từ khóa", 255),
});

export const createImageSchema = z.object({
  ten_hinh: requiredText("Tên hình", 255),
  mo_ta: optionalText("Mô tả", 1000),
});
