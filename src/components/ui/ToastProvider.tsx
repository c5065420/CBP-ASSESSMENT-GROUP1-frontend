import { useCallback, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ToastItem, ToastKind } from "./toastTypes";
import Toast from "./Toast";
import { DISMISS_MS } from "./toastConstants";
import { ToastContext } from "./toastContext";

/**
 * ToastProvider — ports the toast() helper of coldline_prototype.html
 * (lines 169-178): bottom-right stack, auto-dismiss, dismiss button, slide
 * animation, accessible status region.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, body?: string, kind: ToastKind = "ok") => {
      const id = nextId.current++;
      setToasts((current) => [...current, { id, title, body, kind }]);
      window.setTimeout(() => dismiss(id), DISMISS_MS);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-[76px] right-5 z-[300] flex max-w-[340px] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <Toast key={toast.id} item={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
