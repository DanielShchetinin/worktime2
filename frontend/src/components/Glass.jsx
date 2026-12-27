import { cn } from "@/lib/utils";
import { rateColor } from "@/lib/format";

export const GlassCard = ({ className, strong, children, ...p }) => (
  <div className={cn(strong ? "glass-strong" : "glass", "rounded-[26px]", className)} {...p}>
    {children}
  </div>
);

export const Label = ({ children, className }) => (
  <div className={cn("text-[14px] font-medium txt-2", className)}>{children}</div>
);

// Category and rate colours are chosen for charts; as text they are pulled towards the ink so they stay readable.
export const inkOf = (c) => `color-mix(in srgb, ${c} 58%, var(--ink))`;

export const RateBadge = ({ rate, className }) => {
  const c = rateColor(rate);
  return (
    <span
      className={cn("num inline-flex items-center text-[11px] font-semibold px-1.5 py-0.5 rounded-md", className)}
      style={{ color: inkOf(c), background: `${c}26` }}
    >
      {Math.round(Number(rate))}%
    </span>
  );
};

export const TypePill = ({ type, className, ...p }) =>
  type ? (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full", className)}
      style={{ color: inkOf(type.color), background: `${type.color}26` }}
      {...p}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: type.color }} />
      {type.name}
    </span>
  ) : null;

export const Kpi = ({ label, value, sub, icon: Icon, testId }) => (
  <GlassCard className="p-4 sm:p-5" data-testid={testId}>
    <div className="flex items-center gap-1.5 text-[14px] font-medium txt-2">
      {Icon && <Icon size={15} strokeWidth={2} />}
      {label}
    </div>
    <div className="num text-[23px] sm:text-[29px] font-semibold mt-1.5 leading-none whitespace-nowrap">{value}</div>
    {sub && <div className="text-[13px] txt-2 mt-1.5">{sub}</div>}
  </GlassCard>
);

export const Spinner = () => (
  <div className="w-full py-16 grid place-items-center">
    <div className="w-8 h-8 rounded-full border-2 border-current border-t-transparent animate-spin" />
  </div>
);
