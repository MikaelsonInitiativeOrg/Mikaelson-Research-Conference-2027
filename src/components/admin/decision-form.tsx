"use client";

import { startTransition, useActionState, useState } from "react";
import { setDecision, setVolunteerStatus } from "@/app/admin/actions";
import { CheckIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";

type State = { error?: string; saved?: string } | null;
const DOTS: Record<string, string> = { received: "bg-[#a1a1aa]", under_review: "bg-[#2e90fa]", accepted: "bg-[#12b76a]", declined: "bg-[#f04438]" };

/**
 * Choose a decision, then save. For papers, accepting or declining emails the author and the button
 * says so; for volunteers nothing is emailed.
 */
export function DecisionForm({ reference, status, statuses, kind = "paper" }: { reference: string; status: string; statuses: readonly { id: string; label: string }[]; kind?: "paper" | "volunteer" }) {
  const [choice, setChoice] = useState(status);
  const [state, action, pending] = useActionState<State, FormData>(kind === "paper" ? setDecision : setVolunteerStatus, null);
  const changed = choice !== status;
  const emails = kind === "paper" && changed && (choice === "accepted" || choice === "declined");

  return (
    // Submitted by hand rather than through the form's action, so React does not reset the
    // radios to their first-render values after saving.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="rounded-lg border border-ws-line bg-ws-panel shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <input type="hidden" name="reference" value={reference} />
      <fieldset className="p-2">
        <legend className="px-2 pt-2 pb-1.5 text-sm font-semibold text-ws-text">Decision</legend>
        {statuses.map((s) => (
          <label
            key={s.id}
            className="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-sm text-ws-text transition-colors duration-100 hover:bg-ws-subtle has-[:checked]:bg-ws-subtle has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ws-accent"
          >
            <input type="radio" name="status" value={s.id} checked={choice === s.id} onChange={() => setChoice(s.id)} className="sr-only" />
            <span className={`size-2 rounded-full ${DOTS[s.id]}`} aria-hidden="true" />
            <span className="flex-1">{s.label}</span>
            {s.id === status && <span className="text-xs text-ws-muted">Current</span>}
            {choice === s.id && s.id !== status && <CheckIcon className="size-4 text-ws-accent" />}
          </label>
        ))}
      </fieldset>

      <div className="border-t border-ws-line p-4">
        <p className="text-xs leading-relaxed text-ws-muted">
          {kind === "volunteer"
            ? "Saving does not email the applicant. Write to them yourself."
            : emails ? `Saving will email the author that their abstract is ${choice}.` : "Accepting or declining emails the author."}
        </p>
        <button className={btn("primary", "mt-3 w-full")} disabled={!changed || pending}>
          {pending ? "Saving…" : emails ? "Save and email author" : "Save decision"}
        </button>
        {(state?.saved || state?.error) && (
          <p role="status" className={`mt-2.5 text-xs ${state.error ? "text-[#b42318]" : "text-[#067647]"}`}>{state.saved ?? state.error}</p>
        )}
      </div>
    </form>
  );
}
