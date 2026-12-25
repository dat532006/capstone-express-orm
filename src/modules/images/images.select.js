import { SUMMARY_SELECT } from "../users/users.select.js";

export const IMAGE_SELECT = {
  hinh_id: true,
  ten_hinh: true,
  duong_dan: true,
  mo_ta: true,
  nguoi_dung: { select: SUMMARY_SELECT },
};
