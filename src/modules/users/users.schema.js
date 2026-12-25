import { z } from "zod";
import { ageTextField, requiredText } from "../../common/validators.js";

// Form multipart gửi mọi giá trị dưới dạng chuỗi, kể cả tuổi.
export const updateProfileSchema = z.object({
  ho_ten: requiredText("Họ tên", 255),
  tuoi: ageTextField,
});
