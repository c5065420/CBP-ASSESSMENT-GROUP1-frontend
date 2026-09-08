import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks";
import { login } from "./authSlice";
import { useRegisterMutation } from "../../api/coldlineApi";
import { fieldError, formError } from "../../api/errors";
import AuthLayout from "./AuthLayout";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

interface FormErrors {
  username?: string;
  email?: string;
  password?: string;
  passwordConfirm?: string;
  form?: string;
}

/**
 * SignupPage — self-service registration, mirroring LoginPage's layout and
 * validation style. Posts to POST /api/auth/register/, which returns the
 * same {token, username, role} shape as login, so a new account signs
 * straight in rather than bouncing back to the sign-in form.
 */
export default function SignupPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [doRegister, { isLoading }] = useRegisterMutation();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextErrors: FormErrors = {};
    if (!username.trim()) nextErrors.username = "Enter a username.";
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    if (!password) {
      nextErrors.password = "Enter a password.";
    } else if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (passwordConfirm !== password) {
      nextErrors.passwordConfirm = "Passwords do not match.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      const result = await doRegister({
        username: username.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
      }).unwrap();
      dispatch(
        login({ user: result.username, role: result.role, token: result.token }),
      );
      navigate("/readings");
    } catch (err) {
      setErrors({
        username: fieldError(err, "username"),
        email: fieldError(err, "email"),
        password: fieldError(err, "password"),
        passwordConfirm: fieldError(err, "password_confirm"),
        form: formError(err, "Could not create your account. Please try again."),
      });
    }
  };

  return (
    <AuthLayout>
      <form className="w-[340px]" onSubmit={handleSubmit} noValidate>
        <h2 className="mb-2 font-display text-[32px] font-bold text-text">
          Create an account
        </h2>
        <p className="mb-6 text-[13px] text-muted">
          Sign up to start monitoring your shipments.
        </p>

        <Field
          label="Username"
          required
          error={errors.username}
          bad={Boolean(errors.username)}
          inputProps={{
            id: "signup-username",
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
          label="Email"
          required
          error={errors.email}
          bad={Boolean(errors.email)}
          inputProps={{
            id: "signup-email",
            type: "email",
            autoComplete: "email",
            value: email,
            onChange: (e) => {
              setEmail(e.target.value);
              setErrors((prev) => ({ ...prev, email: undefined }));
            },
          }}
        />
        <Field
          label="Password"
          required
          hint="At least 8 characters."
          error={errors.password}
          bad={Boolean(errors.password)}
          inputProps={{
            id: "signup-password",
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
            id: "signup-password-confirm",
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
          {isLoading ? "Creating account…" : "Create account"}
        </Button>

        <p className="mt-[22px] border-t border-line pt-4 text-center text-[11.5px] text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-steel hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
