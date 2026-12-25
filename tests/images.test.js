import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { prisma } from "../src/common/prisma.js";
import {
  createClient,
  createForm,
  createImage,
  createUser,
  listUploads,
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

const summary = ({ nguoi_dung_id, ho_ten, anh_dai_dien }) => ({
  nguoi_dung_id,
  ho_ten,
  anh_dai_dien,
});
const post = (token, ...fields) => request("POST", "/images", { token, form: createForm(...fields) });
const search = async (keyword) => {
  const query = new URLSearchParams({ ten_hinh: keyword });
  const res = await request("GET", `/images/search?${query}`, { token: an.token });
  return res.body.data.items.map((item) => item.ten_hinh);
};

test("thêm ảnh trả 201 và mở được file bằng duong_dan", async () => {
  const res = await post(
    an.token,
    ["ten_hinh", "  Mèo con "],
    ["mo_ta", " Mèo nhà mình "],
    ["nguoi_dung_id", String(binh.user.nguoi_dung_id)],
    ["hinh_anh", PNG],
  );
  assert.equal(res.status, 201);
  const { hinh_id, duong_dan, ...image } = res.body.data;
  assert.ok(Number.isInteger(hinh_id));
  assert.deepEqual(image, {
    ten_hinh: "Mèo con",
    mo_ta: "Mèo nhà mình",
    nguoi_dung: summary(an.user),
  });
  // File gửi lên khai là anh.jpg, nhưng nội dung là PNG.
  assert.match(duong_dan, /^\/images\/[0-9a-f-]{36}\.png$/);

  const file = await fetch(server.baseUrl + duong_dan);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), PNG);
});

test("nhận JPG và WEBP theo nội dung file", async () => {
  const samples = {
    jpg: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]),
    webp: Buffer.from("RIFF\x24\x00\x00\x00WEBPVP8 ", "latin1"),
  };
  for (const [extension, content] of Object.entries(samples)) {
    const res = await post(an.token, ["ten_hinh", extension], ["hinh_anh", content]);
    assert.equal(res.status, 201, extension);
    assert.ok(res.body.data.duong_dan.endsWith(`.${extension}`), extension);
  }
});

test("mo_ta không gửi hoặc gửi rỗng đều là null", async () => {
  const missing = await post(an.token, ["ten_hinh", "A"], ["hinh_anh", PNG]);
  const blank = await post(an.token, ["ten_hinh", "B"], ["mo_ta", "  "], ["hinh_anh", PNG]);
  assert.equal(missing.body.data.mo_ta, null);
  assert.equal(blank.body.data.mo_ta, null);
});

test("thêm ảnh sai trả 400, đúng trường, không để lại file hay bản ghi", async () => {
  const name = ["ten_hinh", "A"];
  const cases = {
    "không có file": ["hinh_anh", [name]],
    "file văn bản": ["hinh_anh", [name, ["hinh_anh", Buffer.from("không phải ảnh")]]],
    "file rỗng": ["hinh_anh", [name, ["hinh_anh", Buffer.alloc(0)]]],
    "file RIFF không phải WEBP": ["hinh_anh", [name, ["hinh_anh", Buffer.from("RIFF1234WAVEfmt ")]]],
    "sai tên trường": ["hinh_anh", [name, ["anh", PNG]]],
    "hai file": ["hinh_anh", [name, ["hinh_anh", PNG], ["hinh_anh", PNG]]],
    "thiếu tên": ["ten_hinh", [["hinh_anh", PNG]]],
    "tên toàn khoảng trắng": ["ten_hinh", [["ten_hinh", "  "], ["hinh_anh", PNG]]],
    "tên quá dài": ["ten_hinh", [["ten_hinh", "a".repeat(256)], ["hinh_anh", PNG]]],
    "tên có NUL": ["ten_hinh", [["ten_hinh", "a\u0000"], ["hinh_anh", PNG]]],
    "mô tả quá dài": ["mo_ta", [name, ["mo_ta", "a".repeat(1001)], ["hinh_anh", PNG]]],
  };
  for (const [label, [field, fields]] of Object.entries(cases)) {
    const res = await post(an.token, ...fields);
    assert.equal(res.status, 400, label);
    assert.deepEqual(res.body.errors.map((error) => error.field), [field], label);
    assert.deepEqual(listUploads(), [], label);
  }
  assert.equal(await prisma.hinh_anh.count(), 0);
});

