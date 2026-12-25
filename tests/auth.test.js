import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import jwt from "jsonwebtoken";
import { env } from "../src/common/env.js";
import { prisma } from "../src/common/prisma.js";
import {
  createClient,
  PASSWORD,
  registerAndLogin,
  resetDatabase,
  startServer,
} from "./helpers.js";

const account = { email: "an@example.com", mat_khau: PASSWORD, ho_ten: "Nguyễn An", tuoi: 22 };
let server;
let request;

before(async () => {
  server = await startServer();
  request = createClient(server.baseUrl);
});
beforeEach(resetDatabase);
after(() => server.stop());

const register = (changes) =>
  request("POST", "/auth/register", { body: { ...account, ...changes } });
const login = (email, mat_khau) => request("POST", "/auth/login", { body: { email, mat_khau } });

test("đăng ký trả 201, không lộ mật khẩu và lưu mật khẩu đã băm", async () => {
  const res = await register();
  assert.equal(res.status, 201);
  const { nguoi_dung_id, ...profile } = res.body.data;
  assert.ok(Number.isInteger(nguoi_dung_id));
  assert.deepEqual(profile, {
    email: "an@example.com",
    ho_ten: "Nguyễn An",
    tuoi: 22,
    anh_dai_dien: null,
  });

  const saved = await prisma.nguoi_dung.findUnique({ where: { nguoi_dung_id } });
  assert.match(saved.mat_khau, /^\$2[aby]\$10\$/);
});

test("đăng ký bỏ khoảng trắng và đổi email về chữ thường", async () => {
  const res = await register({ email: "  AN@Example.com ", ho_ten: "  Nguyễn An  " });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.email, "an@example.com");
  assert.equal(res.body.data.ho_ten, "Nguyễn An");
});

test("email trùng trả 409, kể cả khác hoa thường", async () => {
  await register();
  assert.equal((await register()).status, 409);
  const res = await register({ email: "AN@EXAMPLE.COM" });
  assert.equal(res.status, 409);
  assert.deepEqual(res.body, { statusCode: 409, message: "Email đã tồn tại" });
});

test("5 lần đăng ký cùng email đồng thời chỉ thành công một lần", async () => {
  const results = await Promise.all(Array.from({ length: 5 }, () => register()));
  assert.deepEqual(results.map((res) => res.status).sort(), [201, 409, 409, 409, 409]);
});

test("đăng ký với dữ liệu sai trả 400 và chỉ ra đúng trường", async () => {
  const cases = [
    ["email", undefined],
    ["email", "khong-phai-email"],
    ["email", 123],
    ["email", `${"a".repeat(250)}@x.com`],
    ["mat_khau", undefined],
    ["mat_khau", "12345"],
    ["mat_khau", "a".repeat(73)],
    ["mat_khau", "ệ".repeat(25)], // 25 ký tự nhưng 75 byte
    ["ho_ten", undefined],
    ["ho_ten", "   "],
    ["ho_ten", "a".repeat(256)],
    ["ho_ten", "a\u0000b"],
    ["tuoi", undefined],
    ["tuoi", "22"],
    ["tuoi", 0],
    ["tuoi", 121],
    ["tuoi", 20.5],
  ];
  for (const [field, value] of cases) {
    const res = await register({ [field]: value });
    const label = `${field} = ${JSON.stringify(value)?.slice(0, 30)}`;
    assert.equal(res.status, 400, label);
    assert.deepEqual([...new Set(res.body.errors.map((error) => error.field))], [field], label);
  }
  assert.equal(await prisma.nguoi_dung.count(), 0);
});

test("đăng ký không có body, hoặc body là mảng, trả 400", async () => {
  const empty = await request("POST", "/auth/register");
  assert.equal(empty.status, 400);
  assert.deepEqual(
    empty.body.errors.map((error) => error.field),
    ["email", "mat_khau", "ho_ten", "tuoi"],
  );
  const array = await request("POST", "/auth/register", { body: [] });
  assert.equal(array.status, 400);
  assert.deepEqual(array.body.errors, [{ field: "body", message: "Dữ liệu phải là một object" }]);
});

