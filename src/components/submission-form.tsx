"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { WovenBand } from "@/components/pattern";
import { EnvelopeSend, useEnvelopeSend } from "@/components/ui/envelope-send";
import { Select } from "@/components/ui/select";
import { BIO_WORD_LIMIT, CAPACITIES, CONFERENCE, FORMATS, TRACKS } from "@/lib/content";

type Errors = Record<string, string>;

const control =
  "mt-2 min-h-12 w-full min-w-0 rounded-2xl border border-teal/25 bg-paper px-4 text-base text-ink placeholder:text-ink-muted/60 aria-[invalid]:border-[#a3261b]";

const legend = "font-display text-[1.625rem] leading-tight font-bold text-teal";

// A radio drawn as a pill or card: the input is hidden and the label carries the state.
const choice =
  "inline-flex cursor-pointer items-center border border-teal/25 bg-paper text-teal transition-colors duration-150 hover:border-teal " +
  "has-[:checked]:border-teal has-[:checked]:bg-teal has-[:checked]:text-parchment has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-lagoon";

const countWords = (value: string) => (value.trim() ? value.trim().split(/\s+/).length : 0);

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[0.95rem] font-semibold text-teal">
        {label}
        {hint && <span className="ml-2 font-normal text-ink-muted">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[0.95rem] text-[#a3261b]">
          {error}
        </p>
      )}
    </div>
  );
}

function Choices({ name, label, error, children }: { name: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-labelledby={`${name}-label`} aria-describedby={error ? `${name}-error` : undefined}>
      <p id={`${name}-label`} className="text-[0.95rem] font-semibold text-teal">
        {label}
      </p>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-2 text-[0.95rem] text-[#a3261b]">
          {error}
        </p>
      )}
    </div>
  );
}

