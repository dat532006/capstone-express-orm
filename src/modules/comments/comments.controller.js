import { sendSuccess } from "../../common/response.js";
import * as commentsService from "./comments.service.js";

export const list = async (req, res) => {
  const { params, query } = res.locals;
  const data = await commentsService.listComments(params.hinh_id, query);
  sendSuccess(res, 200, "Lấy danh sách bình luận thành công", data);
};

export const create = async (req, res) => {
  const { user, params, body } = res.locals;
  const data = await commentsService.createComment(user.nguoi_dung_id, params.hinh_id, body);
  sendSuccess(res, 201, "Thêm bình luận thành công", data);
};
