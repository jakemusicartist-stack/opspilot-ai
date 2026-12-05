import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ScrollText } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, EmptyState, SearchInput, Select } from "@/components/ops/ui";
import { badgeClass, fmtDate, shortTime } from "@/components/ops/statusMeta";
import { useWorkspace } from "@/lib/workspace";

export const Route = createFileRoute("/_authed/agent-logs")({
  head: () => ({ meta: [{ title: "Agent Logs · OpsPilot" }] }),
  component: AgentLogs,
});

const INTENTS = ["All", "Lead", "Support", "Follow-up", "Invoice"];

function AgentLogs() {
  const { data } = useWorkspace();
  const [query, setQuery] = useState("");
  const [intent, setIntent] = useState("All");
  const [expanded, setExpanded] = useState(null);

  const runs = data?.agentRuns || [];
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...runs]
      .filter((r) => (intent === "All" ? true : r.intent === intent))
      .filter((r) =>
        !q
          ? true
          : `${r.lead_name} ${r.retrieved_record} ${r.draft_message} ${r.input_message}`.toLowerCase().includes(q),
      )
      .sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime());
  }, [runs, intent, query]);

  const totalCost = rows.reduce((sum, r) => sum + Number(r.cost || 0), 0);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[28px] font-bold tracking-[-0.03em] text-ink">Agent Logs</h2>
        <p className="mt-1 text-[13px] text-ink-secondary">
          {rows.length} runs · ₹{totalCost.toFixed(1)} spent. Every reply shows the record it used.
        </p>
      </div>

      <Card className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search message or record" className="sm:max-w-xs" />
          <Select value={intent} onChange={(e) => setIntent(e.target.value)} className="sm:w-44">
            {INTENTS.map((i) => (
              <option key={i} value={i}>
                {i === "All" ? "All intents" : i}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No runs yet"
            description="Logs appear when the agent acts."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-hairline text-[12px] text-ink-secondary">
                  <th className="px-4 py-2.5 font-medium">Time</th>
                  <th className="px-2 py-2.5 font-medium">Lead</th>
                  <th className="px-2 py-2.5 font-medium">Intent</th>
                  <th className="px-2 py-2.5 font-medium">Retrieved record</th>
                  <th className="px-2 py-2.5 font-medium">Draft</th>
                  <th className="px-2 py-2.5 text-right font-medium">Cost</th>
                  <th className="px-2 py-2.5 text-right font-medium">Latency</th>
                  <th className="px-4 py-2.5 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((run) => {
                  const open = expanded === run.id;
                  return (
                    <tr key={run.id} className="border-b border-hairline align-top last:border-0">
                      <td className="whitespace-nowrap px-4 py-3 text-[13px] text-ink-secondary">
                        <button
                          type="button"
                          onClick={() => setExpanded(open ? null : run.id)}
                          className="flex items-center gap-1 hover:text-ink"
                        >
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                          {shortTime(run.created_date)}
                        </button>
                      </td>
                      <td className="px-2 py-3 text-[14px] text-ink">{run.lead_name || "—"}</td>
                      <td className="px-2 py-3 text-[13px] text-ink-secondary">{run.intent}</td>
                      <td className="px-2 py-3 text-[13px] text-ink-secondary">{run.retrieved_record}</td>
                      <td className="max-w-[240px] px-2 py-3 text-[13px] text-ink-secondary">
                        <p className="truncate">{run.draft_message}</p>
                        {open ? (
                          <div className="mt-2 space-y-1.5 rounded-xl bg-[#F5F5F7] p-3">
                            {(run.trace || []).map((step, i) => (
                              <div key={i} className="text-[12px] leading-[1.4]">
                                <span className="font-semibold text-ink">{step.label}: </span>
                                <span className="text-ink-secondary">{step.value}</span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-right text-[13px] text-ink">
                        ₹{Number(run.cost || 0).toFixed(1)}
                      </td>
                      <td className="px-2 py-3 text-right text-[13px] text-ink-secondary">{run.latency_ms} ms</td>
                      <td className="px-4 py-3">
                        <span className={badgeClass(run.outcome)}>{run.outcome}</span>
                        <p className="mt-1 text-[11px] text-[#AEAEB2]">{fmtDate(run.created_date)}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
