import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  eyebrow,
  description,
  actions,
  className,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && (
          <div className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-champagne-600">
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold text-charcoal-900 md:text-[28px]">{title}</h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-charcoal-600">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Breadcrumb({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav className="mb-3 flex items-center gap-1.5 text-sm text-charcoal-600">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {item.href ? (
            <Link href={item.href} className="hover:text-charcoal-800">
              {item.label}
            </Link>
          ) : (
            <span className="text-charcoal-800">{item.label}</span>
          )}
          {i < items.length - 1 && <span className="text-charcoal-600/40">/</span>}
        </span>
      ))}
    </nav>
  );
}
