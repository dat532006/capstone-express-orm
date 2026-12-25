import { z } from "zod";
import {
  ageField,
  emailField,
  newPasswordField,
  passwordField,
  requiredText,
} from "../../common/validators.js";

export const registerSchema = z.object({
  email: emailField,
  mat_khau: newPasswordField,
  ho_ten: requiredText("Họ tên", 255),
  tuoi: ageField,
});

export const loginSchema = z.object({
  email: emailField,
  mat_khau: passwordField,
});
