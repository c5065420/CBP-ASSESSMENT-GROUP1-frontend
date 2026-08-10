import { useCallback, useState } from "react";

export type DialogName =
  | "newShipment"
  | "editShipment"
  | "deleteShipment"
  | "registerDevice"
  | "editDevice"
  | "deleteDevice"
  | "changeRole"
  | null;

export interface DialogState {
  name: Exclude<DialogName, null>;
  target?: string;
}

interface UseDialogResult {
  dialog: DialogState | null;
  open: (name: DialogState["name"], target?: string) => void;
  close: () => void;
}

/**
 * useDialog — single hook that manages which CRUD dialog is open. The list
 * pages call `open("newShipment")` / `open("editShipment", shipmentId)` etc.
 */
export default function useDialog(): UseDialogResult {
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const open = useCallback((name: DialogState["name"], target?: string) => {
    setDialog({ name, target });
  }, []);

  const close = useCallback(() => setDialog(null), []);

  return { dialog, open, close };
}
