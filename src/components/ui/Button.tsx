import type { ButtonHTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";

type Variant = "default" | "ghost" | "danger" | "warn";
type Size = "default" | "sm";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  wide?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  default: "bg-ink text-white hover:brightness-110",
  ghost: "bg-surface text-text border-[1.5px] border-line hover:bg-canvas",
  danger: "bg-crit text-white hover:brightness-110",
  warn: "bg-warn text-[#2B1D02] hover:brightness-110",
};

const SIZE_CLASSES: Record<Size, string> = {
  default: "h-11 px-5 text-[14px]",
  sm: "h-[34px] px-3.5 text-[12.5px]",
};

/**
 * Button — ports the .btn styles from coldline_prototype.html (lines 53-61).
 */
const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "default",
    size = "default",
    wide = false,
    className = "",
    type = "button",
    disabled,
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-[7px] font-semibold transition-[filter] duration-[120ms]",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        wide ? "w-full" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
});

export default Button;

/*
 * Example:
 *   <Button variant="danger" size="sm" onClick={...}>Delete shipment</Button>
 *   <Button wide variant="ghost" type="submit">Save changes</Button>
 */
