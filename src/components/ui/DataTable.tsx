import Link from "next/link";
import { cn } from "@/lib/utils";
import { EmptyState } from "./EmptyState";

export type Column<T> = {
  key: string;
  header: string;
  align?: "left" | "right" | "center";
  className?: string;
  render: (row: T) => React.ReactNode;
};

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  rowHref,
  empty,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  rowHref?: (row: T) => string;
  empty?: { title: string; description?: string };
  className?: string;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title={empty?.title ?? "Nothing here yet"}
        description={empty?.description}
      />
    );
  }

  const alignClass = (a?: string) =>
    a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left";

  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-ivory-200">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-charcoal-600",
                  alignClass(col.align),
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const href = rowHref?.(row);
            return (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-ivory-100 last:border-0 table-row-hover",
                  href && "cursor-pointer",
                )}
              >
                {columns.map((col, ci) => {
                  const content = col.render(row);
                  return (
                    <td
                      key={col.key}
                      className={cn("px-4 py-3 align-middle", alignClass(col.align), col.className)}
                    >
                      {href && ci === 0 ? (
                        <Link href={href} className="block">
                          {content}
                        </Link>
                      ) : href ? (
                        <Link href={href} className="block">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
