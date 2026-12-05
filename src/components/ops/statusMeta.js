export const STATUS_STYLES = {
  New: "bg-[#F5F5F7] text-[#6E6E73]",
  Qualified: "bg-[#E8F2FF] text-[#0071E3]",
  Booked: "bg-[#FFF4D6] text-[#9A6700]",
  Paid: "bg-[#E6F9EA] text-[#1B7F3B]",
  Overdue: "bg-[#FFE9E7] text-[#D70015]",
  Sent: "bg-[#E8F2FF] text-[#0071E3]",
  Draft: "bg-[#F5F5F7] text-[#6E6E73]",
  Pending: "bg-[#FFF4D6] text-[#9A6700]",
  "Pending approval": "bg-[#FFF4D6] text-[#9A6700]",
  Approved: "bg-[#E6F9EA] text-[#1B7F3B]",
  Rejected: "bg-[#FFE9E7] text-[#D70015]",
  Scheduled: "bg-[#E8F2FF] text-[#0071E3]",
  Done: "bg-[#E6F9EA] text-[#1B7F3B]",
  Missed: "bg-[#FFE9E7] text-[#D70015]",
  Lost: "bg-[#F5F5F7] text-[#6E6E73]",
  "Awaiting approval": "bg-[#FFF4D6] text-[#9A6700]",
  "Ticket created": "bg-[#F5F5F7] text-[#6E6E73]",
};

export function badgeClass(status) {
  return STATUS_STYLES[status] || "bg-[#F5F5F7] text-[#6E6E73]";
}

export function inr(value) {
  const n = Number(value) || 0;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function shortTime(iso) {
  if (!iso) return "";
  const d = new Date(valueOrNow(iso));
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function timeAgo(value) {
  if (!value) return "";
  const then = new Date(value).getTime();
  const diff = Date.now() - then;
  if (Number.isNaN(diff)) return "";
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function fmtDate(value, opts = {}) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...opts });
}

export function fmtDateLong(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function valueOrNow(v) {
  return v;
}
