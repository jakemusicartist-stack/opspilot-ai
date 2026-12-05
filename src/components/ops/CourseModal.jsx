import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Field, Input, Modal, Textarea } from "@/components/ops/ui";
import { saveCourse } from "@/lib/local-ops";
import { useAction } from "@/lib/workspace";

const BATCHES = ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM"];

export default function CourseModal({ open, onOpenChange, course }) {
  const { run, pending } = useAction(saveCourse);
  const [name, setName] = useState("");
  const [fees, setFees] = useState("");
  const [batches, setBatches] = useState([]);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(course?.name || "");
    setFees(course?.fees ? String(course.fees) : "");
    setBatches(course?.batch_times || []);
    setDescription(course?.description || "");
    setError("");
  }, [open, course]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !Number(fees)) {
      setError("Course name and fees are required.");
      return;
    }
    try {
      await run({ id: course?.id, name: name.trim(), fees: Number(fees), batch_times: batches, description });
      toast.success(course ? "Course updated" : "Course added");
      onOpenChange?.(false);
    } catch (err) {
      setError(err?.message || "Could not save the course");
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange} title={course ? "Edit course" : "Add course"}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <Field label="Course name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Class 11 JEE" />
          </Field>
          <Field label="Fees (₹)">
            <Input type="number" value={fees} onChange={(e) => setFees(e.target.value)} placeholder="25000" />
          </Field>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink-secondary">Batch times</p>
          <div className="flex flex-wrap gap-2">
            {BATCHES.map((b) => {
              const active = batches.includes(b);
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBatches(active ? batches.filter((x) => x !== b) : [...batches, b])}
                  className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                    active
                      ? "border-[#0071E3] bg-[#E8F2FF] text-[#0071E3]"
                      : "border-hairline bg-white text-ink-secondary hover:bg-[#F5F5F7]"
                  }`}
                >
                  {b}
                </button>
              );
            })}
          </div>
        </div>
        <Field label="Short description">
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Full syllabus with weekly tests."
          />
        </Field>
        {error ? <p className="text-[13px] text-[#FF3B30]">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <Btn variant="secondary" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Btn>
          <Btn type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save course"}
          </Btn>
        </div>
      </form>
    </Modal>
  );
}
