const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || "http://localhost:3000").replace(/\/+$/, "");
const TOKEN_KEY = "accessToken";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const toImageUrl = (duong_dan) => API_ORIGIN + duong_dan;

export class ApiError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    // { ten_truong: "thông báo đầu tiên của trường đó" }
    this.fields = Object.fromEntries(errors.map(({ field, message: text }) => [field, text]).reverse());
  }
}

let handleSessionExpired = () => {};
export const onSessionExpired = (handler) => {
  handleSessionExpired = handler;
};

const send = async (method, path, { body, signal } = {}) => {
  const token = getToken();
  const isForm = body instanceof FormData;
  try {
    return await fetch(`${API_ORIGIN}/api${path}`, {
      method,
      signal,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isForm && { "Content-Type": "application/json" }),
      },
      body: isForm ? body : body && JSON.stringify(body),
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, "Không kết nối được máy chủ. Hãy kiểm tra server đã chạy chưa.");
  }
};

const request = async (method, path, options) => {
  const sentToken = getToken();
  const res = await send(method, path, options);
  const payload = await res.json().catch(() => null);
  if (res.ok && payload) return payload.data;

  // Bỏ qua nếu token đã đổi trong lúc chờ, ví dụ vừa đăng nhập lại.
  if (res.status === 401 && sentToken && sentToken === getToken()) handleSessionExpired();
  throw new ApiError(res.status, payload?.message ?? "Máy chủ trả về dữ liệu không hợp lệ", payload?.errors);
};

export const api = {
  get: (path, options) => request("GET", path, options),
  post: (path, body) => request("POST", path, { body }),
  put: (path, body) => request("PUT", path, { body }),
  delete: (path) => request("DELETE", path),
};
