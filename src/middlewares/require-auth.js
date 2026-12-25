import { AppError } from "../common/app-error.js";
import { prisma } from "../common/prisma.js";
import { verifyAccessToken } from "../common/token.js";
import { PROFILE_SELECT } from "../modules/users/users.select.js";

// Đặt trước mọi middleware khác của route, nhất là middleware nhận file.
export const requireAuth = async (req, res, next) => {
  const token = req.get("Authorization")?.match(/^Bearer +(\S+)$/i)?.[1];
  if (!token) throw new AppError(401, "Bạn cần đăng nhập");

  const nguoi_dung_id = verifyAccessToken(token);
  const user =
    nguoi_dung_id &&
    (await prisma.nguoi_dung.findUnique({ where: { nguoi_dung_id }, select: PROFILE_SELECT }));
  if (!user) throw new AppError(401, "Token không hợp lệ hoặc đã hết hạn");

  res.locals.user = user;
  next();
};
