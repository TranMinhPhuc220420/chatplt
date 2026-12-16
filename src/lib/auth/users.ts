import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

/**
 * Where accounts live: D1 on Cloudflare (`d1Store`), memory in development and
 * demos (`memoryStore`). Another database (Cloud SQL, Firestore, Supabase…) is
 * one more implementation of this interface.
 */
export interface UserStore {
  findByEmail(email: string): Promise<User | null>;
  /** `null` when the email is already registered. */
  create(input: Omit<User, "id" | "createdAt">): Promise<User | null>;
}

// One map per server instance. Kept on globalThis so `next dev` reloads keep it.
const globalUsers = globalThis as unknown as { __authUsers?: Map<string, User> };
const users = (globalUsers.__authUsers ??= new Map<string, User>());
const MAX_USERS = 10_000;

/**
 * Demo store: accounts live in this instance's memory and vanish on restart.
 * Fine for development, previews and tests; not for real users.
 */
const memoryStore: UserStore = {
  async findByEmail(email) {
    return users.get(email) ?? null;
  },
  async create(input) {
    if (users.has(input.email)) return null;
    // Bound memory on a public demo: forget the oldest accounts first.
    if (users.size >= MAX_USERS) users.delete(users.keys().next().value!);
    const user: User = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
    users.set(user.email, user);
    return user;
  },
};

/** The slice of Cloudflare's `D1Database` this file uses (no global Workers types). */
interface D1 {
  prepare(sql: string): {
    bind(...values: unknown[]): { first<T>(): Promise<T | null> };
  };
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: number;
}

const fromRow = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  createdAt: row.created_at,
});

const COLUMNS = "id, name, email, password_hash, created_at";

/** Accounts in Cloudflare D1 (schema: migrations/0001_users.sql). Emails arrive lowercased. */
function d1Store(db: D1): UserStore {
  return {
    async findByEmail(email) {
      const row = await db.prepare(`SELECT ${COLUMNS} FROM users WHERE email = ?`).bind(email).first<UserRow>();
      return row && fromRow(row);
    },
    async create(input) {
      // One statement, so two sign-ups racing for an email can't both win:
      // the UNIQUE index turns the loser into "no row returned".
      const row = await db
        .prepare(
          `INSERT INTO users (${COLUMNS}) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (email) DO NOTHING RETURNING ${COLUMNS}`,
        )
        .bind(crypto.randomUUID(), input.name, input.email, input.passwordHash, Date.now())
        .first<UserRow>();
      return row && fromRow(row);
    },
  };
}

/**
 * The `AUTH_DB` binding when running on Workers (production: chatplt-users;
 * previews: chatplt-users-preview, see wrangler.jsonc). Elsewhere (`next dev`,
 * the standalone server, Docker) there is no Cloudflare context: `undefined`.
 */
function authDb(): D1 | undefined {
  try {
    return (getCloudflareContext().env as { AUTH_DB?: D1 }).AUTH_DB;
  } catch {
    return undefined;
  }
}

export type StoreKind = "d1" | "memory";

/**
 * Which store serves this request: D1 whenever it is bound; otherwise memory in
 * development, or in production when AUTH_DEMO=1 opts in to it; else none.
 * Read per request: env is runtime data.
 */
export function storeKind(): StoreKind | null {
  if (authDb()) return "d1";
  if (process.env.NODE_ENV !== "production" || process.env.AUTH_DEMO === "1") return "memory";
  return null;
}

/** The configured store, or `null` when none is. */
export function userStore(): UserStore | null {
  const db = authDb();
  if (db) return d1Store(db);
  return storeKind() === "memory" ? memoryStore : null;
}
