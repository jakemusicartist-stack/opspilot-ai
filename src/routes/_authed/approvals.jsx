import { createFileRoute } from "@tanstack/react-router";
import { Check, CheckCheck, FileText, MessageSquare, Wallet, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ops/ConfirmDialog";
import DemoBanner from "@/components/ops/DemoBanner";
import { Btn, Card, EmptyState } from "@/components/ops/ui";
import { fmtDate, shortTime, timeAgo } from "@/components/ops/statusMeta";
import { decideApproval } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/approvals")({
  head: () => ({ meta: [{ title: "Approvals · OpsPilot" }] }),
  component: Approvals,
});

const TYPE_META = {
  Invoice: { icon: FileText, label: "Invoice", tone: "bg-[#E8F2FF] text-[#0071E3]" },
  "Follow-up": { icon: MessageSquare, label: "Follow-up", tone: "bg-[#FFF4D6] text-[#9A6700]" },
  Payment: { icon: Wallet, label: "Payment reminder", tone: "bg-[#E6F9EA] text-[#1B7F3B]" },
};

function Approvals() {
  const { data } = useWorkspace();
  const { run, pending } = useAction(decideApproval);
  const [rejecting, setRejecting] = useState(null);

  const approvals = data?.approvals || [];
  const queue = approvals.filter((a) => a.status === "Pending");
  const approved = approvals.filter((a) => a.status === "Approved");
  const rejected = approvals.filter((a) => a.status === "Rejected");
  const decided = [...approved, ...rejected].slice(0, 6);

  async function onApprove(item) {
    try {
      await run({ id: item.id, decision: "approve" });
      toast.success(item.type === "Invoice" ? "Invoice approved" : "Approved and sent");
    } catch (err) {
      toast.error(err?.message || "Could not approve");
    }
  }

  return (
    <div className="space-y-4">
      <DemoBanner />

      <div>
        <h2 className="flex items-center gap-2 text-[28px] font-bold tracking-[-0.03em] text-ink">
          Approvals
          {queue.length ? (
            <span className="rounded-full bg-[#FF3B30] px-2 py-0.5 text-[13px] font-semibold text-white">
              {queue.length}
            </span>
          ) : null}
        </h2>
        <p className="mt-1 text-[13px] text-ink-secondary">Money messages wait here until you approve them.</p>
      </div>

      {queue.length === 0 ? (
        <Card>
          <EmptyState
            icon={CheckCheck}
            tone="success"
            title="All caught up"
            description="Every invoice you create waits here for a quick yes before it is sent."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {queue.map((item) => {
            const meta = TYPE_META[item.type] || TYPE_META.Invoice;
            const Icon = meta.icon;
            return (
              <Card key={item.id} className="p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${meta.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-ink">{meta.label}</p>
                      <span className="text-[13px] text-ink-secondary">
                        to {item.to_name} {item.to_phone ? `· ${item.to_phone}` : ""}
                      </span>
                      <span className="ml-auto text-[12px] text-[#AEAEB2]">{timeAgo(item.created_date)}</span>
                    </div>
                    <p className="mt-2 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[13px] leading-[1.4] text-ink">
                      {item.message_preview}
                    </p>
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <Btn size="sm" onClick={() => onApprove(item)} disabled={pending}>
                      <Check className="h-3.5 w-3.5" /> Approve &amp; send
                    </Btn>
                    <Btn size="sm" variant="secondary" onClick={() => setRejecting(item)}>
                      Reject
                    </Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {decided.length > 0 ? (
        <section className="space-y-2 pt-2">
          <h3 className="text-[17px] font-semibold text-ink">Approved &amp; rejected</h3>
          {decided.map((item) => (
            <Card key={item.id} className="flex items-center gap-3 px-4 py-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  item.status === "Approved" ? "bg-[#E6F9EA] text-[#1B7F3B]" : "bg-[#FFE9E7] text-[#D70015]"
                }`}
              >
                {item.status === "Approved" ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-ink">
                  {item.type} · {item.to_name}
                </p>
                <p className="truncate text-[12px] text-ink-secondary">
                  {item.reason ? `Reason: ${item.reason}` : item.message_preview}
                </p>
              </div>
              <span className="shrink-0 text-[12px] text-[#AEAEB2]">
                {item.decided_at
                  ? `${fmtDate(item.decided_at)} · ${shortTime(item.decided_at)}`
                  : timeAgo(item.created_date)}
              </span>
            </Card>
          ))}
        </section>
      ) : null}

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={(v) => !v && setRejecting(null)}
        title="Reject this message?"
        description="It will not be sent to the parent."
        confirmLabel="Reject"
        withReason
        onConfirm={async (reason) => {
          await run({ id: rejecting.id, decision: "reject", reason });
          toast.success("Message rejected");
          setRejecting(null);
        }}
      />
    </div>
  );
}
