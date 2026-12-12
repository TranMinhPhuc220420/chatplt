"use client";

import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { passwordRules, passwordScore, type PasswordRule } from "@/lib/auth/schema";
import { cn } from "@/lib/cn";

type PasswordDict = Dictionary["auth"]["password"];

// Weak → strong: the liquid shifts from coral through amber to teal as it rises.
const LIQUID = [
  "transparent",
  "linear-gradient(90deg, #ff3d7f, #ff6b5b)",
  "linear-gradient(90deg, #ff6b5b, #ffb800)",
  "linear-gradient(90deg, #ffb800, #7bd88f)",
  "linear-gradient(90deg, #00d4c8, #5b5bff)",
];

const RULES = Object.keys(passwordRules) as PasswordRule[];

/**
 * A tube that fills like liquid as the password gets stronger, with the rules
 * ticking off underneath. Guidance only: the server enforces the real rules.
 */
export function PasswordMeter({ password, dict, id }: { password: string; dict: PasswordDict; id: string }) {
  const score = passwordScore(password);
  const level = dict.levels[score];

  return (
    <div id={id} className="mt-3">
      <div
        role="meter"
        aria-label={format(dict.strength, { level: level || "—" })}
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={score}
        aria-valuetext={level || undefined}
        className="relative h-2 overflow-hidden rounded-full bg-current/10"
      >
        <div
          className="liquid-fill absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-spring motion-reduce:transition-none"
          style={{ width: `${score * 25}%`, background: LIQUID[score] }}
        />
      </div>
      <div className="mt-2 flex items-start justify-between gap-4">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-fine">
          {RULES.map((rule) => {
            const met = passwordRules[rule](password);
            return (
              <li key={rule} className={cn("flex items-center gap-1.5 transition-opacity", met ? "opacity-100" : "opacity-55")}>
                <RuleMark met={met} />
                <span>{dict.rules[rule]}</span>
                <span className="sr-only">({met ? dict.met : dict.unmet})</span>
              </li>
            );
          })}
        </ul>
        <span aria-hidden className="shrink-0 text-fine font-semibold opacity-80">
          {level}
        </span>
      </div>
    </div>
  );
}

function RuleMark({ met }: { met: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0">
      <circle cx="6" cy="6" r="5.25" fill="none" stroke="currentColor" strokeOpacity={met ? 0 : 0.5} />
      <circle cx="6" cy="6" r="6" fill="#00b8ad" className="transition-opacity" opacity={met ? 1 : 0} />
      <path
        d="M3.5 6.2l1.7 1.6 3.3-3.6"
        fill="none"
        stroke="white"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={met ? 1 : 0}
      />
    </svg>
  );
}
