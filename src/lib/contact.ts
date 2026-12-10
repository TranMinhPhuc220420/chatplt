import { z } from "zod";

/** Error codes double as dictionary keys (dict.contact.errors[code]). */
export type ContactErrorCode =
  | "name_required"
  | "email_invalid"
  | "message_too_short"
  | "message_too_long"
  | "rate_limited"
  | "not_configured"
  | "send_failed";

export type ContactField = "name" | "email" | "message";

export interface ContactState {
  status: "idle" | "success" | "error";
  fieldErrors?: Partial<Record<ContactField, ContactErrorCode>>;
  formError?: ContactErrorCode;
  /** Echoed back on error, because React resets the form after an action. */
  values?: Record<ContactField, string>;
}

export const initialContactState: ContactState = { status: "idle" };

export const contactSchema = z.object({
  name: z.string().trim().min(1, "name_required").max(100, "name_required"),
  email: z.email({ error: "email_invalid" }),
  message: z.string().trim().min(20, "message_too_short").max(5000, "message_too_long"),
});

export type ContactInput = z.infer<typeof contactSchema>;