test("form multipart hỏng hoặc body JSON trả 400", async () => {
  const broken = await fetch(`${server.baseUrl}/api/images`, {
    method: "POST",
    headers: { Authorization: `Bearer ${an.token}`, "Content-Type": "multipart/form-data" },
    body: "x",
  });
  assert.equal(broken.status, 400);
  const json = await request("POST", "/images", { token: an.token, body: { ten_hinh: "A" } });
  assert.equal(json.status, 400);
});

test("file đúng 20MB được nhận, quá 20MB trả 413 và không để lại file", async () => {
  const content = Buffer.alloc(20 * 1024 * 1024 + 1);
  PNG.copy(content);
  const tooLarge = await post(an.token, ["ten_hinh", "A"], ["hinh_anh", content]);
  assert.equal(tooLarge.status, 413);
  assert.deepEqual(listUploads(), []);

  const maximum = await post(an.token, ["ten_hinh", "A"], ["hinh_anh", content.subarray(0, -1)]);
  assert.equal(maximum.status, 201);
});

test("gửi file không có token trả 401 và không ghi gì vào server", async () => {
  const res = await post(undefined, ["ten_hinh", "A"], ["hinh_anh", PNG]);
  assert.equal(res.status, 401);
  assert.deepEqual(listUploads(), []);
});

test("ghi database lỗi thì xóa file vừa upload", async (t) => {
  t.mock.method(console, "error", () => {});
  await rejectWrites(t, "hinh_anh", "ten_hinh");
  const res = await post(an.token, ["ten_hinh", "LỖI"], ["hinh_anh", PNG]);
  assert.deepEqual(res, { status: 500, body: { statusCode: 500, message: "Lỗi máy chủ" } });
  assert.deepEqual(listUploads(), []);
});

test("danh sách ảnh có phân trang, mới nhất trước", async () => {
  const ids = [];
  for (const name of ["A", "B", "C"]) ids.push((await createImage(request, an.token, name)).hinh_id);

  const first = await request("GET", "/images?pageSize=2", { token: binh.token });
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.data.items.map((item) => item.hinh_id), [ids[2], ids[1]]);
  assert.deepEqual(first.body.data.pagination, { page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
  assert.deepEqual(first.body.data.items[0].nguoi_dung, summary(an.user));

  const farAway = await request("GET", "/images?page=2147483647&pageSize=50", { token: an.token });
  assert.equal(farAway.status, 200);
  assert.deepEqual(farAway.body.data.items, []);

  for (const query of ["page=0", "pageSize=100", "page=abc"]) {
    assert.equal((await request("GET", `/images?${query}`, { token: an.token })).status, 400, query);
  }
});

test("tìm kiếm không phân biệt hoa thường, dấu và coi ký tự đặc biệt là chữ thường", async () => {
  const names = ["Mèo con", "Đồng hồ", "Giảm 50% giá", "a_b", "c\\d", "Tom's"];
  for (const name of names) await createImage(request, an.token, name);

  const cases = {
    meo: ["Mèo con"],
    "MÈO CON": ["Mèo con"],
    "  dong ho ": ["Đồng hồ"],
    ["Đồng".normalize("NFD")]: ["Đồng hồ"],
    "%": ["Giảm 50% giá"],
    "％": ["Giảm 50% giá"],
    _: ["a_b"],
    "\\": ["c\\d"],
    "'": ["Tom's"],
    "' OR 1=1 --": [],
    "không có": [],
  };
  for (const [keyword, expected] of Object.entries(cases)) {
    assert.deepEqual(await search(keyword), expected, keyword);
  }
});

test("tìm kiếm có phân trang và bắt buộc có từ khóa", async () => {
  for (const name of ["Hoa 1", "Lá", "Hoa 2", "Hoa 3"]) await createImage(request, an.token, name);
  const res = await request("GET", "/images/search?ten_hinh=hoa&page=2&pageSize=2", {
    token: an.token,
  });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.items.map((item) => item.ten_hinh), ["Hoa 1"]);
  assert.deepEqual(res.body.data.pagination, { page: 2, pageSize: 2, totalItems: 3, totalPages: 2 });

  for (const query of ["", "?ten_hinh=", "?ten_hinh=%20", "?ten_hinh=a%00", "?ten_hinh=a&page=0"]) {
    const invalid = await request("GET", `/images/search${query}`, { token: an.token });
    assert.equal(invalid.status, 400, query);
  }
});

