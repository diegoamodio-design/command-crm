import Link from "next/link";
import { cn } from "@/lib/utils";
import { type LucideIcon, ArrowUpRight, ArrowDownRight } from "lucide-react";

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
  accent = "navy",
  href,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: LucideIcon;
  trend?: { value: string; direction: "up" | "down" | "flat" };
  accent?: "navy" | "gold" | "green" | "amber" | "red";
  href?: string;
}) {
  const accentMap = {
    navy: "bg-navy-50 text-navy-600",
    gold: "bg-champagne-50 text-champagne-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-rose-50 text-rose-600",
  };

  const body = (
    <div className="card group h-full p-5 transition hover:shadow-elevated">
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium uppercase tracking-wide text-charcoal-600">
          {label}
        </div>
        {Icon && (
          <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", accentMap[accent])}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <div className="font-serif text-3xl font-semibold leading-none text-charcoal-900">
          {value}
        </div>
        {trend && (
          <span
            className={cn(
              "mb-0.5 inline-flex items-center gap-0.5 text-xs font-medium",
              trend.direction === "up" && "text-emerald-600",
              trend.direction === "down" && "text-rose-600",
              trend.direction === "flat" && "text-charcoal-600",
            )}
          >
            {trend.direction === "up" && <ArrowUpRight className="h-3 w-3" />}
            {trend.direction === "down" && <ArrowDownRight className="h-3 w-3" />}
            {trend.value}
          </span>
        )}
      </div>
      {sublabel && <div className="mt-1.5 text-xs text-charcoal-600">{sublabel}</div>}
    </div>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}
