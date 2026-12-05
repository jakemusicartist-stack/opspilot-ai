import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Btn, Card, Field, Input, Textarea } from "@/components/ops/ui";
import { createInstitute } from "@/lib/local-ops";
import { useAction } from "@/lib/workspace";
import { inr } from "@/components/ops/statusMeta";

export const Route = createFileRoute("/_authed/onboarding")({
  head: () => ({ meta: [{ title: "Set up · OpsPilot" }] }),
  component: Onboarding,
});

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BATCHES = ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM"];

const emptyCourse = () => ({ name: "", fees: "", batch_times: [], description: "" });

// Sample courses so a new institute opens with a complete, working demo.
const SAMPLE_COURSES = [
  {
    name: "Class 11 JEE",
    fees: "25000",
    batch_times: ["4:00 PM", "6:00 PM"],
    description: "JEE Main and Advanced syllabus with weekly tests.",
  },
  {
    name: "Class 12 NEET",
    fees: "28000",
    batch_times: ["5:00 PM", "7:00 PM"],
    description: "Full NEET syllabus with biology and chemistry focus.",
  },
  {
    name: "Foundation 9-10",
    fees: "15000",
    batch_times: ["4:00 PM"],
    description: "Strong basics for boards and competitive prep.",
  },
];

function Onboarding() {
  const navigate = useNavigate();
  const { run, pending } = useAction(createInstitute);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    city: "",
    owner_name: "",
    hours_start: "09:00",
    hours_end: "20:00",
    working_days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    faqs: [{ question: "", answer: "" }],
  });
  const [courses, setCourses] = useState(SAMPLE_COURSES);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setCourse = (i, key, value) =>
    setCourses((list) => list.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)));
  const validCourses = courses.filter((c) => c.name.trim() && Number(c.fees) > 0);

  const step1Ok = form.name.trim() && form.phone.trim() && form.city.trim() && form.owner_name.trim();

  function next() {
    setError("");
    if (step === 0 && !step1Ok) {
      setError("Institute name, phone, city and owner name are needed.");
      return;
    }
    if (step === 1 && !validCourses.length) {
      setError("Add at least one course with a name and fees.");
      return;
    }
    setStep((s) => Math.min(3, s + 1));
  }

  async function finish() {
    setError("");
    try {
      await run({ ...form, courses: validCourses });
      toast.success("Institute ready");
      navigate({ to: "/" });
    } catch (err) {
      setError(err?.message || "Could not save your institute");
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Set up your institute</h2>
        <p className="mt-1 text-[13px] text-ink-secondary">Four short steps. Everything can be edited later.</p>
      </div>

      <div className="mb-6 flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#0071E3]" : "bg-[#E8E8ED]"}`} />
        ))}
      </div>

      <Card className="p-6">
        {step === 0 ? (
          <div className="space-y-4">
            <h3 className="text-[17px] font-semibold text-ink">Institute details</h3>
            <Field label="Institute name">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Shikhar Classes" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone">
                <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="98765 43210" />
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Kota" />
              </Field>
            </div>
            <Field label="Owner name">
              <Input value={form.owner_name} onChange={(e) => set("owner_name", e.target.value)} placeholder="Your name" />
            </Field>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <h3 className="text-[17px] font-semibold text-ink">Courses</h3>
            <p className="text-[13px] text-ink-secondary">Three sample courses are filled in. Change the names and fees to yours.</p>
            {courses.map((course, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-hairline p-4">
                <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
                  <Field label="Course name">
                    <Input
                      value={course.name}
                      onChange={(e) => setCourse(i, "name", e.target.value)}
                      placeholder="Class 11 JEE"
                    />
                  </Field>
                  <Field label="Fees (₹)">
                    <Input
                      type="number"
                      value={course.fees}
                      onChange={(e) => setCourse(i, "fees", e.target.value)}
                      placeholder="25000"
                    />
                  </Field>
                </div>
                <div>
                  <p className="mb-1.5 text-[13px] font-medium text-ink-secondary">Batch times</p>
                  <div className="flex flex-wrap gap-2">
                    {BATCHES.map((b) => {
                      const active = course.batch_times.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() =>
                            setCourse(
                              i,
                              "batch_times",
                              active ? course.batch_times.filter((x) => x !== b) : [...course.batch_times, b],
                            )
                          }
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
                    value={course.description}
                    onChange={(e) => setCourse(i, "description", e.target.value)}
                    placeholder="Full JEE Main and Advanced syllabus with weekly tests."
                  />
                </Field>
                {courses.length > 1 ? (
                  <Btn variant="danger" size="sm" onClick={() => setCourses((list) => list.filter((_, idx) => idx !== i))}>
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Btn>
                ) : null}
              </div>
            ))}
            <Btn variant="secondary" onClick={() => setCourses((list) => [...list, emptyCourse()])}>
              <Plus className="h-4 w-4" /> Add another course
            </Btn>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <h3 className="text-[17px] font-semibold text-ink">Business hours and FAQs</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Opens at">
                <Input type="time" value={form.hours_start} onChange={(e) => set("hours_start", e.target.value)} />
              </Field>
              <Field label="Closes at">
                <Input type="time" value={form.hours_end} onChange={(e) => set("hours_end", e.target.value)} />
              </Field>
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-medium text-ink-secondary">Working days</p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => {
                  const active = form.working_days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        set("working_days", active ? form.working_days.filter((x) => x !== d) : [...form.working_days, d])
                      }
                      className={`rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                        active
                          ? "border-[#0071E3] bg-[#E8F2FF] text-[#0071E3]"
                          : "border-hairline bg-white text-ink-secondary hover:bg-[#F5F5F7]"
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-ink-secondary">FAQs the agent can answer</p>
              {form.faqs.map((faq, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-hairline p-4">
                  <Input
                    value={faq.question}
                    onChange={(e) =>
                      set("faqs", form.faqs.map((f, idx) => (idx === i ? { ...f, question: e.target.value } : f)))
                    }
                    placeholder="Do you provide study material?"
                  />
                  <Textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      set("faqs", form.faqs.map((f, idx) => (idx === i ? { ...f, answer: e.target.value } : f)))
                    }
                    placeholder="Yes, printed notes and weekly test series are included."
                  />
                </div>
              ))}
              <Btn variant="secondary" onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}>
                <Plus className="h-4 w-4" /> Add FAQ
              </Btn>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h3 className="text-[17px] font-semibold text-ink">Review and finish</h3>
            <div className="rounded-xl bg-[#F5F5F7] p-4">
              <p className="text-[15px] font-semibold text-ink">{form.name}</p>
              <p className="mt-0.5 text-[13px] text-ink-secondary">
                {form.owner_name} · {form.phone} · {form.city}
              </p>
              <p className="mt-1 text-[13px] text-ink-secondary">
                {form.hours_start} to {form.hours_end} · {form.working_days.join(", ")}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[13px] font-medium text-ink-secondary">Courses</p>
              {validCourses.map((c, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-hairline px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-ink">{c.name}</p>
                    <p className="text-[12px] text-ink-secondary">
                      {c.batch_times.length ? c.batch_times.join(", ") : "No batches set"}
                    </p>
                  </div>
                  <span className="text-[14px] font-semibold text-ink">{inr(c.fees)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      {error ? <p className="mt-4 text-[13px] text-[#FF3B30]">{error}</p> : null}

      <div className="mt-4 flex items-center justify-between">
        <Btn variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || pending}>
          Back
        </Btn>
        {step < 3 ? (
          <Btn onClick={next}>Continue</Btn>
        ) : (
          <Btn onClick={finish} disabled={pending}>
            {pending ? "Setting up…" : "Start using OpsPilot"}
          </Btn>
        )}
      </div>
    </div>
  );
}
