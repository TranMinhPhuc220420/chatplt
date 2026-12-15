"use client";

import { useThemePreference } from "@/hooks/useTheme";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: ThemePreference[] = ["system", "light", "dark"];

/** Apple-style segmented control: Auto / Light / Dark. */
export function ThemeSwitch({ dict }: { dict: Dictionary["footer"]["theme"] }) {
  const [preference, setPreference] = useThemePreference();

  return (
    <div role="group" aria-label={dict.label} className="inline-flex rounded-full bg-hairline/50 p-0.5">
      {OPTIONS.map((option) => {
        const active = preference === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => setPreference(option)}
            className={cn(
              // 32px tall: a comfortable target on touch screens.
              "min-h-8 rounded-full px-3.5 transition-colors duration-200",
              active ? "bg-field font-medium text-ink shadow-sm" : "text-ink/80 hover:text-ink",
            )}
          >
            {dict[option]}
          </button>
        );
      })}
    </div>
  );
}
