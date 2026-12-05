import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Inbox, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import StatCard from "@/components/ops/StatCard";
import SimulateInquiryModal from "@/components/ops/SimulateInquiryModal";
import { formatTime } from "@/components/ops/BookDemoModal";
import { Avatar, Btn, Card, EmptyState, SectionTitle } from "@/components/ops/ui";
import { badgeClass, fmtDate, inr, timeAgo } from "@/components/ops/statusMeta";
import { useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Dashboard · OpsPilot" }] }),
  component: Dashboard,
});

const DAY = 86400000;
const ts = (value) => new Date(value || 0).getTime();

function Dashboard() {
  const { data } = useWorkspace();
  const [today, setToday] = useState("");
  const [greeting, setGreeting] = useState("Welcome back");
  const [inquiryOpen, setInquiryOpen] = useState(false);

  useEffect(() => {
    const now = new Date();
    setToday(now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
    const h = now.getHours();
    setGreeting(h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
  }, []);

  if (!data?.institute) return null;

  const leads = [...(data.leads || [])].sort((a, b) => ts(b.created_date) - ts(a.created_date));
  const invoices = data.invoices || [];
  const bookings = data.bookings || [];
  const approvals = data.approvals || [];

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekStart = startOfToday.getTime() - ((startOfToday.getDay() + 6) % 7) * DAY;
  const lastWeekStart = weekStart - 7 * DAY;
  const created = (lead) => ts(lead.created_date || lead.inquiry_at);
  const newThisWeek = leads.filter((l) => created(l) >= weekStart).length;
  const newLastWeek = leads.filter((l) => {
    const t = created(l);
    return t >= lastWeekStart && t < weekStart;
  }).length;
  const delta = newThisWeek - newLastWeek;

  const scheduled = bookings.filter((b) => b.status === "Scheduled");
  const nextDemo = [...scheduled].sort((a, b) => ts(`${a.date}T${a.time}`) - ts(`${b.date}T${b.time}`))[0];

  const overdue = invoices.filter((i) => i.status === "Overdue");
  const overdueTotal = overdue.reduce((sum, i) => sum + Number(i.amount || 0), 0);

  const monthStart = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1).getTime();
  const paid = invoices.filter((i) => i.status === "Paid" && ts(i.paid_at || i.updated_date) >= monthStart);
  const collected = paid.reduce((sum, i) => sum + Number(i.amount || 0), 0);
  const pending = approvals.filter((a) => a.status === "Pending");

  const chart = Array.from({ length: 7 }, (_, i) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const day = new Date(start.getTime() - (6 - i) * DAY);
    const end = new Date(day.getTime() + DAY);
    const count = leads.filter((l) => {
      const t = created(l);
      return t >= day.getTime() && t < end.getTime();
    }).length;
    return { label: day.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 1), count };
  });
  const maxCount = Math.max(1, ...chart.map((c) => c.count));

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[28px] font-bold leading-[1.2] tracking-[-0.03em] text-ink">
          {greeting}, {data.institute.name}
        </h2>
        <p className="mt-1 text-[13px] text-ink-secondary">{today}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="New leads this week"
          value={newThisWeek}
          details={[
            { label: "vs last week", value: `${delta >= 0 ? "+" : ""}${delta}`, tone: delta >= 0 ? "success" : "danger" },
          ]}
        />
        <StatCard
          title="Demos booked"
          value={scheduled.length}
          accent="#FF9F0A"
          details={[
            {
              label: "next",
              value: nextDemo ? `${fmtDate(`${nextDemo.date}T${nextDemo.time}`)} ${formatTime(nextDemo.time)}` : "none yet",
            },
          ]}
        />
        <StatCard
          title="Overdue invoices"
          value={overdue.length}
          accent="#FF3B30"
          details={[{ label: "value", value: inr(overdueTotal), tone: overdue.length ? "danger" : undefined }]}
        />
        <StatCard
          title="Collected this month"
          value={collected}
          prefix="₹"
          accent="#34C759"
          details={[{ label: "paid", value: `${paid.length} invoice${paid.length === 1 ? "" : "s"}` }]}
        />
      </div>

      {leads.length === 0 ? (
        <Card>
          <EmptyState
            icon={Inbox}
            title="No leads yet"
            description="Start a WhatsApp conversation and the agent will qualify the parent and quote your course fees."
            action={<Btn onClick={() => setInquiryOpen(true)}>Simulate New Inquiry</Btn>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
              <SectionTitle>Recent leads</SectionTitle>
              <Link to="/leads" className="flex items-center gap-1 text-[13px] font-medium text-[#0071E3]">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="divide-y divide-hairline">
              {leads.slice(0, 5).map((lead) => (
                <li key={lead.id}>
                  <Link
                    to="/leads"
                    search={{ lead: lead.id }}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FAFAFC]"
                  >
                    <Avatar name={lead.name} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium text-ink">{lead.name}</p>
                      <p className="truncate text-[12px] text-ink-secondary">
                        {lead.course_interested || "Course not set"} · {timeAgo(lead.inquiry_at || lead.created_date)}
                      </p>
                    </div>
                    <span className={badgeClass(lead.status)}>{lead.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-4">
            <Card>
              <div className="border-b border-hairline px-4 py-3">
                <SectionTitle>Overdue invoices</SectionTitle>
              </div>
              {overdue.length === 0 ? (
                <p className="px-4 py-6 text-center text-[13px] text-ink-secondary">Nothing overdue.</p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {overdue.slice(0, 3).map((invoice) => (
                    <li key={invoice.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">{invoice.lead_name}</p>
                        <p className="text-[12px] text-ink-secondary">
                          {invoice.invoice_no} · due {fmtDate(invoice.due_date)}
                        </p>
                      </div>
                      <span className="text-[14px] font-semibold text-ink">{inr(invoice.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#FFF4D6] text-[#9A6700]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-ink">Approvals needed</p>
                  <p className="mt-0.5 text-[13px] text-ink-secondary">
                    {pending.length} money message{pending.length === 1 ? "" : "s"} waiting for you
                  </p>
                </div>
              </div>
              <Link to="/approvals" className="mt-3 block">
                <Btn className="w-full" size="sm">
                  View approvals
                </Btn>
              </Link>
            </Card>
          </div>
        </div>
      )}

      <Card className="p-4">
        <SectionTitle>Leads per day</SectionTitle>
        <div className="mt-4 flex h-32 items-end gap-2">
          {chart.map((day, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-[11px] font-medium text-[#86868B]">{day.count}</span>
              <div className="flex h-20 w-full items-end">
                <div
                  className="w-full rounded-t-[5px] bg-[#0071E3] transition-all duration-500"
                  style={{ height: `${Math.max(4, (day.count / maxCount) * 100)}%` }}
                />
              </div>
              <span className="text-[11px] text-[#AEAEB2]">{day.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <SimulateInquiryModal open={inquiryOpen} onOpenChange={setInquiryOpen} />
    </div>
  );
}
