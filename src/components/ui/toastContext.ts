import { createContext, useContext } from "react";
import type { ToastContextValue } from "./toastTypes";

export const ToastContext = createContext<ToastContextValue | null>(null);

/** Access the toast notifier — `toast(title, body?, kind?)`. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}
