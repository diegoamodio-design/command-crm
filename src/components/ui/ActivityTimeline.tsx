import { cn, relativeDate } from "@/lib/utils";
import {
  MessageSquare,
  Phone,
  Mail,
  Calendar,
  GitCommitVertical,
  FileText,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";

export type TimelineItem = {
  id: string;
  type: string;
  title: string;
  detail?: string | null;
  author?: string | null;
  at: Date | string;
};

const ICONS: Record<string, LucideIcon> = {
  Note: MessageSquare,
  Call: Phone,
  Email: Mail,
  Meeting: Calendar,
  "Stage Change": GitCommitVertical,
  Created: GitCommitVertical,
  Task: CheckCircle2,
  Document: FileText,
};

export function ActivityTimeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-charcoal-600">No activity recorded yet.</p>
    );
  }
  return (
    <ol className="relative space-y-1">
      {items.map((item, i) => {
        const Icon = ICONS[item.type] ?? MessageSquare;
        const last = i === items.length - 1;
        return (
          <li key={item.id} className="relative flex gap-3.5 pb-4">
            {!last && (
              <span className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-ivory-300" />
            )}
            <div className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ivory-300 bg-white text-charcoal-600">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 pt-0.5">
              <div className="text-sm text-charcoal-800">
                <span className="font-medium">{item.title}</span>
              </div>
              {item.detail && (
                <div className="mt-0.5 text-sm text-charcoal-600">{item.detail}</div>
              )}
              <div className={cn("mt-0.5 text-xs text-charcoal-600/70")}>
                {item.author ? `${item.author} · ` : ""}
                {relativeDate(item.at)}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
