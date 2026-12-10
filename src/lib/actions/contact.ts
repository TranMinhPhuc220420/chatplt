"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { z } from "zod";
import {
  contactSchema,
  type ContactErrorCode,
  type ContactField,
  type ContactInput,
  type ContactState,
} from "@/lib/contact";

// Best-effort, per-instance rate limit. On serverless every instance has its
// own memory, so use Upstash/Redis or a WAF rule if abuse becomes a problem.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = Number(process.env.CONTACT_RATE_LIMIT) || 5;
const MAX_TRACKED_KEYS = 10_000;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  // Bound memory: drop keys whose window has fully expired.
  if (hits.size > MAX_TRACKED_KEYS) {
    for (const [k, times] of hits) if (now - times[times.length - 1] >= WINDOW_MS) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_PER_WINDOW;
}

async function clientKey(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

type SendResult = "sent" | "not_configured" | "failed";

async function deliver(input: ContactInput): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const dryRun =
    process.env.CONTACT_DRY_RUN === "1" ||
    (process.env.NODE_ENV !== "production" && !apiKey);

  if (dryRun) {
    console.info("[contact] dry run, not sending:", { ...input, message: `${input.message.length} chars` });
    return "sent";
  }
  if (!apiKey || !to) {
    console.error("[contact] RESEND_API_KEY or CONTACT_TO_EMAIL is not set");
    return "not_configured";
  }

  // Names go into the subject line: strip line breaks.
  const safeName = input.name.replace(/[\r\n]+/g, " ");
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: process.env.CONTACT_FROM_EMAIL ?? "Portfolio <onboarding@resend.dev>",
    to: [to],
    replyTo: input.email,
    subject: `New message from ${safeName}`,
    text: `Name: ${safeName}\nEmail: ${input.email}\n\n${input.message}`,
  });
  if (error) {
    console.error("[contact] Resend error:", error.name, error.message);
    return "failed";
  }
  return "sent";
}

export async function sendContactMessage(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const values: Record<ContactField, string> = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
    message: String(formData.get("message") ?? ""),
  };

  // Honeypot: humans never see this field. Pretend success so bots move on.
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "success" };
  }

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    const codes: ContactState["fieldErrors"] = {};
    for (const field of ["name", "email", "message"] as const) {
      const first = fieldErrors[field]?.[0];
      if (first) codes[field] = first as ContactErrorCode;
    }
    return { status: "error", fieldErrors: codes, values };
  }

  if (rateLimited(await clientKey())) {
    return { status: "error", formError: "rate_limited", values };
  }

  try {
    const result = await deliver(parsed.data);
    if (result === "sent") return { status: "success" };
    return {
      status: "error",
      formError: result === "not_configured" ? "not_configured" : "send_failed",
      values,
    };
  } catch (err) {
    console.error("[contact] unexpected error:", err);
    return { status: "error", formError: "send_failed", values };
  }
}
