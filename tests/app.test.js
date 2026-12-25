import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import { app } from "../src/app.js";
import { env } from "../src/common/env.js";

const imagePath = path.join(env.UPLOAD_DIR, "app-test.png");
let server;
let baseUrl;

before(async () => {
  mkdirSync(env.UPLOAD_DIR, { recursive: true });
  writeFileSync(imagePath, "png");
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  rmSync(imagePath, { force: true });
});

const postJson = (body) =>
  fetch(`${baseUrl}/api/khong-co`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

test("route không tồn tại trả 404 đúng khuôn", async () => {
  const res = await fetch(`${baseUrl}/api/khong-co`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { statusCode: 404, message: "Không tìm thấy đường dẫn" });
});

test("JSON hỏng trả 400 đúng khuôn", async () => {
  const res = await postJson("{hong");
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), {
    statusCode: 400,
    message: "Dữ liệu gửi lên không đúng định dạng",
  });
});

test("JSON quá 100KB trả 413 đúng khuôn", async () => {
  const res = await postJson(JSON.stringify({ a: "x".repeat(200_000) }));
  assert.equal(res.status, 413);
  assert.deepEqual(await res.json(), { statusCode: 413, message: "Dữ liệu gửi lên quá lớn" });
});

test("ảnh xem được không cần token và cho phép origin khác", async () => {
  const res = await fetch(`${baseUrl}/images/app-test.png`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cross-origin-resource-policy"), "cross-origin");
});

test("ảnh không tồn tại trả 404 đúng khuôn", async () => {
  const res = await fetch(`${baseUrl}/images/khong-co.png`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).statusCode, 404);
});
