import { sendSuccess } from "../../common/response.js";
import * as savedService from "./saved.service.js";

export const get = async (req, res) => {
  const { user, params } = res.locals;
  const data = await savedService.getSaved(user.nguoi_dung_id, params.hinh_id);
  sendSuccess(res, 200, "Lấy trạng thái lưu ảnh thành công", data);
};

export const save = async (req, res) => {
  const { user, params } = res.locals;
  const data = await savedService.saveImage(user.nguoi_dung_id, params.hinh_id);
  sendSuccess(res, 200, "Lưu ảnh thành công", data);
};

export const unsave = async (req, res) => {
  const { user, params } = res.locals;
  const data = await savedService.unsaveImage(user.nguoi_dung_id, params.hinh_id);
  sendSuccess(res, 200, "Bỏ lưu ảnh thành công", data);
};