export function SubmissionForm({ initialCapacity, initialTrack }: { initialCapacity: string; initialTrack: string }) {
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [reference, setReference] = useState("");
  const [words, setWords] = useState(0);
  const { status, run } = useEnvelopeSend();
  const limit = CONFERENCE.abstractWordLimit;

  const invalid = (name: string) => ({
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    const found: Errors = {};
    if (!data.name?.trim()) found.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email?.trim() ?? "")) found.email = "Enter an email address we can reply to, like name@example.com.";
    if (!data.capacity) found.capacity = "Choose the capacity you are submitting in.";
    if (!data.country?.trim()) found.country = "Enter your country of residence, or the country your research is about.";
    if (countWords(data.bio ?? "") > BIO_WORD_LIMIT) found.bio = `Shorten your biography to ${BIO_WORD_LIMIT} words. It is ${countWords(data.bio ?? "")} now.`;
    if (!data.track) found.track = "Choose the track closest to your work.";
    if (!data.format) found.format = "Choose how you would like to present.";
    if (!data.title?.trim()) found.title = "Give your work a title.";
    const count = countWords(data.abstract ?? "");
    if (count < 30) found.abstract = "Write at least 30 words so reviewers can assess it.";
    if (count > limit) found.abstract = `Shorten your abstract to ${limit} words. It is ${count} now.`;

    setErrors(found);
    setFormError("");
    const first = Object.keys(found)[0];
    if (first) {
      // A radio group comes back as a list; focus its first radio.
      const target = form.elements.namedItem(first);
      (target instanceof RadioNodeList ? (target[0] as HTMLElement) : (target as HTMLElement | null))?.focus();
      return;
    }

    let received = "";
    const ok = await run(async () => {
      try {
        const response = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const result = await response.json().catch(() => null);
        if (response.ok && result?.reference) {
          received = result.reference;
          return true;
        }
        if (result?.errors) setErrors(result.errors);
        setFormError(result?.message ?? "Your abstract was not sent. Try again in a moment.");
        return false;
      } catch {
        setFormError("You seem to be offline. Your abstract was not sent. Check your connection and send it again.");
        return false;
      }
    });
    if (ok) setReference(received);
  };

  if (reference) {
    return (
      <div ref={(el) => el?.focus()} tabIndex={-1} className="rounded-[2rem] bg-teal p-8 text-parchment outline-none sm:p-12">
        <h2 className="font-display text-[2.25rem] leading-tight font-bold">Abstract sent</h2>
        <p className="mt-3 max-w-md text-[1.0625rem] leading-relaxed text-parchment/85">
          Keep this reference. Quote it if you write to us about your submission. A copy is on its way to your email.
        </p>
        <p className="mt-6 inline-block bg-yellow px-4 pt-2 pb-1 font-display text-[1.75rem] font-bold tracking-wide text-teal">{reference}</p>
        <p className="mt-6 max-w-md text-base leading-relaxed text-parchment/85">
          Reviewers read it next, and the decision comes to you by email.
        </p>
        <Link href="/" className={buttonClass("outlineDark", "mt-8")}>
          Back to the conference
        </Link>
      </div>
    );
  }

  const sending = status !== "idle";

  return (
    <form onSubmit={onSubmit} noValidate className="overflow-hidden rounded-[2rem] bg-paper">
      <WovenBand size={20} />
      <div className="grid gap-10 p-6 sm:p-10">
        <section aria-labelledby="about-you" className="grid gap-6">
          <h2 id="about-you" className={legend}>About you</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="name" label="Full name" error={errors.name}>
              <input id="name" name="name" autoComplete="name" className={control} {...invalid("name")} />
            </Field>
            <Field id="email" label="Email address" error={errors.email}>
              <input id="email" name="email" type="email" autoComplete="email" className={control} {...invalid("email")} />
            </Field>
          </div>

          <Choices name="capacity" label="Submitting as" error={errors.capacity}>
            <div className="mt-3 flex flex-wrap gap-2">
              {CAPACITIES.map((c) => (
                <label key={c.id} className={`${choice} min-h-11 rounded-full px-4 text-[0.95rem] font-semibold`}>
                  <input type="radio" name="capacity" value={c.id} defaultChecked={c.id === initialCapacity} className="sr-only" />
                  {c.label}
                </label>
              ))}
            </div>
            <p className="mt-2.5 text-[0.95rem] leading-relaxed text-ink-muted">
              Choose what describes your actual work. You do not need an academic post. This helps us understand who is submitting; it does not decide whether your work is accepted.
            </p>
          </Choices>

          <Field id="organisation" label="Institution or organisation" hint="Where applicable">
            <input id="organisation" name="organisation" autoComplete="organization" className={control} />
          </Field>

          <Field id="country" label="Country of residence or research context" error={errors.country}>
            <input id="country" name="country" autoComplete="country-name" className={control} {...invalid("country")} />
          </Field>
        </section>

        <section aria-labelledby="your-work" className="grid gap-6 border-t border-teal/15 pt-10">
          <h2 id="your-work" className={legend}>Your work</h2>
          <Field id="track" label="Track" error={errors.track}>
            <Select id="track" name="track" defaultValue={initialTrack} {...invalid("track")}>
              <option value="" disabled>Choose a track</option>
              {TRACKS.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </Select>
          </Field>

          <Choices name="format" label="Way to present" error={errors.format}>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {FORMATS.map((f) => (
                <label key={f.id} className={`${choice} flex-col items-start rounded-2xl px-4 py-3`}>
                  <input type="radio" name="format" value={f.id} className="sr-only" />
                  <span className="text-[0.95rem] font-semibold">{f.title}</span>
                  <span className="mt-0.5 text-sm leading-snug opacity-75">{f.body}</span>
                </label>
              ))}
            </div>
          </Choices>

          <Field id="title" label="Title of your work" error={errors.title}>
            <input id="title" name="title" className={control} {...invalid("title")} />
          </Field>

          <Field id="abstract" label="Abstract" error={errors.abstract}>
            <textarea
              id="abstract"
              name="abstract"
              rows={9}
              onChange={(event) => setWords(countWords(event.target.value))}
              className={`${control} py-3 leading-relaxed`}
              {...invalid("abstract")}
            />
            <p className={`mt-1.5 text-[0.95rem] ${words > limit ? "font-semibold text-[#a3261b]" : "text-ink-muted"}`}>
              {words} of {limit} words
            </p>
          </Field>

          <Field id="keywords" label="Keywords" hint="Recommended. Up to six, separated by commas">
            <input id="keywords" name="keywords" className={control} placeholder="For example: oral history, archives, Lagos" />
          </Field>

          <Field id="coauthors" label="Co-authors or collaborators" hint="Where applicable. Name and organisation, one per line">
            <textarea id="coauthors" name="coauthors" rows={3} className={`${control} py-3 leading-relaxed`} />
          </Field>

          <Field id="bio" label="Short biography" hint={`Recommended. Up to ${BIO_WORD_LIMIT} words about your work`} error={errors.bio}>
            <textarea id="bio" name="bio" rows={4} className={`${control} py-3 leading-relaxed`} {...invalid("bio")} />
          </Field>
        </section>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <EnvelopeSend status={status}>
            <Button type="submit" variant="highlight" disabled={sending} className="min-h-13 px-8 text-base">
              {sending ? "Sending abstract" : "Send abstract"}
            </Button>
          </EnvelopeSend>
          <p role="alert" className="min-w-0 flex-1 basis-64 text-base text-[#a3261b]">
            {formError}
          </p>
        </div>
      </div>
    </form>
  );
}
