"use client";

import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { signOut } from "@/lib/actions/auth";
import { useSession } from "@/lib/auth/useSession";
import { KeyboardIcon } from "./shell-icons";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/**
 * The chat is prerendered, so it asks for the session after it loads: an
 * avatar menu when signed in, a "Sign in" button otherwise.
 */
export function AccountMenu({
  lang,
  dict,
  onShowShortcuts,
}: {
  lang: Locale;
  dict: Dictionary["chat"];
  onShowShortcuts: () => void;
}) {
  const [account, setAccount] = useSession();

  // Hold the slot, so the header doesn't shift when the answer comes.
  if (account.status === "loading") return <span aria-hidden className="size-12 shrink-0" />;

  const { user } = account;
  if (!user) {
    return (
      <GlassButton asChild size="lg" className="shrink-0">
        <a href={`/${lang}/sign-in`}>{dict.signIn}</a>
      </GlassButton>
    );
  }

  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger
        aria-label={dict.account}
        title={user.name}
        className="!size-12 shrink-0 !px-0 text-[15px] font-semibold"
      >
        {initials(user.name)}
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="end" className="w-60">
        <p className="truncate px-3 py-2 text-[13px] opacity-70">{format(dict.signedInAs, { email: user.email })}</p>
        <GlassDropdownMenuSeparator />
        {/* Keyboards are a desktop thing; phones have no use for the list. */}
        <GlassDropdownMenuItem onSelect={onShowShortcuts} className="max-md:hidden">
          <KeyboardIcon />
          {dict.shell.shortcuts}
        </GlassDropdownMenuItem>
        <GlassDropdownMenuItem
          onSelect={async () => {
            await signOut();
            setAccount({ user: null, demo: account.demo });
          }}
        >
          {dict.signOut}
        </GlassDropdownMenuItem>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}
