import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import DataTransfer from "@/components/ops/DataTransfer";
import DemoBanner from "@/components/ops/DemoBanner";
import { Btn, Card, Field, Input, Segmented, Switch } from "@/components/ops/ui";
import { updateInstitute } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Settings · OpsPilot" }] }),
  component: Settings,
});

const TABS = [
  { value: "Institute", label: "Institute" },
  { value: "Notifications", label: "Notifications" },
  { value: "Automation", label: "Automation" },
  { value: "Data", label: "Data" },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEVELS = [
  { value: "draft_only", label: "Draft only" },
  { value: "auto_faqs", label: "Auto-reply FAQs" },
  { value: "auto_book", label: "Auto-reply + book" },
];

function Settings() {
  const { data } = useWorkspace();
  const { run, pending } = useAction(updateInstitute);
  const institute = data?.institute;
  const [tab, setTab] = useState("Institute");
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!institute) return;
    setForm({
      name: institute.name || "",
      phone: institute.phone || "",
      city: institute.city || "",
      owner_name: institute.owner_name || "",
      hours_start: institute.hours_start || "09:00",
      hours_end: institute.hours_end || "20:00",
      working_days: institute.working_days || [],
      notify_new_lead: institute.notify_new_lead !== false,
      notify_approval: institute.notify_approval !== false,
      notify_overdue: institute.notify_overdue !== false,
      auto_reply_faqs: institute.auto_reply_faqs !== false,
      auto_follow_up: institute.auto_follow_up !== false,
      auto_reminder: !!institute.auto_reminder,
      autonomy_level: institute.autonomy_level || "auto_faqs",
    });
  }, [institute?.id]);

  if (!form) return null;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function save(patch, message = "Saved") {
    try {
      await run({ patch });
      toast.success(message);
    } catch (err) {
      toast.error(err?.message || "Could not save");
    }
  }

  return (
    <div className="space-y-4">
      <DemoBanner />

      <div>
        <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Settings</h2>
        <p className="mt-1 text-[13px] text-ink-secondary">How the agent speaks for {institute?.name}.</p>
      </div>

      <Segmented options={TABS} value={tab} onChange={setTab} />

      {tab === "Institute" ? (
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Institute name">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Owner name">
              <Input value={form.owner_name} onChange={(e) => set("owner_name", e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={(e) => set("city", e.target.value)} />
            </Field>
            <Field label="Opens at">
              <Input type="time" value={form.hours_start} onChange={(e) => set("hours_start", e.target.value)} />
            </Field>
            <Field label="Closes at">
              <Input type="time" value={form.hours_end} onChange={(e) => set("hours_end", e.target.value)} />
            </Field>
          </div>

          <div className="mt-4">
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

          <div className="mt-5 flex justify-end">
            <Btn
              disabled={pending}
              onClick={() =>
                save(
                  {
                    name: form.name,
                    owner_name: form.owner_name,
                    phone: form.phone,
                    city: form.city,
                    hours_start: form.hours_start,
                    hours_end: form.hours_end,
                    working_days: form.working_days,
                  },
                  "Saved",
                )
              }
            >
              {pending ? "Saving…" : "Save"}
            </Btn>
          </div>
        </Card>
      ) : null}

      {tab === "Notifications" ? (
        <Card className="divide-y divide-hairline px-5">
          <Switch
            label="New lead alert"
            description="Tell me when a new WhatsApp inquiry arrives."
            checked={form.notify_new_lead}
            onChange={(v) => {
              set("notify_new_lead", v);
              save({ notify_new_lead: v }, "Notification preference saved");
            }}
          />
          <Switch
            label="Approval alert"
            description="Tell me when a money message needs my approval."
            checked={form.notify_approval}
            onChange={(v) => {
              set("notify_approval", v);
              save({ notify_approval: v }, "Notification preference saved");
            }}
          />
          <Switch
            label="Overdue alert"
            description="Tell me when an invoice passes its due date."
            checked={form.notify_overdue}
            onChange={(v) => {
              set("notify_overdue", v);
              save({ notify_overdue: v }, "Notification preference saved");
            }}
          />
        </Card>
      ) : null}

      {tab === "Automation" ? (
        <Card className="p-5">
          <div className="divide-y divide-hairline">
            <Switch
              label="Auto-reply for FAQs"
              description="Answer questions the institute has already written answers for."
              checked={form.auto_reply_faqs}
              onChange={(v) => {
                set("auto_reply_faqs", v);
                save({ auto_reply_faqs: v }, "Automation saved");
              }}
            />
            <Switch
              label="Auto follow-up"
              description="Queue a follow-up when a lead goes quiet for 24 hours."
              checked={form.auto_follow_up}
              onChange={(v) => {
                set("auto_follow_up", v);
                save({ auto_follow_up: v }, "Automation saved");
              }}
            />
            <Switch
              label="Auto invoice reminder"
              description="Queue a reminder before an invoice falls overdue."
              checked={form.auto_reminder}
              onChange={(v) => {
                set("auto_reminder", v);
                save({ auto_reminder: v }, "Automation saved");
              }}
            />
          </div>

          <div className="mt-4 border-t border-hairline pt-4">
            <p className="text-[15px] font-medium text-ink">Autonomy level</p>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Money messages always wait for your approval, whatever you pick here.
            </p>
            <div className="mt-3">
              <Segmented
                options={LEVELS}
                value={form.autonomy_level}
                onChange={(v) => {
                  set("autonomy_level", v);
                  save({ autonomy_level: v }, "Autonomy saved");
                }}
              />
            </div>
          </div>
        </Card>
      ) : null}

      {tab === "Data" ? <DataTransfer /> : null}
    </div>
  );
}
