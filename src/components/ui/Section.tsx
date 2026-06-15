import Link from "next/link";
import { cn } from "@/lib/utils";

export function Section({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  action?: { label: string; href: string } | React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("card overflow-hidden", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-ivory-200 px-5 py-3.5">
          <div>
            {title && <h3 className="text-sm font-semibold text-charcoal-800">{title}</h3>}
            {description && <p className="text-xs text-charcoal-600">{description}</p>}
          </div>
          {action &&
            (typeof (action as { href?: string }).href === "string" ? (
              <Link
                href={(action as { href: string }).href}
                className="text-xs font-medium text-navy-500 hover:text-navy-700"
              >
                {(action as { label: string }).label} →
              </Link>
            ) : (
              action as React.ReactNode
            ))}
        </div>
      )}
      <div className={cn(bodyClassName ?? "p-5")}>{children}</div>
    </section>
  );
}
