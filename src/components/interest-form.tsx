"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

type State = { status: "idle" | "sending" | "done" | "error"; message?: string };

export function InterestForm() {
  const [state, setState] = useState<State>({ status: "idle" });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setState({ status: "sending" });
    try {
      const response = await fetch("/api/interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (response.ok) return setState({ status: "done" });
      const data = await response.json().catch(() => null);
      setState({ status: "error", message: data?.message ?? "That did not go through. Try again in a moment." });
    } catch {
      setState({ status: "error", message: "You seem to be offline. Check your connection and try again." });
    }
  };

  if (state.status === "done") {
    return (
      <p role="status" className="font-display text-2xl leading-snug font-semibold text-yellow">
        You are on the list. We will email you when the venue and registration are announced.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <label htmlFor="interest-email" className="block text-sm font-semibold text-parchment">
        Email address
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="interest-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-describedby={state.status === "error" ? "interest-error" : undefined}
          aria-invalid={state.status === "error" || undefined}
          placeholder="name@example.com"
          className="min-h-12 w-full min-w-0 rounded-full border border-parchment/30 bg-teal-panel px-5 text-base text-parchment placeholder:text-parchment/45"
        />
        <Button type="submit" variant="highlight" disabled={state.status === "sending"} className="min-h-12 shrink-0">
          {state.status === "sending" ? "Registering" : "Register interest"}
        </Button>
      </div>
      <p id="interest-error" role="alert" className="mt-3 min-h-6 text-base text-yellow">
        {state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
