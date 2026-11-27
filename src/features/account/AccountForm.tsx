"use client";

import { useActionState, useState } from "react";
import { signIn, signUp } from "@/server/auth/actions";
import { Button } from "@/ui/Button";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { Field } from "@/ui/Field";
import { TextInput } from "@/ui/TextInput";
import { checkSignIn, checkSignUp, type AccountErrors } from "./check-account";

const modes = {
  "sign-in": {
    action: signIn,
    check: checkSignIn,
    submit: "Sign in",
    fields: [
      { name: "email", label: "Email address", type: "email", autoComplete: "email" },
      { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
    ],
  },
  "sign-up": {
    action: signUp,
    check: checkSignUp,
    submit: "Create account",
    fields: [
      { name: "displayName", label: "Your name", type: "text", autoComplete: "name" },
      { name: "email", label: "Email address", type: "email", autoComplete: "email" },
      { name: "password", label: "Password", type: "password", autoComplete: "new-password", help: "Use at least 10 characters." },
    ],
  },
} as const;

type Props = { mode: keyof typeof modes; next: string };

export function AccountForm({ mode, next }: Props) {
  const { action, check, submit, fields } = modes[mode];
  const [state, formAction, pending] = useActionState(action, null);
  const [values, setValues] = useState({ email: "", displayName: "", password: "" });
  const [errors, setErrors] = useState<AccountErrors>({});
  const [attempt, setAttempt] = useState({ count: 0, sent: false });

  // The server's message names no field, so it sits on the email address.
  const shown: AccountErrors = attempt.sent && state && !pending ? { email: state.error } : errors;
  const summary = fields.flatMap((field) => {
    const message = shown[field.name];
    return message ? [{ id: field.name, message }] : [];
  });

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const found = check(values);
        const sent = Object.keys(found).length === 0;
        setErrors(found);
        setAttempt((current) => ({ count: current.count + 1, sent }));
        if (!sent) event.preventDefault();
      }}
      className="space-y-6"
    >
      {summary.length > 0 && !pending && <ErrorSummary key={attempt.count} errors={summary} />}
      <input type="hidden" name="next" value={next} />
      {fields.map((field) => (
        <Field
          key={field.name}
          id={field.name}
          label={field.label}
          requirement="required"
          help={"help" in field ? field.help : undefined}
          error={shown[field.name]}
        >
          {(control) => (
            <TextInput
              {...control}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              spellCheck={false}
              value={values[field.name]}
              onChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}
            />
          )}
        </Field>
      ))}
      <Button type="submit" disabled={pending}>
        {submit}
      </Button>
    </form>
  );
}