test("trường lạ trong body bị bỏ qua", async () => {
  const res = await register({ nguoi_dung_id: 999999, anh_dai_dien: "/images/x.png" });
  assert.equal(res.status, 201);
  assert.notEqual(res.body.data.nguoi_dung_id, 999999);
  assert.equal(res.body.data.anh_dai_dien, null);
});

test("đăng nhập trả token chỉ chứa nguoi_dung_id và hồ sơ không có mật khẩu", async () => {
  const { body } = await register();
  const res = await login(account.email, PASSWORD);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.nguoi_dung, body.data);
  const payload = jwt.verify(res.body.data.accessToken, env.JWT_SECRET);
  assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "nguoi_dung_id"]);
  assert.equal(payload.exp - payload.iat, 3600);
});

test("đăng nhập được khi email viết hoa hoặc thừa dấu cách", async () => {
  await register();
  assert.equal((await login("  AN@Example.COM ", PASSWORD)).status, 200);
});

test("sai email và sai mật khẩu trả cùng một thông báo 401", async () => {
  await register();
  const wrongPassword = await login(account.email, "sai-mat-khau");
  const wrongEmail = await login("khong-co@example.com", PASSWORD);
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword.body, {
    statusCode: 401,
    message: "Email hoặc mật khẩu không đúng",
  });
  assert.deepEqual(wrongEmail, wrongPassword);
});

test("mật khẩu 72 byte thêm ký tự thừa không đăng nhập được", async () => {
  const mat_khau = "a".repeat(72);
  assert.equal((await register({ mat_khau })).status, 201);
  assert.equal((await login(account.email, mat_khau)).status, 200);
  assert.equal((await login(account.email, `${mat_khau}b`)).status, 401);
});

test("đăng nhập thiếu trường hoặc có ký tự NUL trả 400", async () => {
  assert.equal((await login(account.email, undefined)).status, 400);
  assert.equal((await login(undefined, PASSWORD)).status, 400);
  assert.equal((await login("an\u0000@example.com", PASSWORD)).status, 400);
});

test("GET /users/me trả hồ sơ của đúng chủ token", async () => {
  const an = await registerAndLogin(request, "an@example.com", "Nguyễn An");
  const binh = await registerAndLogin(request, "binh@example.com", "Trần Bình");
  for (const { user, token } of [an, binh]) {
    const res = await request("GET", "/users/me", { token });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, user);
    assert.equal("mat_khau" in res.body.data, false);
  }
});

test("token thiếu, sai, hết hạn hoặc của user đã xóa đều trả 401", async () => {
  const { user, token } = await registerAndLogin(request, account.email);
  const payload = { nguoi_dung_id: user.nguoi_dung_id };
  const sign = (data, secret, options) => jwt.sign(data, secret, options);

  const badTokens = {
    thiếu: undefined,
    "chuỗi bừa": "abc",
    "sai secret": sign(payload, "x".repeat(32)),
    "hết hạn": sign(payload, env.JWT_SECRET, { expiresIn: -1 }),
    "sai thuật toán": sign(payload, env.JWT_SECRET, { algorithm: "HS512" }),
    "không ký": sign(payload, null, { algorithm: "none" }),
    "thiếu id": sign({}, env.JWT_SECRET),
    "id sai kiểu": sign({ nguoi_dung_id: "1" }, env.JWT_SECRET),
  };
  for (const [label, badToken] of Object.entries(badTokens)) {
    const res = await request("GET", "/users/me", { token: badToken });
    assert.equal(res.status, 401, label);
    assert.deepEqual(Object.keys(res.body), ["statusCode", "message"], label);
  }

  const basic = await fetch(`${server.baseUrl}/api/users/me`, {
    headers: { Authorization: `Basic ${token}` },
  });
  assert.equal(basic.status, 401);

  assert.equal((await request("GET", "/users/me", { token })).status, 200);
  await prisma.nguoi_dung.delete({ where: { nguoi_dung_id: user.nguoi_dung_id } });
  assert.equal((await request("GET", "/users/me", { token })).status, 401);
});
