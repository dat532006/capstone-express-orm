import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "../src/common/prisma.js";
import {
  collectAllPages,
  createClient,
  createImage,
  createUser,
  resetDatabase,
  resetUploads,
  startServer,
} from "./helpers.js";

let server;
let request;
let an;
let binh;
let image;

before(async () => {
  server = await startServer();
  request = createClient(server.baseUrl);
});
beforeEach(async () => {
  resetUploads();
  await resetDatabase();
  an = await createUser("an@example.com", "Nguyễn An");
  binh = await createUser("binh@example.com", "Trần Bình");
  image = await createImage(request, an.token);
});
after(async () => {
  resetUploads();
  await server.stop();
});

const comment = (token, noi_dung) =>
  request("POST", `/images/${image.hinh_id}/comments`, { token, body: { noi_dung } });
const saved = (method, token) => request(method, `/images/${image.hinh_id}/saved`, { token });

test("thêm bình luận trả 201 và hiện đầu danh sách", async () => {
  await comment(an.token, "Bình luận cũ");
  const res = await comment(binh.token, "  Đẹp quá 😺 ");
  assert.equal(res.status, 201);
  const { binh_luan_id, ngay_binh_luan, ...rest } = res.body.data;
  assert.ok(Number.isInteger(binh_luan_id));
  assert.ok(Math.abs(Date.now() - new Date(ngay_binh_luan)) < 10_000);
  assert.deepEqual(rest, {
    hinh_id: image.hinh_id,
    noi_dung: "Đẹp quá 😺",
    nguoi_dung: { nguoi_dung_id: binh.user.nguoi_dung_id, ho_ten: "Trần Bình", anh_dai_dien: null },
  });

  const list = await request("GET", `/images/${image.hinh_id}/comments`, { token: an.token });
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.data.items.map((item) => item.noi_dung), ["Đẹp quá 😺", "Bình luận cũ"]);
  assert.deepEqual(list.body.data.items[0], res.body.data);
  assert.equal(list.body.data.pagination.totalItems, 2);
});

test("danh sách bình luận chỉ gồm bình luận của ảnh đó", async () => {
  const other = await createImage(request, an.token);
  await comment(an.token, "Ảnh một");
  const res = await request("GET", `/images/${other.hinh_id}/comments`, { token: an.token });
  assert.deepEqual(res.body.data, {
    items: [],
    pagination: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
  });
});

test("nội dung bình luận sai trả 400, đúng 1000 ký tự thì được", async () => {
  for (const noi_dung of [undefined, "", "   ", 123, "a\u0000", "a".repeat(1001)]) {
    const res = await comment(an.token, noi_dung);
    assert.equal(res.status, 400, String(noi_dung).slice(0, 20));
    assert.deepEqual(res.body.errors.map((error) => error.field), ["noi_dung"]);
  }
  assert.equal((await comment(an.token, "ệ".repeat(1000))).status, 201);
});

test("lật hết trang bình luận không lặp, không thiếu dù trùng thời gian", async () => {
  const row = { nguoi_dung_id: an.user.nguoi_dung_id, hinh_id: image.hinh_id, noi_dung: "x" };
  const ngay_binh_luan = new Date();
  await prisma.binh_luan.createMany({
    data: Array.from({ length: 67 }, () => ({ ...row, ngay_binh_luan })),
  });
  const url = `/images/${image.hinh_id}/comments`;
  const ids = await collectAllPages(request, an.token, url, "binh_luan_id");
  assert.equal(ids.length, 67);
  assert.equal(new Set(ids).size, 67);
});

test("lưu và bỏ lưu ảnh, gọi lặp vẫn thành công và chỉ ảnh hưởng user đó", async () => {
  const state = async (token) => (await saved("GET", token)).body.data;
  const { hinh_id } = image;
  assert.deepEqual(await state(binh.token), { hinh_id, da_luu: false });

  for (let i = 0; i < 2; i += 1) {
    const res = await saved("POST", binh.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, { hinh_id, da_luu: true });
  }
  assert.equal(await prisma.luu_anh.count(), 1);
  assert.deepEqual(await state(binh.token), { hinh_id, da_luu: true });
  assert.deepEqual(await state(an.token), { hinh_id, da_luu: false });

  await saved("DELETE", an.token);
  assert.deepEqual(await state(binh.token), { hinh_id, da_luu: true });
  for (let i = 0; i < 2; i += 1) {
    const res = await saved("DELETE", binh.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, { hinh_id, da_luu: false });
  }
  assert.deepEqual(await state(binh.token), { hinh_id, da_luu: false });
});

test("5 request lưu đồng thời đều trả 200 và chỉ có một bản ghi", async () => {
  for (let round = 0; round < 5; round += 1) {
    await prisma.luu_anh.deleteMany();
    const results = await Promise.all(Array.from({ length: 5 }, () => saved("POST", an.token)));
    assert.deepEqual(results.map((res) => res.status), [200, 200, 200, 200, 200]);
    assert.equal(await prisma.luu_anh.count(), 1);
  }
});
