import type { ToastItem, ToastKind } from "./toastTypes";

const KIND_BORDER: Record<ToastKind, string> = {
  ok: "border-l-safe",
  warn: "border-l-warn",
  err: "border-l-crit",
};

interface ToastProps {
  item: ToastItem;
  onDismiss: (id: number) => void;
}

/**
 * Toast — a single toast row, matching the .toast styles in
 * coldline_prototype.html (lines 169-178): ink card, coloured left border,
 * title + optional body, dismiss button, slide-in animation.
 */
export default function Toast({ item, onDismiss }: ToastProps) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-[9px] border-l-[3px] bg-ink px-4 py-[13px] text-[12.5px] text-white shadow-card animate-slide ${KIND_BORDER[item.kind]}`}
    >
      <div className="min-w-0">
        <b className="mb-0.5 block">{item.title}</b>
        {item.body && (
          <small className="block text-[11px] leading-[1.45] text-[#93A9B3]">
            {item.body}
          </small>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(item.id)}
        className="ml-auto flex h-4 w-4 shrink-0 items-center justify-center text-[15px] leading-none text-faint hover:text-white"
      >
        ×
      </button>
    </div>
  );
}
