import Link from "next/link";
import { formatPublicDateFr } from "@/lib/public/format";
import {
  timelineKindLabel,
  type CollaborationTimelineItem,
} from "@/lib/public/timeline";

export function CollaborationTimeline({
  items,
  variant = "light",
}: {
  items: CollaborationTimelineItem[];
  variant?: "light" | "dark";
}) {
  const isDark = variant === "dark";
  if (items.length === 0) {
    return (
      <p className={`text-sm ${isDark ? "text-slate-300" : "text-[#64748B]"}`}>
        Aucun jalon public n&apos;est encore documenté pour cette communauté.
      </p>
    );
  }

  return (
    <ol className="relative space-y-0 border-l border-[#D8E0EA] ml-2">
      {items.map((item) => (
        <li key={item.id} className="relative pl-6 pb-6 last:pb-0">
          <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 bg-[#00C6D7]" />
          <div className="space-y-1">
            <div
              className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
                isDark ? "text-[#00C6D7]" : "text-[#164E8A]"
              }`}
            >
              {timelineKindLabel(item.kind)}
            </div>
            <div
              className={`text-xs tabular-nums ${
                isDark ? "text-slate-300" : "text-[#64748B]"
              }`}
            >
              {formatPublicDateFr(item.occurredAt)}
            </div>
            <p
              className={`text-sm font-semibold ${
                isDark ? "text-white" : "text-[#082B59]"
              }`}
            >
              {item.description}
            </p>
            {item.href ? (
              <Link
                href={item.href}
                className={`text-xs font-medium underline-offset-2 hover:underline ${
                  isDark ? "text-[#00C6D7]" : "text-[#164E8A]"
                }`}
              >
                Consulter le détail
              </Link>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
