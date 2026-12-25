import { sendSuccess } from "../../common/response.js";
import * as authService from "./auth.service.js";

export const register = async (req, res) => {
  const data = await authService.register(res.locals.body);
  sendSuccess(res, 201, "Đăng ký thành công", data);
};

export const login = async (req, res) => {
  const data = await authService.login(res.locals.body);
  sendSuccess(res, 200, "Đăng nhập thành công", data);
};
