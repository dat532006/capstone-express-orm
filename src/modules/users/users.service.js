import { deleteImageFile, toImageUrl } from "../../common/image-files.js";
import { toPage, toSkipTake } from "../../common/pagination.js";
import { prisma } from "../../common/prisma.js";
import { IMAGE_SELECT } from "../images/images.select.js";
import { PROFILE_SELECT } from "./users.select.js";

export const listSavedImages = async (nguoi_dung_id, query) => {
  const where = { nguoi_dung_id };
  const [rows, totalItems] = await Promise.all([
    prisma.luu_anh.findMany({
      where,
      select: { ngay_luu: true, hinh_anh: { select: IMAGE_SELECT } },
      // Thêm hinh_id để phân trang không lặp hay mất dòng khi trùng thời gian.
      orderBy: [{ ngay_luu: "desc" }, { hinh_id: "desc" }],
      ...toSkipTake(query),
    }),
    prisma.luu_anh.count({ where }),
  ]);
  const items = rows.map(({ ngay_luu, hinh_anh }) => ({ ...hinh_anh, ngay_luu }));
  return toPage(items, totalItems, query);
};

export const updateProfile = async (user, { ho_ten, tuoi }, file) => {
  const updated = await prisma.nguoi_dung.update({
    where: { nguoi_dung_id: user.nguoi_dung_id },
    data: { ho_ten, tuoi, ...(file && { anh_dai_dien: toImageUrl(file) }) },
    select: PROFILE_SELECT,
  });
  // Từ đây database đã trỏ sang file mới, nên không được throw nữa.
  if (file && user.anh_dai_dien) await deleteImageFile(user.anh_dai_dien);
  return updated;
};