test("chi tiết ảnh kèm người tạo, không lộ email", async () => {
  const image = await createImage(request, an.token);
  const res = await request("GET", `/images/${image.hinh_id}`, { token: binh.token });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, image);
  assert.deepEqual(Object.keys(res.body.data.nguoi_dung).sort(), [
    "anh_dai_dien",
    "ho_ten",
    "nguoi_dung_id",
  ]);
});

test("id ảnh sai trả 400, không tồn tại trả 404, ở mọi API theo id", async () => {
  const routes = [
    ["GET", ""],
    ["DELETE", ""],
    ["GET", "/comments"],
    ["POST", "/comments", { noi_dung: "Đẹp" }],
    ["GET", "/saved"],
    ["POST", "/saved"],
    ["DELETE", "/saved"],
  ];
  for (const [method, suffix, body] of routes) {
    const label = `${method} ${suffix}`;
    for (const [id, status] of [["abc", 400], ["99999999999", 400], ["2147483647", 404]]) {
      const res = await request(method, `/images/${id}${suffix}`, { token: an.token, body });
      assert.equal(res.status, status, `${label} ${id}`);
    }
    const anonymous = await request(method, `/images/1${suffix}`, { body });
    assert.equal(anonymous.status, 401, label);
  }
});

test("chủ ảnh xóa được ảnh cùng bình luận, lượt lưu và file", async () => {
  const image = await createImage(request, an.token);
  const kept = await createImage(request, an.token);
  const url = `/images/${image.hinh_id}`;
  await request("POST", `${url}/comments`, { token: binh.token, body: { noi_dung: "Đẹp" } });
  await request("POST", `${url}/saved`, { token: binh.token });

  const res = await request("DELETE", url, { token: an.token });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data, { hinh_id: image.hinh_id });
  assert.equal(await prisma.binh_luan.count(), 0);
  assert.equal(await prisma.luu_anh.count(), 0);
  assert.equal(uploadExists(image.duong_dan), false);
  assert.equal(uploadExists(kept.duong_dan), true);
  assert.equal((await request("DELETE", url, { token: an.token })).status, 404);
});

test("người khác xóa ảnh nhận 403 và ảnh còn nguyên", async () => {
  const image = await createImage(request, an.token);
  const res = await request("DELETE", `/images/${image.hinh_id}`, { token: binh.token });
  assert.equal(res.status, 403);
  assert.equal(uploadExists(image.duong_dan), true);
  assert.equal((await request("GET", `/images/${image.hinh_id}`, { token: an.token })).status, 200);
});

test("xóa ảnh vẫn thành công khi file đã mất", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const image = await createImage(request, an.token);
  resetUploads();
  const res = await request("DELETE", `/images/${image.hinh_id}`, { token: an.token });
  assert.equal(res.status, 200);
  assert.equal(log.mock.callCount(), 1);
});

test("3 request xóa cùng một ảnh đồng thời chỉ thành công một lần", async () => {
  const { hinh_id } = await createImage(request, an.token);
  const results = await Promise.all(
    Array.from({ length: 3 }, () => request("DELETE", `/images/${hinh_id}`, { token: an.token })),
  );
  assert.deepEqual(results.map((res) => res.status).sort(), [200, 404, 404]);
});

test("ảnh bị request khác xóa giữa chừng thì trả 404", async () => {
  const { hinh_id } = await createImage(request, an.token);
  let pending;
  // Transaction chưa commit nên request vẫn đọc thấy ảnh, rồi phải chờ khóa ở bước xóa.
  await prisma.$transaction(async (tx) => {
    await tx.hinh_anh.delete({ where: { hinh_id } });
    pending = request("DELETE", `/images/${hinh_id}`, { token: an.token });
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  assert.equal((await pending).status, 404);
});
