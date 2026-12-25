import bcrypt from "bcryptjs";
import { AppError } from "../../common/app-error.js";
import { prisma } from "../../common/prisma.js";
import { signAccessToken } from "../../common/token.js";
import { PROFILE_SELECT } from "../users/users.select.js";

const HASH_ROUNDS = 10;
// Email không tồn tại vẫn so với hash này, để thời gian trả lời không lộ email nào đã đăng ký.
const DUMMY_HASH = bcrypt.hashSync("khong-dung-de-dang-nhap", HASH_ROUNDS);

export const register = async ({ mat_khau, ...profile }) => {
  const hash = await bcrypt.hash(mat_khau, HASH_ROUNDS);
  try {
    return await prisma.nguoi_dung.create({
      data: { ...profile, mat_khau: hash },
      select: PROFILE_SELECT,
    });
  } catch (err) {
    if (err.code === "P2002") throw new AppError(409, "Email đã tồn tại");
    throw err;
  }
};

export const login = async ({ email, mat_khau }) => {
  const user = await prisma.nguoi_dung.findUnique({
    where: { email },
    select: { ...PROFILE_SELECT, mat_khau: true },
  });
  const matched = await bcrypt.compare(mat_khau, user?.mat_khau ?? DUMMY_HASH);

  // Mật khẩu dài hơn 72 byte bị bcrypt cắt bớt nên có thể khớp nhầm.
  if (!user || !matched || bcrypt.truncates(mat_khau)) {
    throw new AppError(401, "Email hoặc mật khẩu không đúng");
  }

  const { mat_khau: _hash, ...nguoi_dung } = user;
  return { accessToken: signAccessToken(user.nguoi_dung_id), nguoi_dung };
};
