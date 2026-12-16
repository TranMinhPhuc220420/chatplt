import { connection } from "next/server";
import { readSession } from "@/lib/auth/session";
import { storeKind } from "@/lib/auth/users";

/**
 * The signed-in user, for prerendered pages (chat, sign-in) that can't read
 * the cookie themselves, and whether accounts are the in-memory demo kind.
 */
export async function GET() {
  // Per request, always: env and cookies are runtime data, never baked into the build.
  await connection();
  const user = await readSession();
  return Response.json(
    { user: user && { name: user.name, email: user.email }, demo: storeKind() === "memory" },
    { headers: { "cache-control": "private, no-store" } },
  );
}
