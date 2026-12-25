import { app } from "../src/app.js";
import { env } from "../src/common/env.js";
import { prisma } from "../src/common/prisma.js";

export const PASSWORD = "matkhau123";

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

export const createClient = (baseUrl) => async (method, path, { body, token } = {}) => {
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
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
