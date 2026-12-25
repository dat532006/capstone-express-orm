import { sendSuccess } from "../../common/response.js";

export const getMe = (req, res) => {
  sendSuccess(res, 200, "Lấy thông tin người dùng thành công", res.locals.user);
};
