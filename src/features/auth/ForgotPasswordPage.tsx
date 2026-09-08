import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useRequestPasswordResetMutation } from "../../api/coldlineApi";
import { fieldError, formError } from "../../api/errors";
import AuthLayout from "./AuthLayout";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";

/**
 * ForgotPasswordPage — requests a reset link from POST /api/auth/password-reset/.
 * The backend always returns the same response whether or not the email
 * matches an account (so this can't be used to enumerate users), so the
 * confirmation screen here is generic rather than reporting success/failure.
 */
export default function ForgotPasswordPage() {
  const [doRequestReset, { isLoading }] = useRequestPasswordResetMutation();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [formErrorMsg, setFormErrorMsg] = useState<string>();
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormErrorMsg(undefined);

    if (!email.trim()) {
      setEmailError("Enter your email address.");
      return;
    }

    try {
      await doRequestReset({ email: email.trim() }).unwrap();
      setSent(true);
    } catch (err) {
      setEmailError(fieldError(err, "email"));
      setFormErrorMsg(formError(err, "Something went wrong. Please try again."));
    }
  };

  if (sent) {
    return (
      <AuthLayout>
        <div className="w-[340px]">
          <h2 className="mb-2 font-display text-[32px] font-bold text-text">
            Check your email
          </h2>
          <p className="mb-6 text-[13px] leading-[1.6] text-muted">
            If an account exists for <b className="text-text">{email}</b>,
            we&rsquo;ve sent a link to reset your password. It expires soon,
            so use it right away.
          </p>
          <Link to="/login">
            <Button wide variant="ghost" type="button">
              Back to sign in
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form className="w-[340px]" onSubmit={handleSubmit} noValidate>
        <h2 className="mb-2 font-display text-[32px] font-bold text-text">
          Reset your password
        </h2>
        <p className="mb-6 text-[13px] leading-[1.6] text-muted">
          Enter the email on your account and we&rsquo;ll send you a link to
          reset your password.
        </p>

        <Field
          label="Email"
          required
          error={emailError}
          bad={Boolean(emailError)}
          inputProps={{
            id: "forgot-email",
            type: "email",
            autoComplete: "email",
            value: email,
            onChange: (e) => {
              setEmail(e.target.value);
              setEmailError(undefined);
            },
          }}
        />

        {formErrorMsg && (
          <p
            role="alert"
            className="mb-[18px] text-[11.5px] font-semibold text-crit"
          >
            {formErrorMsg}
          </p>
        )}

        <Button wide type="submit" disabled={isLoading}>
          {isLoading ? "Sending…" : "Send reset link"}
        </Button>

        <p className="mt-[22px] border-t border-line pt-4 text-center text-[11.5px] text-muted">
          <Link to="/login" className="font-semibold text-steel hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
