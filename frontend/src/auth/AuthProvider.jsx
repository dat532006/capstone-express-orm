import { useCallback, useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, onSessionExpired, setToken } from "../api/client.js";
import { AuthContext } from "./auth-context.js";

const GUEST = { status: "guest", user: null, notice: null };

// status: loading (đang kiểm tra token cũ), guest, user, error (không gọi được server)
export function AuthProvider({ children }) {
  const [state, setState] = useState(() =>
    getToken() ? { ...GUEST, status: "loading" } : GUEST,
  );

  const setUser = useCallback((user) => setState({ status: "user", user, notice: null }), []);

  const logout = useCallback((notice = null) => {
    clearToken();
    setState({ ...GUEST, notice });
  }, []);

  useEffect(() => {
    onSessionExpired(() => logout("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."));
  }, [logout]);

  useEffect(() => {
    if (state.status !== "loading") return undefined;
    const controller = new AbortController();
    api
      .get("/users/me", { signal: controller.signal })
      .then(setUser)
      .catch((err) => {
        // 401 đã được xử lý ở onSessionExpired.
        if (controller.signal.aborted || err.status === 401) return;
        setState({ status: "error", user: null, notice: err.message });
      });
    return () => controller.abort();
  }, [state.status, setUser]);

  const value = useMemo(() => {
    const login = async (email, mat_khau) => {
      const data = await api.post("/auth/login", { email, mat_khau });
      setToken(data.accessToken);
      setUser(data.nguoi_dung);
    };
    return {
      ...state,
      login,
      // API đăng ký không trả token, nên đăng nhập luôn sau khi đăng ký.
      register: async (form) => {
        await api.post("/auth/register", form);
        await login(form.email, form.mat_khau);
      },
      logout: () => logout(),
      retry: () => setState({ ...GUEST, status: "loading" }),
      setUser,
    };
  }, [state, setUser, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
