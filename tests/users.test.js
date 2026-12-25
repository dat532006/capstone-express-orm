import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "../src/common/prisma.js";
import {
  collectAllPages,
  createClient,
  createForm,
  createImage,
  createUser,
  listUploads,
  PASSWORD,
  PNG,
  rejectWrites,
  resetDatabase,
  resetUploads,
  startServer,
  uploadExists,
} from "./helpers.js";

let server;
let request;
let an;
let binh;

before(async () => {
  server = await startServer();
  request = createClient(server.baseUrl);
});
beforeEach(async () => {
  resetUploads();
  await resetDatabase();
  an = await createUser("an@example.com", "Nguyễn An");
  binh = await createUser("binh@example.com", "Trần Bình");
});
after(async () => {
  resetUploads();
  await server.stop();
});

const put = (token, ...fields) => request("PUT", "/users/me", { token, form: createForm(...fields) });
const putAvatar = (content = PNG) =>
  put(an.token, ["ho_ten", "An"], ["tuoi", "22"], ["anh_dai_dien", content]);
const me = async (token) => (await request("GET", "/users/me", { token })).body.data;

test("ảnh đã tạo và đã lưu chỉ gồm ảnh của chủ token", async () => {
  const first = await createImage(request, an.token, "Một");
  const second = await createImage(request, an.token, "Hai");
  const third = await createImage(request, binh.token, "Ba");
  // Lưu theo thứ tự khác với thứ tự tạo.
  await request("POST", `/images/${third.hinh_id}/saved`, { token: an.token });
  await request("POST", `/images/${first.hinh_id}/saved`, { token: an.token });

  const get = async (url, token) => (await request("GET", url, { token })).body.data;
  const created = await get("/users/me/created-images", an.token);
  assert.deepEqual(created.items, [second, first]);
  assert.equal(created.pagination.totalItems, 2);
  assert.deepEqual((await get("/users/me/created-images", binh.token)).items, [third]);

  const saved = await get("/users/me/saved-images", an.token);
  assert.deepEqual(saved.items.map(({ ngay_luu, ...image }) => image), [first, third]);
  assert.ok(saved.items.every((item) => !Number.isNaN(Date.parse(item.ngay_luu))));
  assert.deepEqual((await get("/users/me/saved-images", binh.token)).items, []);
});

test("lật hết trang ảnh đã lưu không lặp, không thiếu dù trùng thời gian", async () => {
  const { nguoi_dung_id } = an.user;
  const images = await prisma.hinh_anh.createManyAndReturn({
    data: Array.from({ length: 67 }, (_, index) => ({
      ten_hinh: `Ảnh ${index}`,
      duong_dan: "/images/x.png",
      nguoi_dung_id,
    })),
  });
  const ngay_luu = new Date();
  await prisma.luu_anh.createMany({
    data: images.map(({ hinh_id }) => ({ nguoi_dung_id, hinh_id, ngay_luu })),
  });
  const ids = await collectAllPages(request, an.token, "/users/me/saved-images", "hinh_id");
  assert.equal(ids.length, 67);
  assert.equal(new Set(ids).size, 67);
});

test("các API /users/me cần token và kiểm tra phân trang", async () => {
  for (const [method, url] of [
    ["PUT", "/users/me"],
    ["GET", "/users/me/saved-images"],
    ["GET", "/users/me/created-images"],
  ]) {
    assert.equal((await request(method, url)).status, 401, url);
    if (method === "GET") {
      assert.equal((await request(method, `${url}?pageSize=51`, { token: an.token })).status, 400);
    }
  }
});

test("sửa hồ sơ chỉ đổi họ tên và tuổi của chính mình", async () => {
  const res = await put(
    an.token,
    ["ho_ten", " Nguyễn Văn An "],
    ["tuoi", " 30 "],
    ["email", "moi@example.com"],
    ["mat_khau", "matkhaumoi"],
    ["nguoi_dung_id", String(binh.user.nguoi_dung_id)],
  );
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, { ...an.user, ho_ten: "Nguyễn Văn An", tuoi: 30 });
  assert.deepEqual(await me(an.token), res.body.data);
  assert.deepEqual(await me(binh.token), binh.user);
  const login = await request("POST", "/auth/login", {
    body: { email: "an@example.com", mat_khau: PASSWORD },
  });
  assert.equal(login.status, 200);
});

