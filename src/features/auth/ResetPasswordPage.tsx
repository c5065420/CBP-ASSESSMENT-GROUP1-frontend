import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useConfirmPasswordResetMutation } from "../../api/coldlineApi";
import { fieldError, formError } from "../../api/errors";
import AuthLayout from "./AuthLayout";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

interface FormErrors {
  password?: string;
  passwordConfirm?: string;
  form?: string;
}

/**
 * ResetPasswordPage — the link landed on from the password-reset email
 * (/reset-password/:uid/:token, matching the URL the backend builds in
 * PasswordResetRequestView). Posts to POST /api/auth/password-reset/confirm/.
 */
export default function ResetPasswordPage() {
  const { uid, token } = useParams<{ uid: string; token: string }>();
  const navigate = useNavigate();
  const [doConfirmReset, { isLoading }] = useConfirmPasswordResetMutation();

  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!uid || !token) return;

    const nextErrors: FormErrors = {};
    if (!password) {
      nextErrors.password = "Enter a new password.";
    } else if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (passwordConfirm !== password) {
      nextErrors.passwordConfirm = "Passwords do not match.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      await doConfirmReset({
        uid,
        token,
        password,
        password_confirm: passwordConfirm,
      }).unwrap();
      setDone(true);
    } catch (err) {
      setErrors({
        password: fieldError(err, "password"),
        passwordConfirm: fieldError(err, "password_confirm"),
        form:
          fieldError(err, "uid") ??
          fieldError(err, "token") ??
          formError(err, "This reset link is invalid or has expired."),
      });
    }
  };

  if (!uid || !token) {
    return (
      <AuthLayout>
        <div className="w-[340px]">
          <h2 className="mb-2 font-display text-[32px] font-bold text-text">
            Invalid reset link
          </h2>
          <p className="mb-6 text-[13px] leading-[1.6] text-muted">
            This password reset link is incomplete. Request a new one below.
          </p>
          <Link to="/forgot-password">
            <Button wide type="button">
              Request a new link
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout>
        <div className="w-[340px]">
          <h2 className="mb-2 font-display text-[32px] font-bold text-text">
            Password reset
          </h2>
          <p className="mb-6 text-[13px] leading-[1.6] text-muted">
            Your password has been changed. You can now sign in with your
            new password.
          </p>
          <Button wide type="button" onClick={() => navigate("/login")}>
            Go to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form className="w-[340px]" onSubmit={handleSubmit} noValidate>
        <h2 className="mb-2 font-display text-[32px] font-bold text-text">
          Choose a new password
        </h2>
        <p className="mb-6 text-[13px] text-muted">
          Enter a new password for your account.
        </p>

        <Field
          label="New password"
          required
          hint="At least 8 characters."
          error={errors.password}
          bad={Boolean(errors.password)}
          inputProps={{
            id: "reset-password",
            type: "password",
            autoComplete: "new-password",
            value: password,
            onChange: (e) => {
              setPassword(e.target.value);
              setErrors((prev) => ({ ...prev, password: undefined }));
            },
          }}
        />
        <Field
          label="Confirm password"
          required
          error={errors.passwordConfirm}
          bad={Boolean(errors.passwordConfirm)}
          inputProps={{
            id: "reset-password-confirm",
            type: "password",
            autoComplete: "new-password",
            value: passwordConfirm,
            onChange: (e) => {
              setPasswordConfirm(e.target.value);
              setErrors((prev) => ({ ...prev, passwordConfirm: undefined }));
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
          {isLoading ? "Resetting…" : "Reset password"}
        </Button>
      </form>
    </AuthLayout>
  );
}
