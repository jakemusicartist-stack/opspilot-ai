import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Field, Input, Modal, Select, Textarea } from "@/components/ops/ui";
import { createInvoice } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";
import { inr } from "@/components/ops/statusMeta";

export default function InvoiceModal({ open, onOpenChange, lead }) {
  const { data } = useWorkspace();
  const { run, pending } = useAction(createInvoice);
  const leads = data?.leads || [];
  const courses = data?.courses || [];

  const [leadId, setLeadId] = useState(lead?.id || "");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});

  const selectedLead = leads.find((l) => l.id === leadId);
  const course = courses.find((c) => c.name === selectedLead?.course_interested);

  useEffect(() => {
    if (!open) return;
    setLeadId(lead?.id || "");
    const fee = courses.find((c) => c.name === lead?.course_interested)?.fees;
    setAmount(lead?.id && fee ? String(fee) : "");
    setErrors({});
  }, [open, lead, courses]);

  function pickLead(id) {
    setLeadId(id);
    const next = leads.find((l) => l.id === id);
    const fee = courses.find((c) => c.name === next?.course_interested)?.fees;
    setAmount(fee ? String(fee) : "");
  }

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!leadId) next.lead = "Select a lead to invoice.";
    if (!Number(amount) || Number(amount) <= 0) next.amount = "Amount must be greater than zero.";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      const res = await run({ leadId, amount: Number(amount), dueDate, note });
      toast.success(res?.duplicate ? "That invoice already exists" : "Invoice sent for approval");
      onOpenChange?.(false);
      setNote("");
    } catch (err) {
      setErrors({ amount: err?.message || "Could not create the invoice" });
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Create invoice"
      description="Every invoice waits in Approvals before it is sent to the parent."
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Lead" error={errors.lead}>
          <Select value={leadId} onChange={(e) => pickLead(e.target.value)}>
            <option value="">Select a lead</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} · {l.course_interested || "no course"}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (₹)" error={errors.amount} hint={course ? `${course.name} · ${inr(course.fees)}` : undefined}>
            <Input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="25000"
            />
          </Field>
          <Field label="Due date">
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>

        <Field label="Note (optional)">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Admission fee, term 1" />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Btn variant="secondary" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Btn>
          <Btn type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create invoice"}
          </Btn>
        </div>

        <p className="text-[11px] leading-[1.45] text-[#AEAEB2]">
          Demo Mode - No real money moves. Payments are simulated for safety. Mark Paid only updates the demo record.
        </p>
      </form>
    </Modal>
  );
}
