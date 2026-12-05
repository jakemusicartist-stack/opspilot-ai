import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import LeadDrawer from "@/components/ops/LeadDrawer";
import { formatTime } from "@/components/ops/BookDemoModal";
import { Avatar, Btn, Card, EmptyState, SearchInput, Select } from "@/components/ops/ui";
import { badgeClass, fmtDate, inr } from "@/components/ops/statusMeta";
import { useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/leads")({
  validateSearch: (search) => ({ q: search.q || undefined, lead: search.lead || undefined }),
  head: () => ({ meta: [{ title: "Leads · OpsPilot" }] }),
  component: Leads,
});

const DAY = 86400000;
const ts = (v) => new Date(v || 0).getTime();
const RANGES = ["All time", "Today", "Last 7 days", "Last 30 days"];

function Leads() {
  const { data } = useWorkspace();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [query, setQuery] = useState(search.q || "");

  useEffect(() => {
    setQuery(search.q || "");
  }, [search.q]);
  const [status, setStatus] = useState("All");
  const [course, setCourse] = useState("All");
  const [range, setRange] = useState("All time");
  const [selected, setSelected] = useState([]);

  const leads = data?.leads || [];
  const courses = data?.courses || [];
  const invoices = data?.invoices || [];
  const bookings = data?.bookings || [];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return leads
      .filter((lead) => {
        if (status !== "All" && lead.status !== status) return false;
        if (course !== "All" && lead.course_interested !== course) return false;
        const t = ts(lead.inquiry_at || lead.created_date);
        if (range === "Today") {
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          if (t < start.getTime()) return false;
        }
        if (range === "Last 7 days" && t < now - 7 * DAY) return false;
        if (range === "Last 30 days" && t < now - 30 * DAY) return false;
        if (!q) return true;
        return `${lead.name} ${lead.phone} ${lead.class_name} ${lead.course_interested}`.toLowerCase().includes(q);
      })
      .sort((a, b) => ts(b.inquiry_at || b.created_date) - ts(a.inquiry_at || a.created_date));
  }, [leads, query, status, course, range]);

  const activeLead = leads.find((l) => l.id === search.lead) || null;
  const amountFor = (leadId) =>
    invoices.filter((i) => i.lead_id === leadId).reduce((sum, i) => sum + Number(i.amount || 0), 0);
  // Demo comes from the Booking record, never from a stored copy on the lead.
  const demoFor = (leadId) => {
    const list = bookings
      .filter((b) => b.lead_id === leadId)
      .sort((a, b) => ts(`${a.date}T${a.time || "00:00"}`) - ts(`${b.date}T${b.time || "00:00"}`));
    return list.find((b) => b.status === "Scheduled") || list[list.length - 1] || null;
  };

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  function clearFilters() {
    setQuery("");
    setStatus("All");
    setCourse("All");
    setRange("All time");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Leads</h2>
          <p className="mt-1 text-[13px] text-ink-secondary">{leads.length} leads from WhatsApp</p>
        </div>
      </div>

      <Card className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, phone, course" className="w-full min-w-0 sm:max-w-xs" />
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="w-full min-w-0">
              <Select className="w-full min-w-0" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="All">All statuses</option>
                {["New", "Qualified", "Booked", "Paid", "Lost"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-full min-w-0">
              <Select className="w-full min-w-0" value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="All">All courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-full min-w-0">
              <Select className="w-full min-w-0" value={range} onChange={(e) => setRange(e.target.value)}>
                {RANGES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>
      </Card>

      {selected.length > 0 ? (
        <div className="flex items-center justify-between rounded-[10px] bg-[#1D1D1F] px-4 py-2 text-[13px] text-white">
          <span>{selected.length} selected</span>
          <button type="button" onClick={() => setSelected([])} className="font-medium text-white/80 hover:text-white">
            Clear selection
          </button>
        </div>
      ) : null}

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={leads.length === 0 ? "No leads yet" : "No leads match filter"}
            description={
              leads.length === 0
                ? "Simulate a WhatsApp inquiry and the agent creates the first lead."
                : "Try a different status, course or date range."
            }
            action={<Btn variant="secondary" onClick={clearFilters}>Clear Filters</Btn>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline text-[12px] text-ink-secondary">
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allSelected}
                      onChange={(e) => setSelected(e.target.checked ? rows.map((r) => r.id) : [])}
                      className="h-4 w-4 rounded border-hairline accent-[#0071E3]"
                    />
                  </th>
                  <th className="px-2 py-2.5 font-medium">Name</th>
                  <th className="px-2 py-2.5 font-medium">Phone</th>
                  <th className="px-2 py-2.5 font-medium">Class</th>
                  <th className="px-2 py-2.5 font-medium">Course</th>
                  <th className="px-2 py-2.5 font-medium">Status</th>
                  <th className="px-2 py-2.5 font-medium">Next follow-up</th>
                  <th className="px-2 py-2.5 font-medium">Demo</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((lead) => {
                  const amount = amountFor(lead.id);
                  const demo = demoFor(lead.id);
                  const nextFollow = lead.next_follow_up || lead.follow_up_at;
                  const overdueFollow = nextFollow && ts(nextFollow) < Date.now() && lead.status !== "Paid";
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => navigate({ to: "/leads", search: { lead: lead.id } })}
                      className="cursor-pointer border-b border-hairline text-[14px] transition-colors last:border-0 hover:bg-[#FAFAFC]"
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${lead.name}`}
                          checked={selected.includes(lead.id)}
                          onChange={(e) =>
                            setSelected((prev) => (e.target.checked ? [...prev, lead.id] : prev.filter((id) => id !== lead.id)))
                          }
                          className="h-4 w-4 rounded border-hairline accent-[#0071E3]"
                        />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={lead.name} size={28} />
                          <span className="font-medium text-ink">{lead.name}</span>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-ink-secondary">{lead.phone}</td>
                      <td className="px-2 py-3 text-ink-secondary">{lead.class_name || "—"}</td>
                      <td className="px-2 py-3 text-ink-secondary">{lead.course_interested || "—"}</td>
                      <td className="px-2 py-3">
                        <span className={badgeClass(lead.status)}>{lead.status}</span>
                      </td>
                      <td className={`px-2 py-3 ${overdueFollow ? "text-[#D70015]" : "text-ink-secondary"}`}>
                        {nextFollow ? fmtDate(nextFollow) : "—"}
                      </td>
                      <td className="px-2 py-3 text-ink-secondary">
                        {demo ? `${fmtDate(demo.date)} ${formatTime(demo.time)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-ink">{amount ? inr(amount) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <LeadDrawer
        lead={activeLead}
        open={!!activeLead}
        onOpenChange={(v) => !v && navigate({ to: "/leads", search: {} })}
      />
    </div>
  );
}
