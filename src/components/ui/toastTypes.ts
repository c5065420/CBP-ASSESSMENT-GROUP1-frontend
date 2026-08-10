export type ToastKind = "ok" | "warn" | "err";

export interface ToastItem {
  id: number;
  title: string;
  body?: string;
  kind: ToastKind;
}

export interface ToastContextValue {
  notify: (title: string, body?: string, kind?: ToastKind) => void;
}
