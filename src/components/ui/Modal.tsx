import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Renders the narrow (420px) variant. */
  narrow?: boolean;
  children: ReactNode;
  /** Footer actions, right-aligned above a canvas footer strip. */
  footer?: ReactNode;
  /** Optional left-aligned footnote inside the footer. */
  footNote?: ReactNode;
}

const FOCUSABLE =
  'button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])';

/**
 * Modal — ports the backdrop/modal behaviour of coldline_prototype.html
 * (lines 155-167): pop animation, focus trap, Esc-to-close, backdrop click.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  narrow = false,
  children,
  footer,
  footNote,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Restore focus to the previously focused element on close.
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    lastFocusedRef.current = previouslyFocused;

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [],
      ).filter((el) => !el.hasAttribute("disabled"));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    // Focus the first interactive element once open.
    const first = focusables()[0];
    first?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      lastFocusedRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-ink/55 p-5 animate-fade"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`flex max-h-[90vh] w-full flex-col rounded-[12px] bg-surface shadow-card animate-pop ${
          narrow ? "max-w-[420px]" : "max-w-[520px]"
        }`}
      >
        <header className="border-b border-line px-6 pb-[14px] pt-[22px]">
          <h2
            id="modal-title"
            className="font-display text-[19px] font-bold text-text"
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-[12px] leading-[1.5] text-muted">
              {subtitle}
            </p>
          )}
        </header>

        <div className="overflow-auto px-6 py-5">{children}</div>

        {footer && (
          <footer className="flex flex-wrap items-center gap-2.5 rounded-b-[12px] border-t border-line bg-canvas px-6 py-4">
            {footNote && (
              <span className="mr-auto self-center text-[11.5px] text-muted">
                {footNote}
              </span>
            )}
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

/*
 * Example:
 *   <Modal open={open} onClose={close} title="New shipment"
 *          footer={<><Button variant="ghost" onClick={close}>Cancel</Button>
 *                   <Button type="submit" form="shipment-form">Create</Button></>}>
 *     <form id="shipment-form">…</form>
 *   </Modal>
 */
