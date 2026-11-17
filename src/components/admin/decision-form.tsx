"use client";

import { useActionState, useState } from "react";
import { setDecision } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";

type State = { error?: string; saved?: string } | null;
const EMAILS = ["accepted", "declined"];

/** Choose a decision, then save. The button says when saving will also email the author. */
export function DecisionForm({ reference, status, statuses }: { reference: string; status: string; statuses: readonly { id: string; label: string }[] }) {
  const [choice, setChoice] = useState(status);
  const [state, action, pending] = useActionState<State, FormData>(setDecision, null);
  const changed = choice !== status;
  const emails = changed && EMAILS.includes(choice);

  return (
    <form action={action} className="rounded-2xl border border-teal/15 bg-paper p-5">
      <input type="hidden" name="reference" value={reference} />
      <fieldset>
        <legend className="font-display text-[1.375rem] font-bold text-teal">Decision</legend>
        <div className="mt-3 grid gap-2">
          {statuses.map((s) => (
            <label
              key={s.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-teal/20 px-3.5 text-[0.95rem] font-semibold text-teal transition-colors duration-150 hover:border-teal has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-parchment has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lagoon"
            >
              <input type="radio" name="status" value={s.id} checked={choice === s.id} onChange={() => setChoice(s.id)} className="sr-only" />
              {s.label}
              {s.id === status && <span className="ml-auto text-sm font-normal opacity-75">Current</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mt-4 text-[0.95rem] text-ink-muted">
        {emails
          ? `Saving emails the author that their abstract is ${choice}.`
          : "Accepting or declining emails the author. Received and under review do not."}
      </p>
      <Button variant={emails ? "highlight" : "primary"} className="mt-4 w-full" disabled={!changed || pending}>
        {pending ? "Saving…" : emails ? "Save and email the author" : "Save decision"}
      </Button>
      <p role="status" className="mt-3 text-[0.95rem]">
        {state?.saved && <span className="text-[#1d5a26]">{state.saved}</span>}
        {state?.error && <span className="text-[#a3261b]">{state.error}</span>}
      </p>
    </form>
  );
}
