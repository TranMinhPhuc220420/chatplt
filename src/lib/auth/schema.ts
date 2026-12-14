import { z } from "zod";

/** Error codes double as dictionary keys (dict.auth.errors[code]). */
export type AuthErrorCode =
  | "name_required"
  | "email_invalid"
  | "password_required"
  | "password_too_short"
  | "password_too_long"
  | "password_weak"
  | "terms_required"
  | "email_taken"
  | "invalid_credentials"
  | "rate_limited"
  | "not_configured"
  | "failed";

export type AuthMode = "sign-in" | "sign-up";
export type AuthField = "name" | "email" | "password" | "terms";

export interface AuthState {
  status: "idle" | "success" | "error";
  fieldErrors?: Partial<Record<AuthField, AuthErrorCode>>;
  formError?: AuthErrorCode;
  /** Echoed back on error (never the password), because React resets the form after an action. */
  values?: { name?: string; email?: string };
  /** Where to go once signed in. */
  redirectTo?: string;
}

export const initialAuthState: AuthState = { status: "idle" };

export const PASSWORD_MIN = 8;
// Hashing cost grows with length: cap it so a megabyte "password" can't tie up the server.
export const PASSWORD_MAX = 128;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "email_invalid" }).max(254, "email_invalid"));

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "password_required").max(PASSWORD_MAX, "password_too_long"),
  remember: z.boolean(),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "name_required").max(80, "name_required"),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, "password_too_short")
    .max(PASSWORD_MAX, "password_too_long")
    .refine((p) => /\p{L}/u.test(p) && /\p{N}/u.test(p), "password_weak"),
  terms: z.literal(true, { error: "terms_required" }),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** The rules the sign-up form lists live, in the order it lists them. */
export const passwordRules = {
  length: (p: string) => p.length >= PASSWORD_MIN,
  letterAndNumber: (p: string) => /\p{L}/u.test(p) && /\p{N}/u.test(p),
  mixed: (p: string) => /\p{Lu}/u.test(p) && /\p{Ll}/u.test(p),
  symbol: (p: string) => /[^\p{L}\p{N}\s]/u.test(p),
} as const;

export type PasswordRule = keyof typeof passwordRules;

/**
 * 0 (empty) to 4 (strong). A rough guide for the meter only: the server
 * enforces `signUpSchema`, never this score.
 */
export function passwordScore(p: string): 0 | 1 | 2 | 3 | 4 {
  if (!p) return 0;
  if (!passwordRules.length(p) || !passwordRules.letterAndNumber(p)) return 1;
  let score = 2;
  if (passwordRules.mixed(p)) score++;
  if (passwordRules.symbol(p) || p.length >= 14) score++;
  return Math.min(score, 4) as 2 | 3 | 4;
}
