import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { app } from "../src/app.js";
import { env } from "../src/common/env.js";
import { prisma } from "../src/common/prisma.js";
import { signAccessToken } from "../src/common/token.js";
import { PROFILE_SELECT } from "../src/modules/users/users.select.js";

export const PASSWORD = "matkhau123";
// Cost thấp nhất để test chạy nhanh.
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

export const startServer = async () => {
  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, "127.0.0.1", (err) => (err ? reject(err) : resolve(instance)));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    stop: async () => {
      await new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      });
      await prisma.$disconnect();
    },
  };
};

// Các bảng khác bị xóa theo nhờ ON DELETE CASCADE.
export const resetDatabase = async () => {
  const name = new URL(env.DATABASE_URL).pathname;
  if (!name.endsWith("_test")) throw new Error(`Không xóa dữ liệu của database ${name}`);
  await prisma.nguoi_dung.deleteMany();
};

export const resetUploads = () => {
  if (path.basename(env.UPLOAD_DIR) !== ".uploads") {
    throw new Error(`Không xóa file trong thư mục ${env.UPLOAD_DIR}`);
  }
  rmSync(env.UPLOAD_DIR, { recursive: true, force: true });
  mkdirSync(env.UPLOAD_DIR, { recursive: true });
};

export const listUploads = () => readdirSync(env.UPLOAD_DIR);

export const uploadExists = (duong_dan) =>
  existsSync(path.join(env.UPLOAD_DIR, path.basename(duong_dan)));

export const PNG = readFileSync(new URL("../prisma/seed-images/seed-01.png", import.meta.url));

// fields: [tên, giá trị]. Giá trị là Buffer thì được gửi như một file.
export const createForm = (...fields) => {
  const form = new FormData();
  for (const [name, value] of fields) {
    if (Buffer.isBuffer(value)) {
      form.append(name, new Blob([value], { type: "image/jpeg" }), "anh.jpg");
    } else {
      form.append(name, value);
    }
  }
  return form;
};

export const createClient = (baseUrl) => async (method, path, { body, form, token } = {}) => {
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return { status: res.status, body: await res.json() };
};

export const registerAndLogin = async (request, email, ho_ten = "Người Dùng") => {
  const registered = await request("POST", "/auth/register", {
    body: { email, mat_khau: PASSWORD, ho_ten, tuoi: 20 },
  });
  const { body } = await request("POST", "/auth/login", { body: { email, mat_khau: PASSWORD } });
  return { user: registered.body.data, token: body.data.accessToken };
};

// Tạo thẳng user và token, dùng cho các test không nói về đăng ký, đăng nhập.
export const createUser = async (email, ho_ten) => {
  const user = await prisma.nguoi_dung.create({
    data: { email, ho_ten, mat_khau: PASSWORD_HASH, tuoi: 20 },
    select: PROFILE_SELECT,
  });
  return { user, token: signAccessToken(user.nguoi_dung_id) };
};

// Làm cho database từ chối mọi dòng có cột bằng "LỖI", cho đến khi test kết thúc.
export const rejectWrites = async (t, table, column) => {
  await prisma.$executeRawUnsafe(
    `ALTER TABLE ${table} ADD CONSTRAINT loi_thu CHECK (${column} <> 'LỖI') NOT VALID`,
  );
  t.after(() => prisma.$executeRawUnsafe(`ALTER TABLE ${table} DROP CONSTRAINT loi_thu`));
};

export const createImage = async (request, token, ten_hinh = "Ảnh thử") => {
  const form = createForm(["ten_hinh", ten_hinh], ["hinh_anh", PNG]);
  const { body } = await request("POST", "/images", { token, form });
  return body.data;
};

// Lật từng trang đến hết và gom id của mọi phần tử.
export const collectAllPages = async (request, token, url, key, pageSize = 5) => {
  const ids = [];
  for (let page = 1; ; page += 1) {
    const { body } = await request("GET", `${url}?page=${page}&pageSize=${pageSize}`, { token });
    ids.push(...body.data.items.map((item) => item[key]));
    if (page >= body.data.pagination.totalPages) return ids;
  }
};
