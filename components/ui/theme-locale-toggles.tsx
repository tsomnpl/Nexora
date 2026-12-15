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
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-slate-600 hover:text-[#082B59] dark:text-slate-300 dark:hover:text-white"
      aria-label={tt("theme.toggle")}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {isDark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
    </Button>
  );
}

export function LocaleSelect() {
  const { locale, setLocale, tt } = useI18n();

  return (
    <div className="flex items-center gap-1">
      <Languages className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden />
      <Select
        value={locale}
        onValueChange={(v) => {
          if (v === "fr" || v === "en") setLocale(v as Locale);
        }}
      >
        <SelectTrigger
          className="h-8 w-[100px] rounded-[5px] border-[#CBD5E1] bg-white text-xs dark:border-slate-600 dark:bg-slate-900"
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
