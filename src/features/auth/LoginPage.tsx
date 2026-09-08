import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks";
import { login } from "./authSlice";
import { useLoginMutation } from "../../api/coldlineApi";
import AuthLayout from "./AuthLayout";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

interface FormErrors {
  username?: string;
  pw?: string;
  form?: string;
}

/**
 * LoginPage — reproduces the #login section of coldline_prototype.html
 * (lines 213-243): 340px sign-in form inside the shared AuthLayout brand
 * pane, submit-time validation. Authenticates against the Django backend's
 * token-auth endpoint (POST /api/auth/login/).
 */
export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [doLogin, { isLoading }] = useLoginMutation();

  const [username, setUsername] = useState("");
  const [pw, setPw] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextErrors: FormErrors = {};
    if (!username.trim()) {
      nextErrors.username = "Enter your username.";
    }
    if (!pw) {
      nextErrors.pw = "Enter your password.";
    }
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstBad = document.querySelector<HTMLElement>(
        "#login-username, #login-pw",
      );
      firstBad?.focus();
      return;
    }

    try {
      const result = await doLogin({
        username: username.trim(),
        password: pw,
      }).unwrap();
      dispatch(
        login({ user: result.username, role: result.role, token: result.token }),
      );
      navigate("/readings");
    } catch {
      setErrors({ form: "Incorrect username or password." });
    }
  };

  return (
    <AuthLayout>
      <form className="w-[340px]" onSubmit={handleSubmit} noValidate>
        <h2 className="mb-2 font-display text-[32px] font-bold text-text">
          Sign in
        </h2>
        <p className="mb-6 text-[13px] text-muted">
          Use the account issued by your logistics manager.
        </p>

        <Field
          label="Username"
          required
          error={errors.username}
          bad={Boolean(errors.username)}
          inputProps={{
            id: "login-username",
            type: "text",
            autoComplete: "username",
            value: username,
            onChange: (e) => {
              setUsername(e.target.value);
              setErrors((prev) => ({ ...prev, username: undefined }));
            },
          }}
        />
        <Field
          label="Password"
          required
          error={errors.pw}
          bad={Boolean(errors.pw)}
          inputProps={{
            id: "login-pw",
            type: "password",
            autoComplete: "current-password",
            value: pw,
            onChange: (e) => {
              setPw(e.target.value);
              setErrors((prev) => ({ ...prev, pw: undefined }));
            },
          }}
        />

        {errors.form && (
          <p
            role="alert"
            className="mb-[18px] text-[11.5px] font-semibold text-crit"
          >
            {errors.form}
          </p>
        )}

        <Button wide type="submit" disabled={isLoading}>
          {isLoading ? "Signing in…" : "Sign in"}
        </Button>

        <p className="mt-3 text-center text-[12px] text-muted">
          <Link
            to="/forgot-password"
            className="font-semibold text-steel hover:underline"
          >
            Forgot your password?
          </Link>
        </p>

        <p className="mt-[22px] border-t border-line pt-4 text-[10.5px] leading-[1.55] text-muted">
          Your role (Admin or User) is assigned by your logistics manager
          and determines what this interface permits.
        </p>

        <p className="mt-3 text-center text-[12px] text-muted">
          New here?{" "}
          <Link
            to="/signup"
            className="font-semibold text-steel hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
