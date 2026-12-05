import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  FileText,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  MoreHorizontal,
  ScrollText,
  Settings as SettingsIcon,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import MoreMenu, { MORE_ROUTES } from "@/components/ops/MoreMenu";
import { Avatar, SearchInput } from "@/components/ops/ui";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/bookings", label: "Bookings", icon: CalendarDays },
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/approvals", label: "Approvals", icon: ShieldCheck, badge: true },
  { to: "/agent-logs", label: "Agent Logs", icon: ScrollText },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

const MOBILE_NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/invoices", label: "Invoices", icon: FileText },
  { to: "/approvals", label: "Approvals", icon: ShieldCheck },
];

const TITLES = {
  "/": "Dashboard",
  "/inbox": "Inbox",
  "/leads": "Leads",
  "/bookings": "Bookings",
  "/invoices": "Invoices",
  "/approvals": "Approvals",
  "/agent-logs": "Agent Logs",
  "/courses": "Courses",
  "/settings": "Settings",
  "/onboarding": "Get started",
};

export default function Shell({ children, institute, approvalCount = 0 }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  const name = institute?.owner_name || institute?.name || "Owner";
  const title = TITLES[pathname] || "OpsPilot";

  function goSearch() {
    if (query.trim()) navigate({ to: "/leads", search: { q: query.trim() } });
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col border-r border-hairline bg-white md:flex">
        <Link to="/" className="flex items-center gap-2.5 px-5 pb-5 pt-6">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-ink">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
              <path d="M12 3.5 20 20H4L12 3.5Z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="12" cy="15" r="1.6" fill="#0071E3" />
            </svg>
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">OpsPilot</span>
        </Link>

        <div className="px-3 pb-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search leads"
            onKeyDown={(e) => e.key === "Enter" && goSearch()}
          />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {NAV.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            const count = item.badge ? approvalCount : 0;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[14px] transition-colors",
                  active ? "bg-[#F0F0F2] font-medium text-ink" : "text-[#6E6E73] hover:bg-[#F7F7F9] hover:text-ink",
                )}
              >
                <item.icon className="h-[17px] w-[17px]" strokeWidth={active ? 2 : 1.7} />
                <span className="flex-1">{item.label}</span>
                {count > 0 ? (
                  <span className="rounded-full bg-[#FF3B30] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
                    {count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-hairline p-3">
          <Link to="/settings" className="flex items-center gap-2.5 rounded-[10px] p-2 transition-colors hover:bg-[#F7F7F9]">
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0071E3]/10 text-[13px] font-semibold text-[#0071E3]">
              {(institute?.name || "I").slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">{institute?.name || "Your institute"}</span>
              <span className="block text-[12px] text-ink-secondary">Plan: Demo</span>
            </span>
          </Link>
        </div>
      </aside>

      <div className="md:pl-[240px]">
        <header className="sticky top-0 z-20 border-b border-hairline bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4 sm:px-6">
            <span className="flex items-center gap-2 md:hidden">
              <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-ink">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                  <path d="M4 17.5 12 4l8 13.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
            <h1 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-ink">{title}</h1>
            <span className="shrink-0 rounded-full bg-[#FFF4D6] px-2 py-0.5 text-[11px] font-medium text-[#9A6700]">
              Demo Mode
            </span>

            <div className="ml-auto hidden w-[260px] lg:block">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Search leads, invoices"
                onKeyDown={(e) => e.key === "Enter" && goSearch()}
              />
            </div>

            <Link
              to="/approvals"
              aria-label="Approvals"
              className="relative ml-auto rounded-full p-2 text-[#6E6E73] transition-colors hover:bg-[#F5F5F7] hover:text-ink lg:ml-0"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {approvalCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF3B30] ring-2 ring-white" />
              ) : null}
            </Link>

            <div className="ml-1 shrink-0" title={name}>
              <Avatar name={name} size={30} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] px-4 pb-28 pt-6 sm:px-6 md:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-white/95 backdrop-blur-xl md:hidden">
        {MOBILE_NAV.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px]",
                active ? "text-[#0071E3]" : "text-[#86868B]",
              )}
            >
              <item.icon className="h-5 w-5" strokeWidth={active ? 2 : 1.7} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-label="More"
          className={cn(
            "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px]",
            moreOpen || MORE_ROUTES.some((route) => pathname.startsWith(route))
              ? "text-[#0071E3]"
              : "text-[#86868B]",
          )}
        >
          <MoreHorizontal className="h-5 w-5" strokeWidth={moreOpen ? 2 : 1.7} />
          More
        </button>
      </nav>

      <MoreMenu open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  );
}
