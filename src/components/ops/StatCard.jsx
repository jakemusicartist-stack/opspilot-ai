import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// A single metric card: title, descending dot-grid accent, one large counted-up
// number, and two small label/value pairs. Adapted from the library Stat Card to
// OpsPilot's Apple-style surface (white card, hairline border, blue accent).
const DOTS = [
  [14, 14, 0.54],
  [38, 14, 0.36],
  [62, 14, 0.18],
  [86, 14, 0],
  [38, 38, 0.54],
  [62, 38, 0.36],
  [86, 38, 0.18],
  [62, 62, 0.54],
  [86, 62, 0.36],
  [86, 86, 0.54],
];

function formatValue(value, decimals) {
  return Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function StatCard({
  title,
  value = 0,
  prefix = "",
  suffix = "",
  decimals = 0,
  details = [],
  accent = "#0071E3",
  className,
}) {
  const [display, setDisplay] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame;
    let started = false;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const start = () => {
      if (started) return;
      started = true;
      setRevealed(true);
      if (reduce) {
        setDisplay(value);
        return;
      }
      const from = 0;
      const duration = 1100;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(from + (value - from) * eased);
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    if (!("IntersectionObserver" in window)) {
      start();
      return () => cancelAnimationFrame(frame);
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && start()),
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  const finalLen = `${prefix}${formatValue(value, decimals)}${suffix}`.length;
  const sizeClass =
    finalLen <= 4
      ? "text-[34px] sm:text-[38px]"
      : finalLen <= 7
        ? "text-[30px] sm:text-[34px]"
        : "text-[26px] sm:text-[30px]";

  return (
    <div ref={ref} className={cn("relative overflow-hidden rounded-xl border border-[#E8E8ED] bg-[#FFFFFF] p-4 shadow-card", className)}>
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: accent, opacity: 0.12 }}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-secondary">{title}</p>
        <svg className="h-8 w-8 shrink-0" viewBox="0 0 100 100" fill={accent} aria-hidden="true">
          {DOTS.map(([cx, cy, d], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="9"
              style={{
                transformBox: "fill-box",
                transformOrigin: "center",
                opacity: revealed ? 1 : 0.25,
                transform: revealed ? "scale(1)" : "scale(0.8)",
                transition: `opacity .45s ease ${d}s, transform .45s cubic-bezier(.22,1,.36,1) ${d}s`,
              }}
            />
          ))}
        </svg>
      </div>

      <p className={cn("relative mt-3 font-bold tracking-[-0.04em] text-ink tabular-nums", sizeClass)}>
        {prefix}
        {formatValue(display, decimals)}
        {suffix}
      </p>

      {details.length ? (
        <div className="relative mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          {details.map((d) => (
            <p key={d.label} className="text-[12px] leading-[1.4] text-ink-secondary">
              <span className="text-[#AEAEB2]">{d.label} </span>
              <span className={cn("font-medium", d.tone === "success" ? "text-[#1B7F3B]" : d.tone === "danger" ? "text-[#D70015]" : "text-ink")}>
                {d.value}
              </span>
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
