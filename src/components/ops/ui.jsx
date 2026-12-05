import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }) {
  return <div className={cn("rounded-xl border border-hairline bg-white shadow-card", className)} {...props} />;
}

export function SectionTitle({ children, className, action }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{children}</h2>
      {action}
    </div>
  );
}

const BTN_VARIANTS = {
  primary: "bg-[#0071E3] text-white hover:bg-[#0077ED] active:bg-[#0062C4]",
  secondary: "bg-[#F5F5F7] text-ink hover:bg-[#EBEBEF] active:bg-[#E2E2E7]",
  outline: "bg-white border border-hairline text-ink hover:bg-[#F5F5F7]",
  ghost: "bg-transparent text-[#0071E3] hover:bg-[#F5F5F7]",
  danger: "bg-transparent text-[#FF3B30] hover:bg-[#FFE9E7]",
  dark: "bg-ink text-white hover:bg-black",
};

const BTN_SIZES = {
  sm: "h-8 px-3 text-[13px] rounded-[8px] gap-1.5",
  md: "h-10 px-4 text-[15px] rounded-[10px] gap-2",
  lg: "h-11 px-5 text-[15px] rounded-[10px] gap-2",
};

export function Btn({ variant = "primary", size = "md", className, type = "button", ...props }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]/30 disabled:cursor-not-allowed disabled:opacity-40",
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-[10px] border border-hairline bg-white px-3 text-[15px] text-ink placeholder:text-[#AEAEB2] transition-colors focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/10 disabled:bg-[#F5F5F7]",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        "w-full rounded-[10px] border border-hairline bg-white px-3 py-2.5 text-[15px] leading-[1.4] text-ink placeholder:text-[#AEAEB2] transition-colors focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/10",
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-[10px] border border-hairline bg-white pl-3 pr-9 text-[15px] text-ink transition-colors focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/10",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Field({ label, hint, error, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label ? <span className="mb-1.5 block text-[13px] font-medium text-ink-secondary">{label}</span> : null}
      {children}
      {error ? (
        <span className="mt-1.5 block text-[13px] text-[#FF3B30]">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[13px] text-ink-secondary">{hint}</span>
      ) : null}
    </label>
  );
}

export function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-[15px] font-medium text-ink">{label}</p>
        {description ? <p className="mt-0.5 text-[13px] text-ink-secondary">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!!checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={cn(
          "relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3]/40 disabled:opacity-40",
          checked ? "bg-[#34C759]" : "bg-[#E9E9EB]",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.15)] transition-transform duration-200",
            checked ? "translate-x-[22px]" : "translate-x-[2px]",
          )}
        />
      </button>
    </div>
  );
}

export function Segmented({ options, value, onChange, className, size = "md" }) {
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-[10px] bg-[#F0F0F2] p-1", className)}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange?.(opt.value)}
            className={cn(
              "rounded-[7px] font-medium transition-all duration-150",
              size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3 py-1.5 text-[13px]",
              active ? "bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-[#6E6E73] hover:text-ink",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({ open, onOpenChange, title, description, children, className }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1D1D1F]/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in" />
        <DialogPrimitive.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[calc(100vw-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-sheet outline-none data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-[13px] text-ink-secondary">{description}</DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close className="-mr-1 -mt-1 rounded-full p-1.5 text-[#86868B] transition-colors hover:bg-[#F5F5F7] hover:text-ink">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="mt-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Drawer({ open, onOpenChange, title, subtitle, children, footer }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1D1D1F]/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in" />
        <DialogPrimitive.Content className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col bg-white shadow-sheet outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=open]:duration-300">
          <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-5">
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate text-[17px] font-semibold text-ink">{title}</DialogPrimitive.Title>
              {subtitle ? (
                <DialogPrimitive.Description className="mt-0.5 truncate text-[13px] text-ink-secondary">{subtitle}</DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close className="-mr-2 rounded-full p-2 text-[#86868B] transition-colors hover:bg-[#F5F5F7] hover:text-ink">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer ? <div className="border-t border-hairline px-6 py-4">{footer}</div> : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function EmptyState({ icon: Icon, title, description, action, tone = "neutral" }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div
        className={cn(
          "mb-4 flex h-14 w-14 items-center justify-center rounded-2xl",
          tone === "success" ? "bg-[#E6F9EA] text-[#1B7F3B]" : "bg-[#F5F5F7] text-[#86868B]",
        )}
      >
        {Icon ? <Icon className="h-6 w-6" strokeWidth={1.6} /> : null}
      </div>
      <p className="text-[17px] font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 max-w-xs text-[13px] leading-[1.4] text-ink-secondary">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search", className, onKeyDown }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#AEAEB2]" />
      <input
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="h-10 w-full rounded-[10px] border border-hairline bg-white pl-9 pr-3 text-[15px] text-ink placeholder:text-[#AEAEB2] transition-colors focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/10"
      />
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("shimmer rounded-lg", className)} />;
}

export function Avatar({ name = "?", size = 36, className }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full bg-[#F0F0F2] font-semibold text-[#5A5A60]", className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials || "?"}
    </div>
  );
}
