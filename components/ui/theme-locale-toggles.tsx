"use client";

import { useTheme } from "next-themes";
import { Moon, Sun, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/components/providers/locale-provider";
import type { Locale } from "@/lib/i18n/config";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { tt } = useI18n();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[6px] border-[#D8E0EA] bg-white text-[#082B59] hover:bg-[#F3F6FA] dark:border-slate-600 dark:bg-slate-900 dark:text-[#00C6D7] dark:hover:bg-slate-800"
      aria-label={tt("theme.toggle")}
      onClick={() =>
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      }
    >
      <Sun
        className="h-4 w-4 shrink-0 scale-0 rotate-90 transition-transform dark:scale-100 dark:rotate-0"
        aria-hidden
      />
      <Moon
        className="absolute h-4 w-4 shrink-0 scale-100 rotate-0 transition-transform dark:scale-0 dark:-rotate-90"
        aria-hidden
      />
    </Button>
  );
}

export function LocaleSelect() {
  const { locale, setLocale, tt } = useI18n();

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Languages
        className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
        aria-hidden
      />
      <Select
        value={locale}
        onValueChange={(v) => {
          if (v === "fr" || v === "en") setLocale(v as Locale);
        }}
      >
        <SelectTrigger
          className="h-9 w-[92px] shrink-0 rounded-[6px] border-[#D8E0EA] bg-white text-xs text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          aria-label={tt("locale.label")}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="fr">{tt("locale.fr")}</SelectItem>
          <SelectItem value="en">{tt("locale.en")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
