import jwt from "jsonwebtoken";
import { env } from "./env.js";

const ALGORITHM = "HS256";

export const signAccessToken = (nguoi_dung_id) =>
  jwt.sign({ nguoi_dung_id }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN,
  });

// Trả về nguoi_dung_id, hoặc null nếu token sai hay hết hạn.
export const verifyAccessToken = (token) => {
  try {
    const { nguoi_dung_id } = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    return Number.isInteger(nguoi_dung_id) ? nguoi_dung_id : null;
  } catch {
    return null;
  }
};
