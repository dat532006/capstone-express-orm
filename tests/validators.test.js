import assert from "node:assert/strict";
import { test } from "node:test";
import { imageParamsSchema, paginationSchema } from "../src/common/validators.js";

const isValidId = (hinh_id) => imageParamsSchema.safeParse({ hinh_id }).success;
const isValidPage = (query) => paginationSchema.safeParse(query).success;

test("id ảnh chỉ nhận số nguyên từ 1 đến 2147483647", () => {
  assert.deepEqual(imageParamsSchema.parse({ hinh_id: "10" }), { hinh_id: 10 });
  assert.ok(isValidId("2147483647"));
  for (const id of ["0", "-1", "1.5", "1e3", "0x10", "abc", " 1", "2147483648", "99999999999"]) {
    assert.equal(isValidId(id), false, id);
  }
});

test("phân trang có giá trị mặc định và giới hạn", () => {
  assert.deepEqual(paginationSchema.parse({}), { page: 1, pageSize: 20 });
  assert.deepEqual(paginationSchema.parse({ page: "3", pageSize: "50" }), { page: 3, pageSize: 50 });
  for (const query of [
    { page: "0" },
    { page: "abc" },
    { page: "" },
    { page: ["1", "2"] },
    { pageSize: "0" },
    { pageSize: "51" },
  ]) {
    assert.equal(isValidPage(query), false, JSON.stringify(query));
  }
});
