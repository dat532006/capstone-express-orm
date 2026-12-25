import { sendSuccess } from "../../common/response.js";
import { listImages } from "../images/images.service.js";
import * as usersService from "./users.service.js";

export const getMe = (req, res) => {
  sendSuccess(res, 200, "Lấy thông tin người dùng thành công", res.locals.user);
};

export const updateMe = async (req, res) => {
  const { user, body } = res.locals;
  const data = await usersService.updateProfile(user, body, req.file);
  sendSuccess(res, 200, "Cập nhật thông tin thành công", data);
};

export const listSavedImages = async (req, res) => {
  const { user, query } = res.locals;
  const data = await usersService.listSavedImages(user.nguoi_dung_id, query);
  sendSuccess(res, 200, "Lấy danh sách ảnh đã lưu thành công", data);
};

export const listCreatedImages = async (req, res) => {
  const { user, query } = res.locals;
  const data = await listImages({ nguoi_dung_id: user.nguoi_dung_id }, query);
  sendSuccess(res, 200, "Lấy danh sách ảnh đã tạo thành công", data);
};
