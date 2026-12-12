import "server-only";
import { cookies } from "next/headers";
import { sign, toBase64Url, fromBase64Url, verifySignature } from "./crypto";

export const SESSION_COOKIE = "session";
const REMEMBER_SECONDS = 30 * 24 * 60 * 60;
// A session without "remember me" ends with the browser, and in any case after a day.
const SHORT_SECONDS = 24 * 60 * 60;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface SessionPayload extends SessionUser {
  /** Expiry, seconds since the epoch. */
  exp: number;
}

const DEV_SECRET = "dev-only-secret-do-not-use-in-production-0123456789";

/** AUTH_SECRET, or a fixed one in development. `null` in production without it. */
export function sessionSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (secret) console.error("[auth] AUTH_SECRET must be at least 32 characters");
  return process.env.NODE_ENV !== "production" ? DEV_SECRET : null;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function encode(payload: SessionPayload, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  return `${body}.${await sign(body, secret)}`;
}

async function decode(token: string, secret: string): Promise<SessionPayload | null> {
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  if (!(await verifySignature(body, signature, secret))) return null;
  try {
    const payload = JSON.parse(decoder.decode(fromBase64Url(body))) as Partial<SessionPayload>;
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) return null;
    if (typeof payload.id !== "string" || typeof payload.email !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return { id: payload.id, name: payload.name, email: payload.email, exp: payload.exp };
  } catch {
    return null;
  }
}

/**
 * A stateless session: the user's id, name and email, signed with HMAC-SHA256
 * in an httpOnly cookie. Signed, not encrypted: never put secrets in it. To
 * revoke sessions server-side, store a session id in a database instead.
 */
export async function createSession(user: SessionUser, { remember }: { remember: boolean }): Promise<boolean> {
  const secret = sessionSecret();
  if (!secret) return false;
  const lifetime = remember ? REMEMBER_SECONDS : SHORT_SECONDS;
  const token = await encode(
    { id: user.id, name: user.name, email: user.email, exp: Math.floor(Date.now() / 1000) + lifetime },
    secret,
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Without maxAge the cookie is gone when the browser closes.
    ...(remember ? { maxAge: lifetime } : {}),
  });
  return true;
}

export async function readSession(): Promise<SessionUser | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await decode(token, secret);
  return payload && { id: payload.id, name: payload.name, email: payload.email };
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
