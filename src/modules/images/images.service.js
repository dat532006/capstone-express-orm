import { AppError } from "../../common/app-error.js";
import { deleteImageFile, toImageUrl } from "../../common/image-files.js";
import { toPage, toSkipTake } from "../../common/pagination.js";
import { prisma } from "../../common/prisma.js";
import { IMAGE_SELECT } from "./images.select.js";

export const imageNotFound = () => new AppError(404, "Không tìm thấy ảnh");

export const assertImageExists = async (hinh_id) => {
  const image = await prisma.hinh_anh.findUnique({ where: { hinh_id }, select: { hinh_id: true } });
  if (!image) throw imageNotFound();
};

// Dùng chung cho trang chủ và danh sách ảnh của một người.
export const listImages = async (where, query) => {
  const [items, totalItems] = await Promise.all([
    prisma.hinh_anh.findMany({
      where,
      select: IMAGE_SELECT,
      orderBy: { hinh_id: "desc" },
      ...toSkipTake(query),
    }),
    prisma.hinh_anh.count({ where }),
  ]);
  return toPage(items, totalItems, query);
};

// Prisma không hỗ trợ unaccent, nên lấy id bằng SQL rồi mới lấy đủ dữ liệu.
// Dùng strpos thay cho ILIKE để %, _ và \ được tìm như ký tự thường.
export const searchImages = async ({ ten_hinh, ...query }) => {
  const { skip, take } = toSkipTake(query);
  const [rows, [{ total }]] = await Promise.all([
    prisma.$queryRaw`
      SELECT hinh_id FROM hinh_anh
      WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${ten_hinh}))) > 0
      ORDER BY hinh_id DESC LIMIT ${take} OFFSET ${skip}`,
    prisma.$queryRaw`
      SELECT COUNT(*)::int AS total FROM hinh_anh
      WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${ten_hinh}))) > 0`,
  ]);
  const items = await prisma.hinh_anh.findMany({
    where: { hinh_id: { in: rows.map((row) => row.hinh_id) } },
    select: IMAGE_SELECT,
    orderBy: { hinh_id: "desc" },
  });
  return toPage(items, total, query);
};

export const getImage = async (hinh_id) => {
  const image = await prisma.hinh_anh.findUnique({ where: { hinh_id }, select: IMAGE_SELECT });
  if (!image) throw imageNotFound();
  return image;
};

export const createImage = (nguoi_dung_id, data, file) =>
  prisma.hinh_anh.create({
    data: { ...data, duong_dan: toImageUrl(file), nguoi_dung_id },
    select: IMAGE_SELECT,
  });

export const deleteImage = async (nguoi_dung_id, hinh_id) => {
  const image = await prisma.hinh_anh.findUnique({
    where: { hinh_id },
    select: { nguoi_dung_id: true, duong_dan: true },
  });
  if (!image) throw imageNotFound();
  if (image.nguoi_dung_id !== nguoi_dung_id) {
    throw new AppError(403, "Bạn chỉ được xóa ảnh do mình tạo");
  }

  // Bình luận và lượt lưu bị xóa theo nhờ ON DELETE CASCADE.
  try {
    await prisma.hinh_anh.delete({ where: { hinh_id } });
  } catch (err) {
    // Request khác vừa xóa ảnh này.
    if (err.code === "P2025") throw imageNotFound();
    throw err;
  }
  await deleteImageFile(image.duong_dan);
  return { hinh_id };
};
