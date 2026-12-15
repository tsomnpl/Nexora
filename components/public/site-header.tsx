"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/providers/locale-provider";
import {
  ThemeToggle,
  LocaleSelect,
} from "@/components/ui/theme-locale-toggles";

export type PublicViewer = {
  fullName: string;
  email: string;
} | null;

export function PublicSiteHeader({ viewer = null }: { viewer?: PublicViewer }) {
  const pathname = usePathname();
  const { tt } = useI18n();
  const initials = viewer
    ? viewer.fullName
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  const links = [
    { href: "/", label: tt("nav.home") },
    { href: "/evenements", label: tt("nav.events") },
    { href: "/communautes", label: tt("nav.communities") },
    { href: "/institut", label: tt("nav.institut") },
    { href: "/proposer", label: tt("nav.propose") },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#D8E0EA] bg-white dark:border-slate-700 dark:bg-[#071526]">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-6 lg:px-12">
        <Link href="/" className="shrink-0">
          <NexoraLogo variant="dark" size="sm" />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-1 text-sm"
        >
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-2 text-[#475569] hover:text-[#082B59] transition-colors dark:text-slate-300 dark:hover:text-white",
                  active && "text-[#082B59] font-semibold dark:text-[#00C6D7]",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <LocaleSelect />
            <ThemeToggle />
          </div>
          {viewer ? (
            <div className="flex items-center gap-2 sm:gap-2.5 border-l border-[#D8E0EA] pl-2 sm:pl-3 dark:border-slate-700 min-w-0">
              <div className="hidden sm:flex flex-col items-end leading-tight min-w-0">
                <span className="text-xs font-semibold text-[#082B59] max-w-[140px] truncate dark:text-[#E8EEF6]">
                  {viewer.fullName}
                </span>
                <span className="text-[11px] text-[#64748B] max-w-[160px] truncate dark:text-slate-400">
                  {viewer.email}
                </span>
              </div>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-[#082B59] text-xs font-bold text-white"
                title={viewer.fullName}
              >
                {initials || "NX"}
              </div>
              <Link href="/dashboard" className="shrink-0">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  {tt("nav.mySpace")}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-[#D8E0EA] pl-2 sm:pl-3 dark:border-slate-700 shrink-0">
              <Link href="/sign-in" className="hidden sm:block">
                <Button variant="ghost" className="text-[#082B59] dark:text-[#00C6D7]">
                  {tt("nav.signIn")}
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  {tt("nav.privateSpace")}
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      <nav
        aria-label="Navigation mobile"
        className="md:hidden flex gap-1 overflow-x-auto border-t border-[#E2E8F0] px-4 py-2 text-xs dark:border-slate-700"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap px-2.5 py-1.5 text-[#475569] hover:text-[#082B59] dark:text-slate-300"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
