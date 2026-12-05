import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Check, Clock, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import BookDemoModal, { formatTime } from "@/components/ops/BookDemoModal";
import { Btn, Card, Drawer, EmptyState, Field, Input, Modal, Select } from "@/components/ops/ui";
import { badgeClass, fmtDate } from "@/components/ops/statusMeta";
import { updateBooking } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/bookings")({
  head: () => ({ meta: [{ title: "Bookings · OpsPilot" }] }),
  component: Bookings,
});

function Bookings() {
  const { data } = useWorkspace();
  const { run, pending } = useAction(updateBooking);
  const [active, setActive] = useState(null);
  const [reschedule, setReschedule] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("18:00");
  const [newDemo, setNewDemo] = useState(false);

  const bookings = data?.bookings || [];
  const leads = data?.leads || [];

  async function setStatus(booking, status) {
    try {
      await run({ id: booking.id, status });
      toast.success(status === "Done" ? "Marked done" : "Marked missed");
      setActive(null);
    } catch (err) {
      toast.error(err?.message || "Could not update the booking");
    }
  }

  async function saveReschedule() {
    if (!reschedule) return;
    try {
      await run({ id: reschedule.id, status: "Scheduled", date, time });
      toast.success("Booking saved");
      setReschedule(null);
      setActive(null);
    } catch (err) {
      toast.error(err?.message || "Could not reschedule");
    }
  }

  function openReschedule(booking) {
    setDate(booking.date);
    setTime(booking.time);
    setReschedule(booking);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Bookings</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">Free demo classes scheduled with parents.</p>
        </div>
        <Btn onClick={() => setNewDemo(true)}>Book demo</Btn>
      </div>

      <Card className="overflow-hidden">
        {bookings.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No demos booked"
              description="Book a demo from a Lead to see it here."
              action={<Btn onClick={() => setNewDemo(true)}>Book Demo</Btn>}
            />
          ) : (
            <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-hairline text-[12px] text-ink-secondary">
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-2 py-2.5 font-medium">Time</th>
                    <th className="px-2 py-2.5 font-medium">Lead</th>
                    <th className="px-2 py-2.5 font-medium">Course</th>
                    <th className="px-2 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => setActive(b)}
                      className="cursor-pointer border-b border-hairline text-[14px] last:border-0 hover:bg-[#FAFAFC]"
                    >
                      <td className="px-4 py-3 font-medium text-ink">{fmtDate(b.date)}</td>
                      <td className="px-2 py-3 text-ink-secondary">{formatTime(b.time)}</td>
                      <td className="px-2 py-3 text-ink">{b.lead_name}</td>
                      <td className="px-2 py-3 text-ink-secondary">{b.course || "—"}</td>
                      <td className="px-2 py-3">
                        <span className={badgeClass(b.status)}>{b.status}</span>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          <Btn size="sm" variant="secondary" onClick={() => setStatus(b, "Done")} disabled={pending}>
                            <Check className="h-3.5 w-3.5" /> Mark Done
                          </Btn>
                          <Btn size="sm" variant="secondary" onClick={() => setStatus(b, "Missed")} disabled={pending}>
                            <X className="h-3.5 w-3.5" /> Mark Missed
                          </Btn>
                          <Btn size="sm" variant="secondary" onClick={() => openReschedule(b)}>
                            <Clock className="h-3.5 w-3.5" /> Reschedule
                          </Btn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-hairline md:hidden">
              {bookings.map((b) => (
                <li key={b.id} className="px-4 py-3" onClick={() => setActive(b)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-ink">{b.lead_name}</p>
                      <p className="mt-0.5 truncate text-[12px] text-ink-secondary">
                        {fmtDate(b.date)} · {formatTime(b.time)} · {b.course || "Course not set"}
                      </p>
                    </div>
                    <span className={badgeClass(b.status)}>{b.status}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <Btn size="sm" variant="secondary" onClick={() => setStatus(b, "Done")} disabled={pending}>
                      <Check className="h-3.5 w-3.5" /> Mark Done
                    </Btn>
                    <Btn size="sm" variant="secondary" onClick={() => setStatus(b, "Missed")} disabled={pending}>
                      <X className="h-3.5 w-3.5" /> Mark Missed
                    </Btn>
                    <Btn size="sm" variant="secondary" onClick={() => openReschedule(b)}>
                      <Clock className="h-3.5 w-3.5" /> Reschedule
                    </Btn>
                  </div>
                </li>
              ))}
            </ul>
            </>
          )}
      </Card>

      <Drawer
        open={!!active}
        onOpenChange={(v) => !v && setActive(null)}
        title={active?.lead_name || ""}
        subtitle={active ? `${fmtDate(active.date)} · ${formatTime(active.time)}` : ""}
        footer={
          active ? (
            <div className="flex flex-wrap gap-2">
              <Btn size="sm" onClick={() => setStatus(active, "Done")} disabled={pending}>
                Mark done
              </Btn>
              <Btn size="sm" variant="secondary" onClick={() => setStatus(active, "Missed")} disabled={pending}>
                Mark missed
              </Btn>
              <Btn size="sm" variant="secondary" onClick={() => openReschedule(active)}>
                Reschedule
              </Btn>
            </div>
          ) : null
        }
      >
        {active ? (
          <dl className="space-y-3 text-[14px]">
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">Status</dt>
              <dd>
                <span className={badgeClass(active.status)}>{active.status}</span>
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">Course</dt>
              <dd className="font-medium text-ink">{active.course || "—"}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">Date</dt>
              <dd className="font-medium text-ink">{fmtDate(active.date)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-secondary">Time</dt>
              <dd className="font-medium text-ink">{formatTime(active.time)}</dd>
            </div>
          </dl>
        ) : null}
      </Drawer>

      <Modal
        open={!!reschedule}
        onOpenChange={(v) => !v && setReschedule(null)}
        title="Reschedule demo"
        description={reschedule?.lead_name}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Time">
              <Select value={time} onChange={(e) => setTime(e.target.value)}>
                {["10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00"].map((x) => (
                  <option key={x} value={x}>
                    {formatTime(x)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Btn variant="secondary" onClick={() => setReschedule(null)}>
              Cancel
            </Btn>
            <Btn onClick={saveReschedule} disabled={pending}>
              Save
            </Btn>
          </div>
        </div>
      </Modal>

      <BookDemoModal
        open={newDemo}
        onOpenChange={setNewDemo}
        lead={leads.find((l) => l.status !== "Paid") || leads[0]}
      />
    </div>
  );
}
