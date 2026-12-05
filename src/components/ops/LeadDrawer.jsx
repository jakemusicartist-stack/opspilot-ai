import { useEffect, useState } from "react";
import { toast } from "sonner";
import BookDemoModal, { formatTime } from "@/components/ops/BookDemoModal";
import ConfirmDialog from "@/components/ops/ConfirmDialog";
import InvoiceModal from "@/components/ops/InvoiceModal";
import { Btn, Drawer, Field, Textarea } from "@/components/ops/ui";
import { badgeClass, fmtDate, inr } from "@/components/ops/statusMeta";
import { sendFollowUp, updateLead } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export default function LeadDrawer({ lead, open, onOpenChange }) {
  const { data } = useWorkspace();
  const { run, pending } = useAction(updateLead);
  const followUp = useAction(sendFollowUp);
  const [followUpError, setFollowUpError] = useState("");
  const [notes, setNotes] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [lostOpen, setLostOpen] = useState(false);

  useEffect(() => {
    setNotes(lead?.notes || "");
  }, [lead?.id, lead?.notes]);

  useEffect(() => {
    setFollowUpError("");
  }, [lead?.id]);

  if (!lead) return null;

  const conversation = (data?.conversations || []).find((c) => c.lead_id === lead.id);
  const thread = (data?.messages || [])
    .filter((m) => m.conversation_id === conversation?.id)
    .sort(
      (a, b) =>
        new Date(a.created_date).getTime() - new Date(b.created_date).getTime() ||
        (a.direction === "inbound" ? -1 : 1),
    )
    .slice(-8);
  const bookings = (data?.bookings || []).filter((b) => b.lead_id === lead.id);
  const nextDemo =
    [...bookings].sort(
      (a, b) => new Date(`${a.date}T${a.time || "00:00"}`).getTime() - new Date(`${b.date}T${b.time || "00:00"}`).getTime(),
    )[0] || null;
  const invoices = (data?.invoices || []).filter((i) => i.lead_id === lead.id);

  async function saveNotes() {
    try {
      await run({ id: lead.id, patch: { notes } });
      toast.success("Note saved");
    } catch (err) {
      toast.error(err?.message || "Could not save notes");
    }
  }

  async function sendFollowUpNow() {
    setFollowUpError("");
    try {
      const res = await followUp.run({ leadId: lead.id });
      toast.success(res?.duplicate ? "A follow-up is already waiting for approval" : "Follow-up sent for approval");
    } catch (err) {
      setFollowUpError(err?.message || "Could not send the follow-up");
    }
  }

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        title={lead.name}
        subtitle={`${lead.phone} · ${lead.class_name || "class not set"}`}
        footer={
          <div className="space-y-2">
            {followUpError ? <p className="text-[13px] leading-[1.4] text-[#FF3B30]">{followUpError}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Btn size="sm" onClick={() => setDemoOpen(true)}>
                Book demo
              </Btn>
              <Btn size="sm" variant="secondary" onClick={sendFollowUpNow} disabled={followUp.pending}>
                {followUp.pending ? "Sending…" : "Send follow-up"}
              </Btn>
              <Btn size="sm" variant="secondary" onClick={() => setInvoiceOpen(true)}>
                Create invoice
              </Btn>
              <Btn size="sm" variant="danger" onClick={() => setLostOpen(true)}>
                Mark lost
              </Btn>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <span className={badgeClass(lead.status)}>{lead.status}</span>
            <span className="text-[12px] text-ink-secondary">Source: {lead.source || "WhatsApp"}</span>
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F5F7] p-4 text-[13px]">
            <div>
              <dt className="text-ink-secondary">Course</dt>
              <dd className="mt-0.5 font-medium text-ink">{lead.course_interested || "—"}</dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Class</dt>
              <dd className="mt-0.5 font-medium text-ink">{lead.class_name || "—"}</dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Next follow-up</dt>
              <dd className="mt-0.5 font-medium text-ink">{fmtDate(lead.next_follow_up || lead.follow_up_at)}</dd>
            </div>
            <div>
              <dt className="text-ink-secondary">Demo</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {nextDemo ? `${fmtDate(nextDemo.date)} ${formatTime(nextDemo.time)}` : "Not booked"}
              </dd>
            </div>
          </dl>

          <section>
            <h4 className="mb-2 text-[13px] font-semibold text-ink">Conversation</h4>
            {thread.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">No messages yet.</p>
            ) : (
              <div className="space-y-2">
                {thread.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-[13px] leading-[1.4] ${
                      m.direction === "outbound"
                        ? "bg-[#E8F2FF] text-ink"
                        : m.direction === "system"
                          ? "bg-[#F5F5F7] text-center text-[11px] text-ink-secondary"
                          : "border border-hairline text-ink"
                    }`}
                  >
                    {m.body}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h4 className="mb-2 text-[13px] font-semibold text-ink">Bookings</h4>
            {bookings.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">No demo booked.</p>
            ) : (
              <ul className="space-y-1.5">
                {bookings.map((b) => (
                  <li key={b.id} className="flex items-center justify-between text-[13px]">
                    <span className="text-ink">
                      {fmtDate(b.date)} · {formatTime(b.time)}
                    </span>
                    <span className={badgeClass(b.status)}>{b.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h4 className="mb-2 text-[13px] font-semibold text-ink">Invoices</h4>
            {invoices.length === 0 ? (
              <p className="text-[13px] text-ink-secondary">No invoices yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {invoices.map((i) => (
                  <li key={i.id} className="flex items-center justify-between text-[13px]">
                    <span className="text-ink">
                      {i.invoice_no} · {inr(i.amount)}
                    </span>
                    <span className={badgeClass(i.status)}>{i.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <Field label="Notes">
              <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add context for the team" />
            </Field>
            <Btn size="sm" variant="secondary" className="mt-2" onClick={saveNotes} disabled={pending || !notes.trim()}>
              {pending ? "Saving…" : "Save notes"}
            </Btn>
          </section>
        </div>
      </Drawer>

      <BookDemoModal open={demoOpen} onOpenChange={setDemoOpen} lead={lead} />
      <InvoiceModal open={invoiceOpen} onOpenChange={setInvoiceOpen} lead={lead} />
      <ConfirmDialog
        open={lostOpen}
        onOpenChange={setLostOpen}
        title="Mark this lead as lost?"
        description="The lead stays in your records but leaves the active pipeline."
        confirmLabel="Mark lost"
        onConfirm={async () => {
          await run({ id: lead.id, patch: { status: "Lost" } });
          toast.success("Lead marked lost");
        }}
      />
    </>
  );
}
