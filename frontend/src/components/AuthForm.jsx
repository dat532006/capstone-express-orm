import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../auth/auth-context.js";
import { Field } from "./Field.jsx";
import { SlowServerHint } from "./Status.jsx";

export function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const { login, register, notice } = useAuth();
  const { state } = useLocation();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const { tuoi, ...form } = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(true);
    setError(null);
    try {
      if (isRegister) await register({ ...form, tuoi: Number(tuoi) });
      else await login(form.email, form.mat_khau);
    } catch (err) {
      setError(err);
      setSubmitting(false);
    }
  };

  const fields = error?.fields ?? {};
  const hasFieldError = Object.keys(fields).length > 0;
  return (
    <form className="auth-form" onSubmit={submit}>
      <h2 id="auth-title">Welcome to my picture</h2>
      {isRegister && <p>Tìm những ý tưởng mới để thử</p>}
      {notice && !error && <p className="form-notice">{notice}</p>}
      <Field
        label="Email"
        name="email"
        type="email"
        placeholder="Email"
        autoComplete="email"
        required
        maxLength={255}
        error={fields.email}
      />
      <Field
        label="Mật khẩu"
        name="mat_khau"
        type="password"
        placeholder={isRegister ? "Tạo mật khẩu" : "Mật khẩu"}
        autoComplete={isRegister ? "new-password" : "current-password"}
        required
        minLength={isRegister ? 6 : undefined}
        error={fields.mat_khau}
      />
      {isRegister && (
        <>
          <Field
            label="Họ tên"
            name="ho_ten"
            placeholder="Họ tên"
            autoComplete="name"
            required
            maxLength={255}
            error={fields.ho_ten}
          />
          <Field
            label="Tuổi"
            name="tuoi"
            type="number"
            placeholder="Tuổi"
            required
            min={1}
            max={120}
            error={fields.tuoi}
          />
        </>
      )}
      {error && !hasFieldError && (
        <p className="form-error" role="alert">
          {error.message}
        </p>
      )}
      <button type="submit" className="button button--primary button--wide" disabled={submitting}>
        {isRegister ? "Đăng ký" : "Đăng nhập"}
      </button>
      {submitting && <SlowServerHint />}
      <p className="auth-form__switch">
        {isRegister ? "Đã có tài khoản? " : "Chưa có tài khoản? "}
        <Link to={isRegister ? "/login" : "/register"} state={state}>
          {isRegister ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>
    </form>
  );
}
