import { useState } from "react";
import { toast } from "sonner";
import { Btn, Field, Input, Modal, Textarea } from "@/components/ops/ui";
import { simulateInquiry } from "@/lib/local-ops";
import { useAction } from "@/lib/workspace";

export default function SimulateInquiryModal({ open, onOpenChange, onCreated }) {
  const { run, pending } = useAction(simulateInquiry);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !phone.trim() || !body.trim()) {
      setError("Name, phone and the first message are all needed.");
      return;
    }
    try {
      const res = await run({ name: name.trim(), phone: phone.trim(), body: body.trim() });
      toast.success(res?.duplicate ? "That lead is already in your inbox" : "Lead created");
      setName("");
      setPhone("");
      setBody("");
      onOpenChange?.(false);
      onCreated?.(res);
    } catch (err) {
      setError(err?.message || "Could not start the conversation");
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Simulate a WhatsApp inquiry"
      description="The agent reads the course price from your courses before replying."
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Parent name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Neha Agarwal" />
        </Field>
        <Field label="Phone">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
        </Field>
        <Field label="First message">
          <Textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Hi, what are the fees for Class 11 JEE?"
          />
        </Field>
        {error ? <p className="text-[13px] text-[#FF3B30]">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <Btn variant="secondary" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Btn>
          <Btn type="submit" disabled={pending}>
            {pending ? "Sending…" : "Start conversation"}
          </Btn>
        </div>
      </form>
    </Modal>
  );
}
