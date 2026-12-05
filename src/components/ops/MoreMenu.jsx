import { Link, useLocation } from "@tanstack/react-router";
import { CalendarDays, GraduationCap, ScrollText, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const MORE = [
  { to: "/bookings", label: "Bookings", icon: CalendarDays },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/agent-logs", label: "Agent Logs", icon: ScrollText },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export const MORE_ROUTES = MORE.map((item) => item.to);

// The rest of the app on a phone, opened from the last bottom tab.
export default function MoreMenu({ open, onClose }) {
  const { pathname } = useLocation();
  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close menu"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-[#1D1D1F]/20 backdrop-blur-[1px] md:hidden"
      />
      <div className="fixed inset-x-0 bottom-[60px] z-40 mx-3 mb-1 overflow-hidden rounded-2xl border border-hairline bg-white p-1.5 shadow-sheet md:hidden">
        {MORE.map((item) => {
          const active = pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors",
                active ? "bg-[#F0F0F2] font-medium text-ink" : "text-[#3A3A3C] hover:bg-[#F7F7F9]",
              )}
            >
              <item.icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.8} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </>
  );
}
