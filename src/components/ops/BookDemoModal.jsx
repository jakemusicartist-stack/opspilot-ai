import { useState } from "react";
import { toast } from "sonner";
import { Btn, Field, Input, Modal, Select } from "@/components/ops/ui";
import { bookDemo } from "@/lib/local-ops";
import { useAction } from "@/lib/workspace";

const TIMES = ["10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00"];

const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function BookDemoModal({ open, onOpenChange, lead }) {
  const { run, pending } = useAction(bookDemo);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState("18:00");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!lead?.id) {
      setError("Select a lead first.");
      return;
    }
    try {
      const res = await run({ leadId: lead.id, date, time });
      toast.success(res?.duplicate ? "That demo is already booked" : "Booking saved");
      onOpenChange?.(false);
    } catch (err) {
      setError(err?.message || "Could not save the booking");
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Book a demo class"
      description={lead ? `${lead.name} · ${lead.course_interested || "course not set"}` : undefined}
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Time">
            <Select value={time} onChange={(e) => setTime(e.target.value)}>
              {TIMES.map((t) => (
                <option key={t} value={t}>
                  {formatTime(t)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {error ? <p className="text-[13px] text-[#FF3B30]">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <Btn variant="secondary" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Btn>
          <Btn type="submit" disabled={pending}>
            {pending ? "Saving…" : "Confirm demo"}
          </Btn>
        </div>
      </form>
    </Modal>
  );
}

export function formatTime(time) {
  if (!time) return "";
  const [h, m] = time.split(":");
  const hour = Number(h);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}${m && m !== "00" ? `:${m}` : ""} ${suffix}`;
}
