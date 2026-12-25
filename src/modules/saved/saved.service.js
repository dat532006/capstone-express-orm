import { prisma } from "../../common/prisma.js";
import { assertImageExists, imageNotFound } from "../images/images.service.js";

export const getSaved = async (nguoi_dung_id, hinh_id) => {
  await assertImageExists(hinh_id);
  const saved = await prisma.luu_anh.findUnique({
    where: { nguoi_dung_id_hinh_id: { nguoi_dung_id, hinh_id } },
  });
  return { hinh_id, da_luu: saved !== null };
};

// Không dùng upsert: khi nhiều request đến cùng lúc, upsert vẫn báo lỗi trùng khóa.
export const saveImage = async (nguoi_dung_id, hinh_id) => {
  try {
    await prisma.luu_anh.create({ data: { nguoi_dung_id, hinh_id } });
  } catch (err) {
    if (err.code === "P2003") throw imageNotFound();
    // P2002: ảnh đã được lưu từ trước, coi như thành công.
    if (err.code !== "P2002") throw err;
  }
  return { hinh_id, da_luu: true };
};

export const unsaveImage = async (nguoi_dung_id, hinh_id) => {
  await assertImageExists(hinh_id);
  await prisma.luu_anh.deleteMany({ where: { nguoi_dung_id, hinh_id } });
  return { hinh_id, da_luu: false };
};
