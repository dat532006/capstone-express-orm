import { sendSuccess } from "../../common/response.js";
import * as imagesService from "./images.service.js";

export const list = async (req, res) => {
  const data = await imagesService.listImages({}, res.locals.query);
  sendSuccess(res, 200, "Lấy danh sách ảnh thành công", data);
};

export const search = async (req, res) => {
  const data = await imagesService.searchImages(res.locals.query);
  sendSuccess(res, 200, "Tìm kiếm ảnh thành công", data);
};

export const getById = async (req, res) => {
  const data = await imagesService.getImage(res.locals.params.hinh_id);
  sendSuccess(res, 200, "Lấy thông tin ảnh thành công", data);
};

export const create = async (req, res) => {
  const { user, body } = res.locals;
  const data = await imagesService.createImage(user.nguoi_dung_id, body, req.file);
  sendSuccess(res, 201, "Thêm ảnh thành công", data);
};

export const remove = async (req, res) => {
  const { user, params } = res.locals;
  const data = await imagesService.deleteImage(user.nguoi_dung_id, params.hinh_id);
  sendSuccess(res, 200, "Xóa ảnh thành công", data);
};
