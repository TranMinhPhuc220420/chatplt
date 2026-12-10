"use client";

import { useActionState, useId } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { sendContactMessage } from "@/lib/actions/contact";
import { cn } from "@/lib/cn";
import { initialContactState, type ContactField } from "@/lib/contact";

const fieldClass =
  "w-full rounded-[14px] border border-hairline bg-field px-4 py-3 text-body text-ink placeholder:text-ink-tertiary transition outline-none focus:border-accent focus:ring-4 focus:ring-accent/20 aria-[invalid=true]:border-danger";

export function ContactForm({ dict }: { dict: Dictionary["contact"] }) {
  const [state, formAction, pending] = useActionState(sendContactMessage, initialContactState);
  const id = useId();

  if (state.status === "success") {
    return (
      <p role="status" className="mx-auto max-w-[560px] rounded-[20px] bg-field p-8 text-lede text-ink">
        {dict.success}
      </p>
    );
  }

  const errorFor = (field: ContactField) => {
    const code = state.fieldErrors?.[field];
    return code ? dict.errors[code] : undefined;
  };

  const field = (name: ContactField) => {
    const error = errorFor(name);
    return {
      id: `${id}-${name}`,
      name,
      defaultValue: state.values?.[name],
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? `${id}-${name}-error` : undefined,
      className: fieldClass,
    } as const;
  };

  const errorText = (name: ContactField) => {
    const error = errorFor(name);
    return error ? (
      <p id={`${id}-${name}-error`} className="mt-2 text-fine text-danger">
        {error}
      </p>
    ) : null;
  };

  return (
    <form action={formAction} noValidate className="mx-auto grid max-w-[560px] gap-4 text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-name`} className="mb-2 block text-fine font-semibold text-ink-secondary">
            {dict.fields.name}
          </label>
          <input {...field("name")} type="text" autoComplete="name" required maxLength={100} />
          {errorText("name")}
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="mb-2 block text-fine font-semibold text-ink-secondary">
            {dict.fields.email}
          </label>
          <input {...field("email")} type="email" autoComplete="email" required />
          {errorText("email")}
        </div>
      </div>
      <div>
        <label htmlFor={`${id}-message`} className="mb-2 block text-fine font-semibold text-ink-secondary">
          {dict.fields.message}
        </label>
        <textarea
          {...field("message")}
          rows={6}
          required
          maxLength={5000}
          placeholder={dict.fields.messagePlaceholder}
          className={cn(fieldClass, "resize-y")}
        />
        {errorText("message")}
      </div>

      {/* Honeypot: hidden from people and assistive tech, bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div aria-live="polite" className="min-h-6 text-center text-fine text-danger">
        {state.formError ? dict.errors[state.formError] : null}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mx-auto rounded-full bg-accent px-8 py-4 text-[17px] font-medium text-white transition-colors duration-300 ease-apple hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? dict.sending : dict.submit}
      </button>
    </form>
  );
}
