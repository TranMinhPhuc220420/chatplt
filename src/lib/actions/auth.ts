"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { decoyHash, hashPassword, verifyPassword } from "@/lib/auth/crypto";
import {
  signInSchema,
  signUpSchema,
  type AuthErrorCode,
  type AuthField,
  type AuthState,
} from "@/lib/auth/schema";
import { createSession, deleteSession, sessionSecret } from "@/lib/auth/session";
import { userStore } from "@/lib/auth/users";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";
import { defaultLocale, hasLocale } from "@/i18n/config";

// Attempts per IP per 10 minutes, per instance (see createRateLimiter).
const MAX_ATTEMPTS = Number(process.env.AUTH_RATE_LIMIT) || 10;
const signInLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, max: MAX_ATTEMPTS });
const signUpLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, max: MAX_ATTEMPTS });

const FIELDS: AuthField[] = ["name", "email", "password", "terms"];

function fieldErrors(error: z.ZodError): AuthState["fieldErrors"] {
  const { fieldErrors: all } = z.flattenError(error) as { fieldErrors: Partial<Record<string, string[]>> };
  const codes: AuthState["fieldErrors"] = {};
  for (const field of FIELDS) {
    const first = all[field]?.[0];
    if (first) codes[field] = first as AuthErrorCode;
  }
  return codes;
}

/** The locale-aware landing page after signing in. */
function homeFor(formData: FormData): string {
  const lang = String(formData.get("lang") ?? "");
  return `/${hasLocale(lang) ? lang : defaultLocale}/chat`;
}

/**
 * The client calls the action itself and plays its page transition, then
 * navigates; a plain form post (no JS yet) is redirected here instead.
 */
function finish(formData: FormData): AuthState {
  const redirectTo = homeFor(formData);
  if (formData.get("_client") !== "1") redirect(redirectTo);
  return { status: "success", redirectTo };
}

function ready() {
  const store = userStore();
  if (!store || !sessionSecret()) {
    console.error("[auth] no user store or AUTH_SECRET: set AUTH_SECRET, and bind AUTH_DB (D1) or set AUTH_DEMO=1");
    return null;
  }
  return store;
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = { email: String(formData.get("email") ?? "").trim() };
  const parsed = signInSchema.safeParse({
    email: values.email,
    password: String(formData.get("password") ?? ""),
    remember: formData.get("remember") != null,
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  if (signInLimited(await clientKey())) return { status: "error", formError: "rate_limited", values };
  const store = ready();
  if (!store) return { status: "error", formError: "not_configured", values };

  try {
    const { email, password, remember } = parsed.data;
    const user = await store.findByEmail(email);
    // Hash either way, so an unknown email takes as long as a wrong password.
    const ok = await verifyPassword(password, user?.passwordHash ?? (await decoyHash()));
    if (!user || !ok) return { status: "error", formError: "invalid_credentials", values };
    if (!(await createSession(user, { remember }))) return { status: "error", formError: "not_configured", values };
  } catch (err) {
    console.error("[auth] sign-in failed:", err);
    return { status: "error", formError: "failed", values };
  }
  return finish(formData);
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
  };

  // Honeypot: humans never see this field; bots that fill it get a generic failure.
  if (String(formData.get("website") ?? "") !== "") return { status: "error", formError: "failed", values };

  const parsed = signUpSchema.safeParse({
    ...values,
    password: String(formData.get("password") ?? ""),
    terms: formData.get("terms") != null,
  });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  if (signUpLimited(await clientKey())) return { status: "error", formError: "rate_limited", values };
  const store = ready();
  if (!store) return { status: "error", formError: "not_configured", values };

  try {
    const { name, email, password } = parsed.data;
    const user = await store.create({ name, email, passwordHash: await hashPassword(password) });
    if (!user) return { status: "error", fieldErrors: { email: "email_taken" }, values };
    if (!(await createSession(user, { remember: true }))) {
      return { status: "error", formError: "not_configured", values };
    }
  } catch (err) {
    console.error("[auth] sign-up failed:", err);
    return { status: "error", formError: "failed", values };
  }
  return finish(formData);
}

export async function signOut(): Promise<void> {
  await deleteSession();
}
