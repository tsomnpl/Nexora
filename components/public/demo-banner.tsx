import { DEMO_ENVIRONMENT_BANNER } from "@/lib/public/copy";

export function DemoEnvironmentBanner({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      className={`swiss-banner px-4 py-2.5 text-xs text-slate-700 leading-relaxed ${className}`}
      role="note"
    >
      <strong className="font-semibold text-[#082B59]">
        ENVIRONNEMENT DE DÉMONSTRATION
      </strong>
      {" — "}
      {DEMO_ENVIRONMENT_BANNER.replace(/^ENVIRONNEMENT DE DÉMONSTRATION — /, "")}
    </div>
  );
}
