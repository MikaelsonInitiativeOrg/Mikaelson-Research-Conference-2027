"use client";

import { useActionState } from "react";
import { requestLink } from "@/app/admin/actions";
import { btn, control } from "@/components/admin/styles";

type State = { error?: string; sent?: string } | null;

export function SignInForm() {
  const [state, action, pending] = useActionState<State, FormData>(requestLink, null);

  if (state?.sent) {
    return (
      <div className="mt-2" role="status">
        <p className="text-sm text-ws-text">
          If <span className="font-medium break-words">{state.sent}</span> can sign in, a link is on its way. It works once and expires in 15 minutes.
        </p>
        <p className="mt-3 text-sm text-ws-muted">Nothing after a few minutes? Check spam, then make sure the address is on the admin list.</p>
      </div>
    );
  }

  return (
    <form action={action}>
      <p className="mt-1 text-sm text-ws-muted">We will email you a link to sign in. No password needed.</p>
      <label htmlFor="email" className="mt-5 block text-sm font-medium text-ws-text">Email</label>
      <input
        id="email" name="email" type="email" autoComplete="email" required
        aria-invalid={state?.error ? true : undefined}
        aria-describedby={state?.error ? "email-error" : undefined}
        className={`mt-1.5 ${control}`}
      />
      {state?.error && <p id="email-error" className="mt-1.5 text-sm text-ws-danger">{state.error}</p>}
      <button className={btn("primary", "mt-4 w-full")} disabled={pending}>
        {pending ? "Sending the link…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}
