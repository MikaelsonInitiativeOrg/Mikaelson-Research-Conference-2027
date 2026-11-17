"use client";

import { useActionState } from "react";
import { requestLink } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { control } from "@/components/admin/control";

type State = { error?: string; sent?: string } | null;

export function SignInForm() {
  const [state, action, pending] = useActionState<State, FormData>(requestLink, null);

  if (state?.sent) {
    return (
      <div className="mt-4" role="status">
        <p className="text-base text-ink">
          If <strong className="break-words">{state.sent}</strong> can sign in, a link is on its way. It works once and expires in 15 minutes.
        </p>
        <p className="mt-3 text-[0.95rem] text-ink-muted">Nothing after a few minutes? Check spam, then make sure the address is on the admin list.</p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-5">
      <p className="text-base text-ink-muted">Enter your email and we will send you a link to sign in. No password needed.</p>
      <label htmlFor="email" className="mt-5 block text-[0.95rem] font-semibold text-teal">Email</label>
      <input
        id="email" name="email" type="email" autoComplete="email" required
        aria-invalid={state?.error ? true : undefined}
        aria-describedby={state?.error ? "email-error" : undefined}
        className={`mt-2 ${control}`}
      />
      {state?.error && <p id="email-error" className="mt-1.5 text-[0.95rem] text-[#a3261b]">{state.error}</p>}
      <Button variant="highlight" className="mt-5 w-full" disabled={pending}>
        {pending ? "Sending the link…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}
