"use client";

import { useCallback, useEffect, useState } from "react";

export interface SessionInfo {
  user: { name: string; email: string } | null;
  /** Accounts live in server memory (development or AUTH_DEMO=1). */
  demo: boolean;
}

export type SessionState = { status: "loading" } | ({ status: "ready" } & SessionInfo);

/**
 * The session as `/api/auth/session` reports it. Prerendered pages can't read
 * the httpOnly cookie, so they ask after they load.
 */
export function useSession(): [SessionState, (next: SessionInfo) => void] {
  const [state, setState] = useState<SessionState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/session", { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<SessionInfo>) : { user: null, demo: false }))
      .then((info) => setState({ status: "ready", user: info.user ?? null, demo: !!info.demo }))
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setState({ status: "ready", user: null, demo: false });
      });
    return () => controller.abort();
  }, []);

  const set = useCallback((next: SessionInfo) => setState({ status: "ready", ...next }), []);
  return [state, set];
}
