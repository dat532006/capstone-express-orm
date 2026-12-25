// Dữ liệu mẫu cho máy local và bản demo. Chạy lại nhiều lần được:
// - đã có user mẫu thì không ghi thêm vào database
// - file ảnh mẫu nào còn thiếu thì chép bù
import { constants } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { env } from "../src/common/env.js";
import { prisma } from "../src/common/prisma.js";

const SEED_IMAGES_DIR = path.join(import.meta.dirname, "seed-images");
const SEED_PASSWORD = "MatKhauMau123";
const MINUTE = 60_000;

const users = [
  { email: "an@example.com", ho_ten: "Nguyễn An", tuoi: 22 },
  { email: "binh@example.com", ho_ten: "Trần Bình", tuoi: 25 },
  { email: "chi@example.com", ho_ten: "Lê Chi", tuoi: 20 },
];

// Các số ở owner và user là vị trí trong mảng users.
const images = [
  { file: "seed-01.png", ten_hinh: "Mèo con", mo_ta: "Mèo nhà mình lúc hai tháng tuổi", owner: 0 },
  { file: "seed-02.png", ten_hinh: "Đồng hồ treo tường", mo_ta: "Đồng hồ tối giản cho phòng khách", owner: 0 },
  { file: "seed-03.png", ten_hinh: "Hoàng hôn trên biển", mo_ta: "Chiều muộn cuối tuần", owner: 1 },
  { file: "seed-04.png", ten_hinh: "Núi tuyết mùa đông", mo_ta: null, owner: 1 },
  { file: "seed-05.png", ten_hinh: "Cà phê buổi sáng", mo_ta: "Một ly nóng trước giờ làm", owner: 2 },
  { file: "seed-06.png", ten_hinh: "Bầu trời đêm", mo_ta: "Trăng khuyết và rất nhiều sao", owner: 0 },
  { file: "seed-07.png", ten_hinh: "Hoa anh đào", mo_ta: null, owner: 2 },
  { file: "seed-08.png", ten_hinh: "Thành phố về đêm", mo_ta: "Các tòa nhà lên đèn", owner: 1 },
  { file: "seed-09.png", ten_hinh: "Giảm 50% giá", mo_ta: "Mẫu poster khuyến mãi", owner: 0 },
  { file: "seed-10.png", ten_hinh: "Cây xanh để bàn", mo_ta: "Dễ chăm, hợp góc làm việc", owner: 2 },
  { file: "seed-11.png", ten_hinh: "Kệ sách gỗ", mo_ta: "Ý tưởng sắp xếp sách theo màu", owner: 1 },
  { file: "seed-12.png", ten_hinh: "Thuyền buồm", mo_ta: "Ra khơi", owner: 0 },
];

// Các số ở image là vị trí trong mảng images.
const comments = [
  { user: 1, image: 0, noi_dung: "Dễ thương quá!" },
  { user: 2, image: 0, noi_dung: "Bé tên gì vậy bạn?" },
  { user: 0, image: 0, noi_dung: "Bé tên Mướp nha 😺" },
  { user: 0, image: 2, noi_dung: "Màu trời đẹp thật" },
  { user: 2, image: 7, noi_dung: "Chụp ở đâu vậy ạ?" },
  { user: 1, image: 9, noi_dung: "Mình cũng muốn có một chậu" },
];

const saves = [
  { user: 0, image: 2 },
  { user: 0, image: 4 },
  { user: 0, image: 10 },
  { user: 1, image: 0 },
  { user: 1, image: 6 },
  { user: 2, image: 0 },
];

const seedDatabase = async () => {
  const existing = await prisma.nguoi_dung.findFirst({
    where: { email: { in: users.map((user) => user.email) } },
  });
  if (existing) return false;

  const mat_khau = await bcrypt.hash(SEED_PASSWORD, 10);
  const now = Date.now();

  await prisma.$transaction(async (tx) => {
    const userIds = [];
    for (const user of users) {
      const created = await tx.nguoi_dung.create({ data: { ...user, mat_khau } });
      userIds.push(created.nguoi_dung_id);
    }

    const imageIds = [];
    for (const { file, owner, ...image } of images) {
      const created = await tx.hinh_anh.create({
        data: { ...image, duong_dan: `/images/${file}`, nguoi_dung_id: userIds[owner] },
      });
      imageIds.push(created.hinh_id);
    }

    await tx.binh_luan.createMany({
      data: comments.map(({ user, image, noi_dung }, index) => ({
        nguoi_dung_id: userIds[user],
        hinh_id: imageIds[image],
        noi_dung,
        ngay_binh_luan: new Date(now - (comments.length - index) * MINUTE),
      })),
    });

    await tx.luu_anh.createMany({
      data: saves.map(({ user, image }, index) => ({
        nguoi_dung_id: userIds[user],
        hinh_id: imageIds[image],
        ngay_luu: new Date(now - (saves.length - index) * MINUTE),
      })),
    });
  });
  return true;
};

// Chỉ chép file cho những ảnh mẫu còn trong database, để không chép lại ảnh đã bị xóa.
const copyMissingFiles = async () => {
  const rows = await prisma.hinh_anh.findMany({
    where: { duong_dan: { in: images.map(({ file }) => `/images/${file}`) } },
    select: { duong_dan: true },
  });
  await mkdir(env.UPLOAD_DIR, { recursive: true });

  let copied = 0;
  for (const { duong_dan } of rows) {
    const file = path.basename(duong_dan);
    try {
      await copyFile(
        path.join(SEED_IMAGES_DIR, file),
        path.join(env.UPLOAD_DIR, file),
        constants.COPYFILE_EXCL,
      );
      copied += 1;
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
    }
  }
  return copied;
};

try {
  const created = await seedDatabase();
  const copied = await copyMissingFiles();
  console.log(created ? "Đã tạo dữ liệu mẫu." : "Dữ liệu mẫu đã có sẵn, không ghi thêm.");
  console.log(`Đã chép ${copied} file ảnh.`);
} finally {
  await prisma.$disconnect();
}
