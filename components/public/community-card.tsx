import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  communityStatusLabel,
  shortenPublicDescription,
} from "@/lib/public/copy";
import type { PublicCommunityCard } from "@/lib/public/metrics";

export function PublicCommunityCardView({
  community,
}: {
  community: PublicCommunityCard;
}) {
  return (
    <article className="flex flex-col justify-between rounded-[8px] border border-[#D8E0EA] bg-white p-6 transition-colors hover:border-[#082B59]">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3 text-xs">
          <span className="font-semibold uppercase tracking-[0.06em] text-[#164E8A]">
            {community.domain}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span
              className={`inline-block h-2 w-2 ${
                community.status === "APPROUVEE" ? "bg-emerald-600" : "bg-slate-400"
              }`}
            />
            {communityStatusLabel(community.status)}
          </span>
        </div>

        <h3 className="text-lg font-bold text-[#082B59] leading-snug">
          {community.name}
        </h3>

        <p className="text-sm text-[#475569] leading-relaxed">
          {shortenPublicDescription(community.description)}
        </p>
      </div>

      <div className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-3">
        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>{community.location}</span>
          <span className="font-semibold text-[#082B59] tabular-nums">
            {community.publicEventCount} événement(s) public(s)
          </span>
        </div>
        <Link href={`/public/communities/${community.id}`}>
          <Button variant="outline" className="w-full rounded-[6px]">
            Voir la communauté
            <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </article>
  );
}
