"use client";

import { Field, FieldLabel } from "@ui-sdk/react/field";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { GlassActionButton } from "@/components/liquid-glass/glass-action-button";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format, formatNodes } from "@/i18n/format";
import { signIn, signUp } from "@/lib/actions/auth";
import { initialAuthState, type AuthField, type AuthMode, type AuthState } from "@/lib/auth/schema";
import { cn } from "@/lib/cn";
import { PasswordMeter } from "./PasswordMeter";

type AuthDict = Dictionary["auth"];

// The site's mesh colours, from the back of the band's wake to its front.
const SWEEP_COLORS = ["#2a1f8f", "#5b5bff", "#ff3d7f", "#ffe3a3"] as const;

/** Resolves once the URL is `path` (or after `timeout`), so the sweep reveals the new page. */
function arrivedAt(path: string, timeout = 3000): Promise<void> {
  return new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      if (window.location.pathname === path || performance.now() - started > timeout) resolve();
      else requestAnimationFrame(check);
    };
    check();
  });
}

class AuthRejected extends Error {}

interface AuthFormProps {
  mode: AuthMode;
  lang: Locale;
  dict: AuthDict;
  /** Shown under the button while accounts live in memory only. */
  demo: boolean;
}

/**
 * One form for both modes. With JS the button calls the Server Action itself,
 * so it can hold its pending state and turn the page behind a sweep of colour
 * on success; before JS loads it is a plain form post (useActionState).
 */
export function AuthForm({ mode, lang, dict, demo }: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const copy = isSignUp ? dict.signUp : dict.signIn;
  const action = isSignUp ? signUp : signIn;
  const [formState, formAction] = useActionState(action, initialAuthState);
  // Results of calls made by the button replace the form post's.
  const [clientState, setClientState] = useState<AuthState | null>(null);
  const state = clientState ?? formState;
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const id = useId();
  const home = `/${lang}/chat`;
  // Read by the sweep after the result lands, so a ref, not render state.
  const redirectTo = useRef(home);

  // The page the sweep reveals: fetched ahead, so it is there when the band arrives.
  useEffect(() => {
    router.prefetch(home);
  }, [router, home]);

  const errorFor = (field: AuthField) => {
    const code = state.fieldErrors?.[field];
    return code ? dict.errors[code] : undefined;
  };

  const submit = async () => {
    const form = formRef.current;
    if (!form) throw new AuthRejected();
    const data = new FormData(form);
    data.set("_client", "1");
    const result = await action(initialAuthState, data);
    setClientState(result);
    if (result.status !== "success") throw new AuthRejected();
    redirectTo.current = result.redirectTo ?? home;
  };

  const focusFirstError = () => {
    // After React has rendered the errors.
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    });
  };

  const formError = state.formError ? dict.errors[state.formError] : null;

  return (
    <form
      ref={formRef}
      action={formAction}
      // Hydrated: the button runs the action (Enter in a field clicks it too).
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="grid gap-5"
    >
      <input type="hidden" name="lang" value={lang} />

      {isSignUp && (
        <TextField
          name="name"
          label={dict.fields.name}
          error={errorFor("name")}
          clearLabel={format(dict.fields.clear, { field: dict.fields.name })}
          type="text"
          autoComplete="name"
          defaultValue={state.values?.name}
          maxLength={80}
          required
        />
      )}

      <TextField
        name="email"
        label={dict.fields.email}
        error={errorFor("email")}
        clearLabel={format(dict.fields.clear, { field: dict.fields.email })}
        type="email"
        inputMode="email"
        autoComplete={isSignUp ? "email" : "username"}
        defaultValue={state.values?.email}
        spellCheck={false}
        autoCapitalize="none"
        required
      />

      <TextField
        name="password"
        label={isSignUp ? dict.fields.newPassword : dict.fields.password}
        error={errorFor("password")}
        type={showPassword ? "text" : "password"}
        autoComplete={isSignUp ? "new-password" : "current-password"}
        clearable={false}
        maxLength={128}
        required
        onChange={(event) => setPassword(event.currentTarget.value)}
        describedBy={isSignUp ? `${id}-meter` : undefined}
        aside={
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            // A toggle button: a fixed name and aria-pressed, so the state is announced once.
            aria-pressed={showPassword}
            aria-label={dict.password.showLabel}
            // Negative margin: a 32px target without pushing the field down.
            className="-my-1.5 min-h-8 rounded-full px-3 text-fine font-semibold opacity-80 transition hover:bg-current/10 hover:opacity-100"
          >
            {showPassword ? dict.password.hide : dict.password.show}
          </button>
        }
      >
        {isSignUp && <PasswordMeter id={`${id}-meter`} password={password} dict={dict.password} />}
      </TextField>

      {isSignUp ? (
        <CheckField
          name="terms"
          error={errorFor("terms")}
          label={formatNodes(dict.fields.terms, {
            // New tab, so the half-filled form survives a look at the documents.
            terms: <LegalLink href={`/${lang}/terms`} label={dict.fields.termsLink} newTab={dict.fields.opensInNewTab} />,
            privacy: (
              <LegalLink href={`/${lang}/privacy`} label={dict.fields.privacyLink} newTab={dict.fields.opensInNewTab} />
            ),
          })}
        />
      ) : (
        <CheckField name="remember" label={dict.fields.remember} defaultChecked />
      )}

      {isSignUp && (
        // Honeypot: hidden from people and assistive tech, bots fill it in.
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}

      <div aria-live="polite" className={cn("text-[14px] text-danger", !formError && "sr-only")}>
        {formError}
      </div>

      <GlassActionButton
        type="submit"
        size="lg"
        material="tinted"
        className="w-full justify-between bg-accent text-white"
        pendingLabel={copy.pending}
        successLabel={copy.success}
        errorLabel={dict.tryAgain}
        onAction={submit}
        onActionError={focusFirstError}
        sweep={{
          colors: SWEEP_COLORS,
          change: () => {
            const to = redirectTo.current;
            router.push(to);
            return arrivedAt(to);
          },
        }}
      >
        {copy.submit}
      </GlassActionButton>

      {demo && <p className="text-center text-fine opacity-60">{dict.demo}</p>}
    </form>
  );
}

