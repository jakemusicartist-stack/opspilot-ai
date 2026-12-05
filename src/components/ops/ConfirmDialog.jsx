import { useState } from "react";
import { Btn, Field, Modal, Textarea } from "@/components/ops/ui";

export default function ConfirmDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  withReason = false,
  onConfirm,
}) {
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await onConfirm?.(reason);
      onOpenChange?.(false);
      setReason("");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description} className="max-w-sm">
      <div className="space-y-4">
        {withReason ? (
          <Field label="Reason">
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional note" />
          </Field>
        ) : null}
        <div className="flex justify-end gap-2">
          <Btn variant="secondary" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Btn>
          <Btn
            onClick={confirm}
            disabled={pending}
            className={tone === "danger" ? "bg-[#FF3B30] text-white hover:bg-[#E0342A]" : undefined}
          >
            {pending ? "Working…" : confirmLabel}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
