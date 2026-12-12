import "server-only";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

/**
 * Where accounts live. Swap `memoryStore` for a real database (Cloud SQL,
 * Firestore, D1, Supabase…) by implementing this interface.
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

/**
 * The configured store, or `null` when none is. The memory store is used in
 * development, and in production only when AUTH_DEMO=1 opts in to it.
 */
export function userStore(): UserStore | null {
  return usesDemoStore() ? memoryStore : null;
}

/** Whether accounts live in memory (development, or AUTH_DEMO=1), read per request. */
export function usesDemoStore(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.AUTH_DEMO === "1";
}