type TextFieldProps = {
  name: AuthField;
  label: string;
  error?: string;
  /** Beside the label, e.g. the show-password toggle. */
  aside?: ReactNode;
  describedBy?: string;
  children?: ReactNode;
} & Omit<ComponentProps<typeof GlassInput>, "name" | "size" | "className">;

function TextField({ name, label, error, aside, describedBy, children, ...input }: TextFieldProps) {
  const errorId = useId();
  return (
    <Field name={name} invalid={!!error} className="grid">
      <div className="mb-2 flex items-center justify-between">
        <FieldLabel className="text-[14px] font-semibold opacity-80">{label}</FieldLabel>
        {aside}
      </div>
      <GlassInput
        {...input}
        name={name}
        size="lg"
        className="w-full"
        aria-invalid={error ? true : undefined}
        aria-describedby={[error && errorId, describedBy].filter(Boolean).join(" ") || undefined}
      />
      {error && (
        <p id={errorId} className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
      {children}
    </Field>
  );
}

function CheckField({
  name,
  label,
  error,
  defaultChecked,
}: {
  name: AuthField | "remember";
  label: ReactNode;
  error?: string;
  defaultChecked?: boolean;
}) {
  const inputId = useId();
  const errorId = useId();
  return (
    <div>
      <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3 text-[14px]">
        <input
          id={inputId}
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded accent-accent"
        />
        <span className="opacity-85">{label}</span>
      </label>
      {error && (
        <p id={errorId} className="mt-2 text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function LegalLink({ href, label, newTab }: { href: string; label: string; newTab: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="font-semibold underline underline-offset-2 hover:opacity-80"
      onClick={(event) => event.stopPropagation()}
    >
      {label}
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}
