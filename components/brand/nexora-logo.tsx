"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface NexoraLogoProps {
  variant?: "dark" | "light" | "icon";
  showTagline?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Emblème vectoriel fidèle à l'identité visuelle NEXORA :
 * - 4 nœuds communautaires reliés autour d'un hub central (#082B59 & #00C6D7)
 * - Typographie NEXORA avec branche montante cyan sur le X
 * Remplaçable automatiquement si les exports PNG officiels sont ajoutés dans /public/brand/
 */
export function NexoraLogo({
  variant = "dark",
  showTagline = false,
  className,
  size = "md",
}: NexoraLogoProps) {
  const iconSizes = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-14 w-14",
  };
  const textSizes = {
    sm: "text-lg tracking-[0.14em]",
    md: "text-xl tracking-[0.16em]",
    lg: "text-3xl tracking-[0.18em]",
  };

  // "dark" = navy wordmark on light chrome; flips to white under .dark
  const wordColor =
    variant === "light"
      ? "text-white"
      : "text-[#082B59] dark:text-[#E8EEF6]";
  const taglineColor =
    variant === "light"
      ? "text-slate-300"
      : "text-[#64748B] dark:text-slate-400";

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <svg
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSizes[size], "shrink-0")}
        aria-label="Logo NEXORA"
      >
        <defs>
          <linearGradient id="nexoraNavy" x1="12" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={variant === "light" ? "#1E5AA8" : "#082B59"} />
            <stop offset="100%" stopColor="#164E8A" />
          </linearGradient>
          <linearGradient id="nexoraCyan" x1="14" y1="66" x2="66" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00A8C6" />
            <stop offset="100%" stopColor="#00C6D7" />
          </linearGradient>
        </defs>
        {/* Piliers latéraux subtils reliant les nœuds */}
        <path
          d="M18 20V60M62 20V60"
          stroke={variant === "light" ? "#1E4B85" : "#0C3870"}
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Diagonale bleu profond (haut-gauche vers bas-droite) */}
        <path
          d="M18 20L62 60"
          stroke="url(#nexoraNavy)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Diagonale cyan (bas-gauche vers haut-droite) */}
        <path
          d="M18 60L62 20"
          stroke="url(#nexoraCyan)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Nœuds externes */}
        <circle cx="18" cy="20" r="9.5" fill={variant === "light" ? "#164E8A" : "#082B59"} />
        <circle cx="62" cy="60" r="9.5" fill={variant === "light" ? "#164E8A" : "#082B59"} />
        <circle cx="18" cy="60" r="9.5" fill="#00B8CC" />
        <circle cx="62" cy="20" r="9.5" fill="#00C6D7" />
        {/* Hub central fédérateur */}
        <circle
          cx="40"
          cy="40"
          r="9"
          fill="#082B59"
          stroke="#00C6D7"
          strokeWidth="2.5"
        />
      </svg>

      {variant !== "icon" && (
        <div className="flex flex-col leading-none">
          <span className={cn("font-extrabold", textSizes[size], wordColor)}>
            NE
            <span className="text-[#00C6D7]">X</span>
            ORA
          </span>
          {showTagline && (
            <span className={cn("mt-1 text-[11px] font-medium tracking-normal", taglineColor)}>
              Connecter les communautés. Mesurer l&apos;impact.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