test("đổi ảnh đại diện thì xóa file cũ, không gửi ảnh thì giữ ảnh cũ", async () => {
  const first = (await putAvatar()).body.data.anh_dai_dien;
  assert.ok(uploadExists(first));
  const second = (await putAvatar()).body.data.anh_dai_dien;
  assert.notEqual(second, first);
  assert.deepEqual(listUploads().map((name) => `/images/${name}`), [second]);

  const res = await put(an.token, ["ho_ten", "An"], ["tuoi", "23"]);
  assert.equal(res.body.data.anh_dai_dien, second);
  assert.ok(uploadExists(second));
});

test("sửa hồ sơ sai trả 400, giữ nguyên hồ sơ và ảnh cũ", async () => {
  await putAvatar();
  const before = await me(an.token);
  const avatar = ["anh_dai_dien", PNG];
  const cases = {
    "thiếu tên": ["ho_ten", [["tuoi", "22"], avatar]],
    "thiếu tuổi": ["tuoi", [["ho_ten", "An"], avatar]],
    "tuổi 0": ["tuoi", [["ho_ten", "An"], ["tuoi", "0"], avatar]],
    "tuổi lẻ": ["tuoi", [["ho_ten", "An"], ["tuoi", "20.5"], avatar]],
    "file văn bản": ["anh_dai_dien", [["ho_ten", "An"], ["tuoi", "22"], ["anh_dai_dien", Buffer.from("x")]]],
  };
  for (const [label, [field, fields]] of Object.entries(cases)) {
    const res = await put(an.token, ...fields);
    assert.equal(res.status, 400, label);
    assert.deepEqual(res.body.errors.map((error) => error.field), [field], label);
  }
  assert.deepEqual(await me(an.token), before);
  assert.deepEqual(listUploads().map((name) => `/images/${name}`), [before.anh_dai_dien]);
});

test("ảnh đại diện quá 20MB trả 413 và giữ ảnh cũ", async () => {
  await putAvatar();
  const { anh_dai_dien } = await me(an.token);
  const content = Buffer.alloc(20 * 1024 * 1024 + 1);
  PNG.copy(content);
  assert.equal((await putAvatar(content)).status, 413);
  assert.deepEqual(listUploads().map((name) => `/images/${name}`), [anh_dai_dien]);
});

test("ghi database lỗi thì xóa file mới và giữ ảnh cũ", async (t) => {
  await putAvatar();
  const { anh_dai_dien } = await me(an.token);
  t.mock.method(console, "error", () => {});
  await rejectWrites(t, "nguoi_dung", "ho_ten");
  const res = await put(an.token, ["ho_ten", "LỖI"], ["tuoi", "22"], ["anh_dai_dien", PNG]);
  assert.equal(res.status, 500);
  assert.deepEqual(listUploads().map((name) => `/images/${name}`), [anh_dai_dien]);
});

test("file ảnh cũ đã mất thì đổi ảnh vẫn thành công và ảnh mới mở được", async (t) => {
  await putAvatar();
  resetUploads();
  t.mock.method(console, "error", () => {});
  const res = await putAvatar();
  assert.equal(res.status, 200);
  assert.equal((await fetch(server.baseUrl + res.body.data.anh_dai_dien)).status, 200);
});

test("đổi ảnh đại diện đồng thời không làm mất ảnh đang dùng", async (t) => {
  t.mock.method(console, "error", () => {});
  await putAvatar();
  for (let round = 0; round < 10; round += 1) {
    const results = await Promise.all([putAvatar(), putAvatar(), putAvatar()]);
    assert.deepEqual(results.map((res) => res.status), [200, 200, 200]);
    assert.ok(uploadExists((await me(an.token)).anh_dai_dien));
  }
});
