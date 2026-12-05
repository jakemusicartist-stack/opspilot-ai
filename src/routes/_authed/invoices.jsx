import { createFileRoute } from "@tanstack/react-router";
import { BellRing, Check, FileText, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import DemoBanner from "@/components/ops/DemoBanner";
import InvoiceModal from "@/components/ops/InvoiceModal";
import { Btn, Card, Drawer, EmptyState, Segmented } from "@/components/ops/ui";
import { badgeClass, fmtDate, inr } from "@/components/ops/statusMeta";
import { markInvoicePaid, sendInvoiceReminder } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/invoices")({
  head: () => ({ meta: [{ title: "Invoices · OpsPilot" }] }),
  component: Invoices,
});

const FILTERS = [
  { value: "All", label: "All" },
  { value: "Sent", label: "Sent" },
  { value: "Overdue", label: "Overdue" },
  { value: "Paid", label: "Paid" },
];

function Invoices() {
  const { data } = useWorkspace();
  const paid = useAction(markInvoicePaid);
  const remind = useAction(sendInvoiceReminder);
  const [filter, setFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [activeId, setActiveId] = useState(null);

  const invoices = data?.invoices || [];
  const active = invoices.find((i) => i.id === activeId) || null;
  const reminders = (data?.approvals || []).filter(
    (a) => a.type === "Payment" && a.payload?.invoice_id === activeId,
  );

  const rows = invoices.filter((i) => filter === "All" || i.status === filter);
  const sum = (status) =>
    invoices.filter((i) => i.status === status).reduce((total, i) => total + Number(i.amount || 0), 0);

  async function onMarkPaid(invoice) {
    try {
      await paid.run({ id: invoice.id });
      toast.success("Marked Paid");
    } catch (err) {
      toast.error(err?.message || "Could not update the invoice");
    }
  }

  async function onRemind(invoice) {
    try {
      const res = await remind.run({ id: invoice.id });
      toast.success(res?.duplicate ? "A reminder is already waiting for approval" : "Reminder sent for approval");
    } catch (err) {
      toast.error(err?.message || "Could not queue the reminder");
    }
  }

  return (
    <div className="space-y-4">
      <DemoBanner />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Invoices</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">Admission fees from lead to paid.</p>
        </div>
        <Btn onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Create invoice
        </Btn>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="w-full min-w-0 p-4">
          <p className="text-[13px] text-ink-secondary">Total sent</p>
          <p className="mt-1 text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[22px]">{inr(sum("Sent"))}</p>
        </Card>
        <Card className="w-full min-w-0 p-4">
          <p className="text-[13px] text-ink-secondary">Total paid</p>
          <p className="mt-1 text-[18px] font-bold tracking-[-0.02em] text-[#1B7F3B] sm:text-[22px]">{inr(sum("Paid"))}</p>
        </Card>
        <Card className="w-full min-w-0 p-4">
          <p className="text-[13px] text-ink-secondary">Total overdue</p>
          <p className="mt-1 text-[18px] font-bold tracking-[-0.02em] text-[#D70015] sm:text-[22px]">{inr(sum("Overdue"))}</p>
        </Card>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Segmented options={FILTERS} value={filter} onChange={setFilter} />
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices yet"
            description="Create an invoice from a lead and it will appear in this list."
            action={<Btn onClick={() => setCreateOpen(true)}>Create Invoice</Btn>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-hairline text-[12px] text-ink-secondary">
                  <th className="px-4 py-2.5 font-medium">Invoice</th>
                  <th className="px-2 py-2.5 font-medium">Lead</th>
                  <th className="px-2 py-2.5 font-medium">Course</th>
                  <th className="px-2 py-2.5 font-medium">Amount</th>
                  <th className="px-2 py-2.5 font-medium">Status</th>
                  <th className="px-2 py-2.5 font-medium">Due</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((invoice) => (
                  <tr
                    key={invoice.id}
                    onClick={() => setActiveId(invoice.id)}
                    className="cursor-pointer border-b border-hairline text-[14px] last:border-0 hover:bg-[#FAFAFC]"
                  >
                    <td className="px-4 py-3 font-medium text-ink">{invoice.invoice_no}</td>
                    <td className="px-2 py-3 text-ink">{invoice.lead_name}</td>
                    <td className="px-2 py-3 text-ink-secondary">{invoice.course || "—"}</td>
                    <td className="px-2 py-3 font-medium text-ink">{inr(invoice.amount)}</td>
                    <td className="px-2 py-3">
                      <span className={badgeClass(invoice.status)}>{invoice.status}</span>
                    </td>
                    <td className="px-2 py-3 text-ink-secondary">{fmtDate(invoice.due_date)}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Btn size="sm" variant="secondary" onClick={() => setActiveId(invoice.id)}>
                          View
                        </Btn>
                        <Btn
                          size="sm"
                          variant="secondary"
                          onClick={() => onMarkPaid(invoice)}
                          disabled={paid.pending || !["Sent", "Overdue"].includes(invoice.status)}
                        >
                          <Check className="h-3.5 w-3.5" /> Mark paid
                        </Btn>
                        <Btn
                          size="sm"
                          variant="secondary"
                          onClick={() => onRemind(invoice)}
                          disabled={remind.pending || !["Sent", "Overdue"].includes(invoice.status)}
                        >
                          <BellRing className="h-3.5 w-3.5" /> Reminder
                        </Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer
        open={!!active}
        onOpenChange={(v) => !v && setActiveId(null)}
        title={active?.invoice_no || ""}
        subtitle={active ? `${active.lead_name} · ${active.course || "course"}` : ""}
        footer={
          active ? (
            <div className="flex flex-wrap gap-2">
              <Btn
                size="sm"
                onClick={() => onMarkPaid(active)}
                disabled={paid.pending || !["Sent", "Overdue"].includes(active.status)}
              >
                Mark paid
              </Btn>
              <Btn
                size="sm"
                variant="secondary"
                onClick={() => onRemind(active)}
                disabled={remind.pending || !["Sent", "Overdue"].includes(active.status)}
              >
                Send reminder
              </Btn>
            </div>
          ) : null
        }
      >
        {active ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className={badgeClass(active.status)}>{active.status}</span>
              <span className="text-[13px] text-ink-secondary">Due {fmtDate(active.due_date)}</span>
            </div>

            <div className="overflow-hidden rounded-xl border border-hairline">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#F5F5F7] text-[12px] text-ink-secondary">
                  <tr>
                    <th className="px-3 py-2 font-medium">Item</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(active.items || [{ description: active.course || "Course fees", amount: active.amount }]).map(
                    (item, i) => (
                      <tr key={i} className="border-t border-hairline">
                        <td className="px-3 py-2 text-ink">{item.description}</td>
                        <td className="px-3 py-2 text-right text-ink">{inr(item.amount)}</td>
                      </tr>
                    ),
                  )}
                  <tr className="border-t border-hairline bg-[#FAFAFC]">
                    <td className="px-3 py-2 font-semibold text-ink">Total</td>
                    <td className="px-3 py-2 text-right font-semibold text-ink">{inr(active.amount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {active.note ? <p className="text-[13px] text-ink-secondary">Note: {active.note}</p> : null}

            <section>
              <h4 className="mb-2 text-[13px] font-semibold text-ink">Reminders</h4>
              {reminders.length === 0 ? (
                <p className="text-[13px] text-ink-secondary">No reminders sent yet.</p>
              ) : (
                <ul className="space-y-2">
                  {reminders.map((r) => (
                    <li key={r.id} className="rounded-xl bg-[#F5F5F7] px-3 py-2 text-[13px] text-ink">
                      <div className="flex items-center justify-between">
                        <span className={badgeClass(r.status)}>{r.status}</span>
                        <span className="text-[11px] text-[#AEAEB2]">{fmtDate(r.created_date)}</span>
                      </div>
                      <p className="mt-1 text-[12px] text-ink-secondary">{r.message_preview}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </Drawer>

      <InvoiceModal open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
