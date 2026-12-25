import { AppError } from "../common/app-error.js";

// Nhận { params, query, body }, mỗi phần là một zod schema.
// Dữ liệu hợp lệ nằm ở res.locals, vì Express 5 không cho gán lại req.query.
export const validate = (schemas) => (req, res, next) => {
  const errors = [];

  for (const [part, schema] of Object.entries(schemas)) {
    // Request không có body thì req.body là undefined.
    const result = schema.safeParse(req[part] ?? {});
    if (result.success) {
      res.locals[part] = result.data;
      continue;
    }
    for (const { path, message } of result.error.issues) {
      errors.push(
        path.length > 0
          ? { field: path.join("."), message }
          : { field: part, message: "Dữ liệu phải là một object" },
      );
    }
  }

  if (errors.length > 0) throw new AppError(400, "Dữ liệu không hợp lệ", errors);
  next();
};
