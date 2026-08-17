import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks";
import { login } from "./authSlice";
import { useLoginMutation } from "../../api/coldlineApi";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

interface FormErrors {
  username?: string;
  pw?: string;
  form?: string;
}

/**
 * LoginPage — reproduces the #login section of coldline_prototype.html
 * (lines 213-243): ink brand pane with the SVG motif, 340px sign-in form,
 * submit-time validation. Authenticates against the Django backend's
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
      navigate("/shipments");
    } catch {
      setErrors({ form: "Incorrect username or password." });
    }
  };

  return (
    <div className="flex min-h-screen font-body">
      {/* Brand pane */}
      <div className="relative flex flex-[0_0_44%] flex-col justify-center bg-ink px-16 py-14 text-white">
        <div className="absolute left-16 top-12 font-display text-2xl font-bold tracking-[3px]">
          COLDLINE
        </div>
        <h1 className="mb-4 font-display text-[44px] font-bold leading-[1.12]">
          Every shipment,
          <br />
          <span className="text-safe">inside the band.</span>
        </h1>
        <p className="max-w-[400px] text-[14px] leading-[1.6] text-[#93A9B3]">
          Live temperature, humidity and shock monitoring for
          temperature-sensitive freight.
        </p>
        <div
          className="mt-12 h-24 max-w-[432px] rounded-[8px] bg-ink-soft"
          aria-hidden="true"
        >
          <svg viewBox="0 0 432 96" className="h-full w-full">
            <rect
              x="0"
              y="24"
              width="432"
              height="48"
              fill="#0E7C66"
              opacity="0.16"
            />
            <line
              x1="0"
              y1="24"
              x2="432"
              y2="24"
              stroke="#0E7C66"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <line
              x1="0"
              y1="72"
              x2="432"
              y2="72"
              stroke="#0E7C66"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <path
              d="M0,56 L86,48 L172,52 L236,34 L296,12 L356,30 L432,50"
              fill="none"
              stroke="#2E7FA8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="296" cy="12" r="4.5" fill="#B3261E" />
          </svg>
        </div>
      </div>

      {/* Form pane */}
      <div className="flex flex-1 items-center justify-center p-10">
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

          <p className="mt-[22px] border-t border-line pt-4 text-[10.5px] leading-[1.55] text-muted">
            Your role (Admin or User) is assigned by your logistics manager
            and determines what this interface permits.
          </p>
        </form>
      </div>
    </div>
  );
}
