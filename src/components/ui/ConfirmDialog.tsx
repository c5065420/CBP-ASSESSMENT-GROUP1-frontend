import type { ReactNode } from "react";
import Button from "./Button";
import Modal from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Rich body copy — render with <p> tags; static strings welcome. */
  children: ReactNode;
  confirmLabel?: string;
  /** Renders the danger (crit) confirm button. */
  danger?: boolean;
  onConfirm: () => void;
  footNote?: ReactNode;
}

/**
 * ConfirmDialog — thin wrapper over Modal for confirm/danger flows,
 * matching openConfirm() in coldline_prototype.html (lines 507-527).
 */
export default function ConfirmDialog({
  open,
  onClose,
  title,
  children,
  confirmLabel = "Confirm",
  danger = false,
  onConfirm,
  footNote,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      narrow
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={danger ? "danger" : "default"}
            onClick={() => {
              onClose();
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
      footNote={footNote}
    >
      <div className="text-[13px] leading-[1.65] text-muted">{children}</div>
    </Modal>
  );
}

/*
 * Example:
 *   <ConfirmDialog open={open} onClose={close} title="Delete SH-2418?"
 *                  confirmLabel="Delete shipment" danger onConfirm={doDelete}>
 *     This will remove the shipment and release its device.
 *   </ConfirmDialog>
 */
