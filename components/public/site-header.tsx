"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/institut", label: "Institut" },
  { href: "/communautes", label: "Communautés" },
  { href: "/evenements", label: "Événements" },
  { href: "/lieux", label: "Lieux" },
  { href: "/proposer", label: "Proposer" },
];

export function PublicSiteHeader() {
  const pathname = usePathname();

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

        <div className="flex items-center gap-2">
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
