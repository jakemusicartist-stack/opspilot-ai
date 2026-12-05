import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, FileText, Plus, Send, User } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import BookDemoModal from "@/components/ops/BookDemoModal";
import InvoiceModal from "@/components/ops/InvoiceModal";
import SimulateInquiryModal from "@/components/ops/SimulateInquiryModal";
import { Avatar, Btn, Card, EmptyState, Input, SearchInput, Segmented, Skeleton } from "@/components/ops/ui";
import { badgeClass, timeAgo } from "@/components/ops/statusMeta";
import { sendOwnerMessage, simulateParentReply } from "@/lib/local-ops";
import { useAction, useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/inbox")({
  head: () => ({ meta: [{ title: "Inbox · OpsPilot" }] }),
  component: Inbox,
});

const FILTERS = [
  { value: "All", label: "All" },
  { value: "New", label: "New" },
  { value: "Booked", label: "Booked" },
  { value: "Paid", label: "Paid" },
];

function Inbox() {
  const { data, loading } = useWorkspace();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState("");
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [demoLead, setDemoLead] = useState(null);
  const [invoiceLead, setInvoiceLead] = useState(null);
  const scroller = useRef(null);

  const send = useAction(sendOwnerMessage);
  const reply = useAction(simulateParentReply);

  const leads = data?.leads || [];
  const conversations = data?.conversations || [];
  const messages = data?.messages || [];

  const leadFor = (conv) => leads.find((l) => l.id === conv?.lead_id) || null;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .map((conv) => ({ conv, lead: leads.find((l) => l.id === conv.lead_id) || null }))
      .filter(({ conv, lead }) => {
        const status = lead?.status || conv.status;
        if (filter !== "All" && status !== filter) return false;
        if (!q) return true;
        return `${lead?.name || conv.lead_name} ${conv.phone} ${conv.last_message}`.toLowerCase().includes(q);
      });
  }, [conversations, leads, search, filter]);

  const active = rows.find((r) => r.conv.id === activeId) || rows[0] || null;
  const activeLead = active ? leadFor(active.conv) : null;

  const thread = useMemo(
    () =>
      messages
        .filter((m) => m.conversation_id === active?.conv.id)
        .sort(
          (a, b) =>
            new Date(a.created_date).getTime() - new Date(b.created_date).getTime() ||
            (a.direction === "inbound" ? -1 : 1),
        ),
    [messages, active],
  );

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [thread.length, active?.conv.id]);

  async function onSend(e) {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    try {
      await send.run({ conversationId: active.conv.id, body: draft.trim() });
      setDraft("");
    } catch (err) {
      toast.error(err?.message || "Could not send");
    }
  }

  async function onSimulateReply() {
    if (!activeLead) return;
    const canned = !activeLead.class_name
      ? `My name is ${activeLead.name} and my child is in class 11, the 6 pm batch works`
      : `The 6 pm batch works for us, thank you`;
    try {
      await reply.run({ leadId: activeLead.id, body: canned });
      toast.success("Parent replied");
    } catch (err) {
      toast.error(err?.message || "Could not simulate a reply");
    }
  }

  if (loading && !data) {
    return <Skeleton className="h-[600px]" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Inbox</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">Every WhatsApp conversation, qualified by the agent.</p>
        </div>
        <Btn onClick={() => setInquiryOpen(true)}>
          <Plus className="h-4 w-4" /> New inquiry
        </Btn>
      </div>

      <Card className="overflow-hidden">
        <div className="grid lg:h-[620px] lg:grid-cols-[320px_1fr]">
          <div className={`flex-col border-hairline lg:flex lg:border-r ${active ? "hidden" : "flex"}`}>
            <div className="space-y-2 border-b border-hairline p-3">
              <SearchInput value={search} onChange={setSearch} placeholder="Search conversations" />
              <Segmented options={FILTERS} value={filter} onChange={setFilter} size="sm" />
            </div>
            <div className="flex-1 overflow-y-auto">
              {rows.length === 0 ? (
                <EmptyState
                  icon={User}
                  title="No conversations yet"
                  description="Start a WhatsApp inquiry and the agent replies with your course fees."
                  action={
                    <Btn size="sm" onClick={() => setInquiryOpen(true)}>
                      Simulate New Inquiry
                    </Btn>
                  }
                />
              ) : (
                rows.map(({ conv, lead }) => {
                  const selected = active?.conv.id === conv.id;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setActiveId(conv.id)}
                      className={`flex w-full items-start gap-2.5 border-b border-hairline px-3 py-3 text-left transition-colors ${
                        selected ? "bg-[#F0F0F2]" : "hover:bg-[#FAFAFC]"
                      }`}
                    >
                      <Avatar name={lead?.name || conv.lead_name} size={34} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[14px] font-medium text-ink">{lead?.name || conv.lead_name}</p>
                          <span className="ml-auto shrink-0 text-[11px] text-[#AEAEB2]">
                            {timeAgo(conv.last_message_at)}
                          </span>
                        </div>
                        <p className="truncate text-[12px] text-ink-secondary">{conv.last_message}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className={badgeClass(lead?.status || conv.status)}>{lead?.status || conv.status}</span>
                          {conv.unread ? <span className="h-1.5 w-1.5 rounded-full bg-[#0071E3]" /> : null}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className={`min-h-[520px] flex-col lg:flex ${active ? "flex" : "hidden"}`}>
            {active && activeLead ? (
              <>
                <div className="flex flex-wrap items-center gap-2 border-b border-hairline px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setActiveId(null)}
                    className="rounded-full p-1.5 text-[#86868B] hover:bg-[#F5F5F7] lg:hidden"
                    aria-label="Back"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Avatar name={activeLead.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink">{activeLead.name}</p>
                    <p className="truncate text-[12px] text-ink-secondary">
                      {activeLead.phone} · {activeLead.course_interested || "course not set"}
                    </p>
                  </div>
                  <span className={badgeClass(activeLead.status)}>{activeLead.status}</span>
                  <div className="flex w-full gap-1.5 sm:w-auto">
                    <Btn variant="secondary" size="sm" onClick={() => navigate({ to: "/leads", search: { lead: activeLead.id } })}>
                      View lead
                    </Btn>
                    <Btn variant="secondary" size="sm" onClick={() => setDemoLead(activeLead)}>
                      <CalendarDays className="h-3.5 w-3.5" /> Book demo
                    </Btn>
                    <Btn variant="secondary" size="sm" onClick={() => setInvoiceLead(activeLead)}>
                      <FileText className="h-3.5 w-3.5" /> Invoice
                    </Btn>
                  </div>
                </div>

                <div ref={scroller} className="flex-1 space-y-2.5 overflow-y-auto bg-[#FBFBFD] px-4 py-4">
                  {thread.map((m) =>
                    m.direction === "system" ? (
                      <p key={m.id} className="py-1 text-center text-[11px] text-[#AEAEB2]">
                        {m.body}
                      </p>
                    ) : (
                      <div
                        key={m.id}
                        className={`flex ${m.direction === "outbound" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-[16px] px-3.5 py-2 text-[14px] leading-[1.4] ${
                            m.direction === "outbound"
                              ? "bg-[#0071E3] text-white"
                              : "border border-hairline bg-white text-ink"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    ),
                  )}
                  {reply.pending ? (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-1 rounded-[16px] border border-hairline bg-white px-3.5 py-3">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#AEAEB2] [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#AEAEB2] [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#AEAEB2] [animation-delay:300ms]" />
                      </div>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={onSend} className="border-t border-hairline p-3">
                  <div className="flex items-center gap-2">
                    <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message as the institute" />
                    <Btn type="submit" disabled={send.pending || !draft.trim()} className="shrink-0">
                      <Send className="h-4 w-4" />
                    </Btn>
                  </div>
                  <button
                    type="button"
                    onClick={onSimulateReply}
                    disabled={reply.pending}
                    className="mt-2 text-[12px] font-medium text-[#0071E3] hover:underline disabled:opacity-50"
                  >
                    {reply.pending ? "Agent is replying…" : "Simulate parent reply"}
                  </button>
                </form>
              </>
            ) : conversations.length === 0 ? (
              <EmptyState
                icon={User}
                title="No conversations yet"
                description="Start a WhatsApp inquiry and the agent replies with your course fees."
                action={
                  <Btn size="sm" onClick={() => setInquiryOpen(true)}>
                    Simulate New Inquiry
                  </Btn>
                }
              />
            ) : (
              <EmptyState
                icon={User}
                title="No conversation selected"
                description="Pick a conversation on the left, or start a new inquiry."
              />
            )}
          </div>
        </div>
      </Card>

      <SimulateInquiryModal open={inquiryOpen} onOpenChange={setInquiryOpen} onCreated={() => setActiveId(null)} />
      <BookDemoModal open={!!demoLead} onOpenChange={(v) => !v && setDemoLead(null)} lead={demoLead} />
      <InvoiceModal open={!!invoiceLead} onOpenChange={(v) => !v && setInvoiceLead(null)} lead={invoiceLead} />
    </div>
  );
}
