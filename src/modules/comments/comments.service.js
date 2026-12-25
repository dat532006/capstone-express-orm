import { toPage, toSkipTake } from "../../common/pagination.js";
import { prisma } from "../../common/prisma.js";
import { assertImageExists, imageNotFound } from "../images/images.service.js";
import { SUMMARY_SELECT } from "../users/users.select.js";

const COMMENT_SELECT = {
  binh_luan_id: true,
  hinh_id: true,
  noi_dung: true,
  ngay_binh_luan: true,
  nguoi_dung: { select: SUMMARY_SELECT },
};

export const listComments = async (hinh_id, query) => {
  await assertImageExists(hinh_id);
  const [items, totalItems] = await Promise.all([
    prisma.binh_luan.findMany({
      where: { hinh_id },
      select: COMMENT_SELECT,
      // Thêm binh_luan_id để phân trang không lặp hay mất dòng khi trùng thời gian.
      orderBy: [{ ngay_binh_luan: "desc" }, { binh_luan_id: "desc" }],
      ...toSkipTake(query),
    }),
    prisma.binh_luan.count({ where: { hinh_id } }),
  ]);
  return toPage(items, totalItems, query);
};

export const createComment = async (nguoi_dung_id, hinh_id, { noi_dung }) => {
  try {
    return await prisma.binh_luan.create({
      data: { nguoi_dung_id, hinh_id, noi_dung },
      select: COMMENT_SELECT,
    });
  } catch (err) {
    // Vi phạm khóa ngoại: ảnh không tồn tại.
    if (err.code === "P2003") throw imageNotFound();
    throw err;
  }
};
