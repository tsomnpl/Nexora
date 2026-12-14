"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/evenements", label: "Événements" },
  { href: "/communautes", label: "Communautés" },
  { href: "/institut", label: "L'Institut français" },
  { href: "/proposer", label: "Proposer une activité" },
];

export type PublicViewer = {
  fullName: string;
  email: string;
} | null;

export function PublicSiteHeader({ viewer = null }: { viewer?: PublicViewer }) {
  const pathname = usePathname();
  const initials = viewer
    ? viewer.fullName
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <header className="sticky top-0 z-30 border-b border-[#D8E0EA] bg-white">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-6 lg:px-12">
        <Link href="/" className="shrink-0">
          <NexoraLogo variant="dark" size="sm" />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-1 text-sm"
        >
          {LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-2 text-[#475569] hover:text-[#082B59] transition-colors",
                  active && "text-[#082B59] font-semibold",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 min-w-0">
          {viewer ? (
            <>
              <div className="hidden sm:flex flex-col items-end leading-tight min-w-0">
                <span className="text-xs font-semibold text-[#082B59] max-w-[160px] truncate">
                  {viewer.fullName}
                </span>
                <span className="text-[11px] text-[#64748B] max-w-[180px] truncate">
                  {viewer.email}
                </span>
              </div>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#082B59] text-xs font-bold text-white"
                title={viewer.fullName}
              >
                {initials || "NX"}
              </div>
              <Link href="/dashboard">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  Mon espace
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="hidden sm:block">
                <Button variant="ghost" className="text-[#082B59]">
                  Connexion
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  Espace privé
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      <nav
        aria-label="Navigation mobile"
        className="md:hidden flex gap-1 overflow-x-auto border-t border-[#E2E8F0] px-4 py-2 text-xs"
      >
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap px-2.5 py-1.5 text-[#475569] hover:text-[#082B59]"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
