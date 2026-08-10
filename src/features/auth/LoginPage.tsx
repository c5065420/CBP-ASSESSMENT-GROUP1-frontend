import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../app/hooks";
import { login } from "./authSlice";
import { SEED_USERS } from "../../api/fixtures";
import type { Role } from "../../api/types";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormErrors {
  email?: string;
  pw?: string;
}

/**
 * LoginPage — reproduces the #login section of coldline_prototype.html
 * (lines 213-243): ink brand pane with the SVG motif, 340px sign-in form,
 * submit-time validation, prototype role switch.
 */
export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [email, setEmail] = useState("u.akpoguma@oakleigh-cold.co.uk");
  const [pw, setPw] = useState("prototype");
  const [role, setRole] = useState<Role>("Admin");
  const [errors, setErrors] = useState<FormErrors>({});

  /** First fixture account with the picked role — matches the HTML's sign-in. */
  const account = useMemo(
    () => SEED_USERS.find((u) => u.role === role) ?? SEED_USERS[0],
    [role],
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const nextErrors: FormErrors = {};
    if (!EMAIL_RE.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (pw.length < 6) {
      nextErrors.pw = "Password must be at least 6 characters.";
    }
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstBad = document.querySelector<HTMLElement>(
        "#login-email, #login-pw",
      );
      firstBad?.focus();
      return;
    }

    dispatch(login({ user: account.u, role }));
    navigate("/shipments");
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
            label="Email"
            required
            error={errors.email}
            bad={Boolean(errors.email)}
            inputProps={{
              id: "login-email",
              type: "email",
              autoComplete: "username",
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
          <Field
            as="select"
            label="Sign in as (prototype role switch)"
            hint="Admin can actuate hardware and edit thresholds. User is read-only."
            options={["Admin", "User"]}
            selectProps={{
              value: role,
              onChange: (e) => setRole(e.target.value as Role),
            }}
          />

          <Button wide type="submit">
            Sign in
          </Button>

          <p className="mt-[22px] border-t border-line pt-4 text-[10.5px] leading-[1.55] text-muted">
            Prototype only — no real authentication. The role you pick controls
            what the interface permits, which is how role-based access control
            will behave once JWT auth is wired in.
          </p>
        </form>
      </div>
    </div>
  );
}
