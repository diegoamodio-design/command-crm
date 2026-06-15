import { cn } from "@/lib/utils";
import { statusTone, priorityTone } from "@/lib/constants";

function BaseBadge({
  label,
  tone,
  dot = true,
  className,
}: {
  label: string;
  tone: { bg: string; text: string; dot?: string };
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        tone.bg,
        tone.text,
        className,
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", tone.dot)} />}
      {label}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return <BaseBadge label={status} tone={statusTone(status)} className={className} />;
}

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  return <BaseBadge label={priority} tone={priorityTone(priority)} className={className} dot={priority !== "Low"} />;
}

export function Pill({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-ivory-200 px-2.5 py-0.5 text-xs font-medium text-charcoal-700",
        className,
      )}
    >
      {label}
    </span>
  );
}
