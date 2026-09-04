import { useId } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

interface FieldBaseProps {
  label: string;
  /** Renders the red required asterisk next to the label. */
  required?: boolean;
  hint?: ReactNode;
  error?: string | null;
  /** Styles the wrapper with the .bad state (crit border + tinted background). */
  bad?: boolean;
  className?: string;
}

interface FieldInputProps extends FieldBaseProps {
  as?: "input";
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
}

type SelectOption = string | { value: string; label: string };

interface FieldSelectProps extends FieldBaseProps {
  as: "select";
  selectProps?: SelectHTMLAttributes<HTMLSelectElement>;
  /** Options rendered inside the <select>. */
  options?: SelectOption[];
}

type FieldProps = FieldInputProps | FieldSelectProps;

/**
 * Field — ports the .field styles from coldline_prototype.html (lines 44-52):
 * 11px uppercase label, 42px inputs, 7px radius, hint + error slots, and the
 * custom select caret (drawn with two conic-gradient masks so the token colour
 * stays theme-driven).
 */
export default function Field(props: FieldProps) {
  const id = useId();
  const { label, required, hint, error, bad = false, className = "" } = props;
  const controlId = `field-${id}`;

  const inputClass = [
    "h-[42px] w-full rounded-[7px] border-[1.5px] bg-surface px-3 text-text",
    "placeholder:text-faint disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted",
    "focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:outline-steel",
    bad ? "border-crit bg-[#FFFBFB]" : "border-line",
  ].join(" ");

  return (
    <div className={`mb-[18px] ${className}`}>
      <label
        htmlFor={controlId}
        className="mb-1 block text-[11px] font-semibold tracking-[0.7px] text-muted"
      >
        {label}
        {required && <span className="text-crit"> *</span>}
      </label>

      {props.as === "select" ? (
        <select
          id={controlId}
          {...props.selectProps}
          className={`${inputClass} appearance-none pr-9 [background-image:linear-gradient(45deg,transparent_50%,var(--muted)_50%),linear-gradient(135deg,var(--muted)_50%,transparent_50%)] [background-position:calc(100%-18px)_19px,calc(100%-13px)_19px] [background-size:5px_5px] [background-repeat:no-repeat]`}
        >
          {(props.options ?? []).map((option) => {
            const value = typeof option === "string" ? option : option.value;
            const label = typeof option === "string" ? option : option.label;
            return (
              <option key={value} value={value}>
                {label}
              </option>
            );
          })}
        </select>
      ) : (
        <input id={controlId} {...props.inputProps} className={inputClass} />
      )}

      {hint && (
        <p className="mt-[5px] text-[11px] leading-[1.45] text-muted">{hint}</p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-[5px] flex items-start gap-[5px] text-[11.5px] font-semibold text-crit"
        >
          {error}
        </p>
      )}
    </div>
  );
}

/*
 * Example (input):
 *   <Field label="Origin" required error={errors.from}
 *          inputProps={{ value: from, onChange: (e) => setFrom(e.target.value) }} />
 * Example (select):
 *   <Field as="select" label="Cargo type"
 *          selectProps={{ value: cargo, onChange: (e) => setCargo(e.target.value) }}>
 */
