"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { EnvelopeSend, useEnvelopeSend } from "@/components/ui/envelope-send";
import { CONFERENCE, VOLUNTEER_ROLES } from "@/lib/content";
import { CV_ACCEPT, MAX_CV_BYTES, MIN_LONG_ANSWER } from "@/lib/volunteers";

/**
 * The volunteer application, one question at a time, after the Institute's own "Join the team"
 * form: name, contact, area, availability, experience, motivation. Each step only moves on when
 * its answers are complete; the server checks everything again.
 */

type Step = "name" | "contact" | "role" | "availability" | "experience" | "motivation" | "done";
const QUESTION: Partial<Record<Step, string>> = { role: "Question 1 of 4", availability: "Question 2 of 4", experience: "Question 3 of 4", motivation: "Question 4 of 4" };
const BACK: Partial<Record<Step, Step>> = { contact: "name", role: "contact", availability: "role", experience: "availability", motivation: "experience" };
const FIELD_STEP: Record<string, Step> = {
  name: "name", email: "contact", phone: "contact", location: "contact", role: "role", customRole: "role",
  availability: "availability", hoursPerWeek: "availability", volunteeredBefore: "availability",
  experience: "experience", linkedin: "experience", cv: "experience", motivation: "motivation",
};
const ORDER: Step[] = ["name", "contact", "role", "availability", "experience", "motivation"];

const pill =
  "w-full min-w-0 rounded-full border border-teal/25 bg-paper px-5 py-3.5 text-base text-ink placeholder:text-ink-muted/60 " +
  "focus:border-teal focus:ring-2 focus:ring-teal/15 focus:outline-none aria-[invalid]:border-[#a3261b]";
const box = pill.replace("rounded-full", "rounded-3xl");

function Screen({ step, onBack, title, children, lead }: { step: Step; onBack?: () => void; title: ReactNode; lead?: ReactNode; children: ReactNode }) {
  return (
    <div key={step} className="rise flex flex-col items-center text-center">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Back to the previous question" className="mb-4 grid size-11 place-items-center rounded-full text-ink-muted transition-colors duration-150 hover:bg-teal/5 hover:text-teal">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        </button>
      )}
      {QUESTION[step] && <p className="mb-2 text-sm font-medium text-ink-muted">{QUESTION[step]}</p>}
      <h1 className="font-display text-[2rem] leading-[1.1] font-bold text-balance text-teal sm:text-[2.5rem]">{title}</h1>
      {lead && <div className="mt-3 text-base leading-relaxed text-ink-muted">{lead}</div>}
      <div className="mt-8 w-full text-left">{children}</div>
    </div>
  );
}

const Problem = ({ id, children }: { id: string; children?: string }) =>
  children ? <p id={id} className="mt-1.5 px-2 text-[0.95rem] text-[#a3261b]">{children}</p> : null;

export function VolunteerForm({ cvEnabled }: { cvEnabled: boolean }) {
  const [step, setStep] = useState<Step>("name");
  const [f, setF] = useState({
    name: "", email: "", phone: "", location: "", role: "", customRole: "", availability: "", hoursPerWeek: "",
    volunteeredBefore: "" as "" | "true" | "false", experience: "", linkedin: "", motivation: "",
  });
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const envelope = useEnvelopeSend();
  const cvInput = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // Each new question starts in view: the steps differ in height, so the page would otherwise stay scrolled.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [step]);

  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF((prev) => ({ ...prev, [key]: e.target.value }));
  const go = (next: Step) => (e?: FormEvent) => {
    e?.preventDefault();
    setStep(next);
  };
  const back = BACK[step] ? () => setStep(BACK[step]!) : undefined;

  const contactDone = f.email.includes("@") && f.phone.replace(/\D/g, "").length >= 7 && f.location.trim().length >= 2;
  const availabilityDone = f.availability.trim().length >= 2 && Number(f.hoursPerWeek) >= 1 && Number(f.hoursPerWeek) <= 168 && f.volunteeredBefore !== "";
  const experienceDone = f.experience.trim().length >= MIN_LONG_ANSWER && !errors.cv;
  const motivationDone = f.motivation.trim().length >= MIN_LONG_ANSWER;

  function chooseCv(file: File | null) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cv;
      return next;
    });
    setCv(null);
    if (!file) return;
    if (file.size > MAX_CV_BYTES) return setErrors((e) => ({ ...e, cv: "Your CV is larger than 4 MB. Save a smaller copy and try again." }));
    if (!/\.(pdf|docx?)$/i.test(file.name)) return setErrors((e) => ({ ...e, cv: "Your CV must be a PDF or Word document." }));
    setCv(file);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!motivationDone) return;
    setMessage("");
    setErrors({});
    setPending(true);
    const data = new FormData();
    Object.entries(f).forEach(([k, v]) => data.set(k, v));
    if (cv) data.set("cv", cv);

    let firstBad: Step | null = null;
    const sent = await envelope.run(async () => {
      try {
        const response = await fetch("/api/volunteers", { method: "POST", body: data });
        const result = await response.json().catch(() => ({}));
        if (response.ok) return true;
        setMessage(result.message ?? "Your application was not sent. Try again in a moment.");
        if (result.errors) {
          setErrors(result.errors);
          firstBad = ORDER.find((s) => Object.keys(result.errors).some((k) => FIELD_STEP[k] === s)) ?? null;
        }
        return false;
      } catch {
        setMessage("Your application was not sent. Check your connection and try again.");
        return false;
      }
    });
    setPending(false);
    if (sent) setStep("done");
    else if (firstBad) setStep(firstBad);
  }

  const err = (key: string) => (errors[key] ? { "aria-invalid": true as const, "aria-describedby": `${key}-error` } : {});
  const banner = message && step !== "done" ? <p role="alert" className="mb-4 rounded-2xl bg-[#f6e1de] px-4 py-3 text-center text-[0.95rem] text-[#8c2318]">{message}</p> : null;

  return (
    <div ref={top} className="mx-auto w-full max-w-md scroll-mt-28">
      {banner}

      {step === "name" && (
        <Screen
          step={step}
          title="Help us run the conference"
          lead={<p>Volunteering is unpaid and open to anyone who wants to help bring the {CONFERENCE.shortName} together. It takes about five minutes.</p>}
        >
          <form noValidate onSubmit={go("contact")}>
            <label htmlFor="v-name" className="sr-only">Your full name</label>
            <div className="relative">
              <input id="v-name" value={f.name} onChange={set("name")} placeholder="Your full name" autoComplete="name" className={`${pill} pr-16 text-center`} {...err("name")} />
              <button type="submit" disabled={f.name.trim().length < 2} aria-label="Continue" className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-teal text-parchment transition-[background-color,transform] duration-150 hover:bg-teal-panel active:scale-[0.97] disabled:opacity-40">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>
            <Problem id="name-error">{errors.name}</Problem>
          </form>
        </Screen>
      )}

      {step === "contact" && (
        <Screen step={step} onBack={back} title="How can we reach you?">
          <form noValidate onSubmit={go("role")} className="grid gap-4">
            <div>
              <label htmlFor="v-email" className="sr-only">Email address</label>
              <input id="v-email" type="email" value={f.email} onChange={set("email")} placeholder="Email address" autoComplete="email" className={pill} {...err("email")} />
              <Problem id="email-error">{errors.email}</Problem>
            </div>
            <div>
              <label htmlFor="v-phone" className="sr-only">Phone number</label>
              <input id="v-phone" type="tel" value={f.phone} onChange={set("phone")} placeholder="Phone number" autoComplete="tel" className={pill} {...err("phone")} />
              <Problem id="phone-error">{errors.phone}</Problem>
            </div>
            <div>
              <label htmlFor="v-location" className="sr-only">City you live in</label>
              <input id="v-location" value={f.location} onChange={set("location")} placeholder="City you live in" autoComplete="address-level2" className={pill} {...err("location")} />
              <Problem id="location-error">{errors.location}</Problem>
            </div>
            <Button type="submit" className="w-full" disabled={!contactDone}>Continue</Button>
          </form>
        </Screen>
      )}

      {step === "role" && (
        <Screen step={step} onBack={back} title="Where would you like to help?">
          <div className="grid gap-2.5" role="radiogroup" aria-label="Where would you like to help?">
            {VOLUNTEER_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={f.role === r.id}
                onClick={() => {
                  setF((prev) => ({ ...prev, role: r.id }));
                  if ((r.id as string) !== "other") setStep("availability");
                }}
                className={`w-full rounded-2xl border px-5 py-3.5 text-left transition-colors duration-150 hover:border-teal ${f.role === r.id ? "border-teal bg-teal/5" : "border-teal/15 bg-paper"}`}
              >
                <span className="block font-semibold text-teal">{r.label}</span>
                <span className="mt-0.5 block text-[0.95rem] text-ink-muted">{r.body}</span>
              </button>
            ))}
          </div>
          <Problem id="role-error">{errors.role}</Problem>
          {f.role === "other" && (
            <form noValidate onSubmit={go("availability")} className="mt-4 grid gap-4">
              <label htmlFor="v-custom" className="sr-only">What would you like to help with?</label>
              <input id="v-custom" value={f.customRole} onChange={set("customRole")} placeholder="What would you like to help with?" autoFocus className={pill} {...err("customRole")} />
              <Problem id="customRole-error">{errors.customRole}</Problem>
              <Button type="submit" className="w-full" disabled={!f.customRole.trim()}>Continue</Button>
            </form>
          )}
        </Screen>
      )}

      {step === "availability" && (
        <Screen step={step} onBack={back} title="When are you available?">
          <form noValidate onSubmit={go("experience")} className="grid gap-4">
            <div>
              <label htmlFor="v-availability" className="sr-only">When you are available</label>
              <input id="v-availability" value={f.availability} onChange={set("availability")} placeholder="For example, weekends, or the conference days only" className={pill} {...err("availability")} />
              <Problem id="availability-error">{errors.availability}</Problem>
            </div>
            <div>
              <label htmlFor="v-hours" className="sr-only">Hours you can give each week</label>
              <input id="v-hours" type="number" inputMode="numeric" min={1} max={168} value={f.hoursPerWeek} onChange={set("hoursPerWeek")} placeholder="Hours you can give each week" className={pill} {...err("hoursPerWeek")} />
              <Problem id="hoursPerWeek-error">{errors.hoursPerWeek}</Problem>
            </div>
            <fieldset>
              <legend className="mb-2 px-2 text-[0.95rem] font-medium text-ink-muted">Have you volunteered before?</legend>
              <div className="flex gap-3">
                {(["true", "false"] as const).map((v) => (
                  <button
                    key={v} type="button" aria-pressed={f.volunteeredBefore === v}
                    onClick={() => setF((prev) => ({ ...prev, volunteeredBefore: v }))}
                    className={`min-h-12 flex-1 rounded-full border text-base font-semibold transition-colors duration-150 ${f.volunteeredBefore === v ? "border-teal bg-teal text-parchment" : "border-teal/20 bg-paper text-teal hover:border-teal"}`}
                  >
                    {v === "true" ? "Yes" : "No"}
                  </button>
                ))}
              </div>
              <Problem id="volunteeredBefore-error">{errors.volunteeredBefore}</Problem>
            </fieldset>
            <Button type="submit" className="w-full" disabled={!availabilityDone}>Continue</Button>
          </form>
        </Screen>
      )}

      {step === "experience" && (
        <Screen step={step} onBack={back} title="Tell us about your experience" lead={<p>Work, study, events you have helped with: whatever you think is relevant.</p>}>
          <form noValidate onSubmit={go("motivation")} className="grid gap-4">
            <div>
              <label htmlFor="v-experience" className="sr-only">Your experience</label>
              <textarea id="v-experience" rows={5} value={f.experience} onChange={set("experience")} placeholder="I have…" className={box} {...err("experience")} />
              <Problem id="experience-error">{errors.experience}</Problem>
            </div>
            <div>
              <label htmlFor="v-linkedin" className="sr-only">LinkedIn profile link (optional)</label>
              <input id="v-linkedin" type="url" value={f.linkedin} onChange={set("linkedin")} placeholder="LinkedIn profile link (optional)" className={pill} {...err("linkedin")} />
            </div>
            {cvEnabled && (
              <div>
                <label htmlFor="v-cv" className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed border-teal/35 bg-paper px-5 py-3 text-center text-base text-ink-muted transition-colors duration-150 hover:border-teal hover:text-teal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lagoon">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
                  <span className="truncate">{cv ? cv.name : "Add your CV, PDF or Word (optional)"}</span>
                  <input ref={cvInput} id="v-cv" type="file" accept={CV_ACCEPT} onChange={(e) => chooseCv(e.currentTarget.files?.[0] ?? null)} className="sr-only" {...err("cv")} />
                </label>
                {cv && (
                  <button type="button" onClick={() => { setCv(null); if (cvInput.current) cvInput.current.value = ""; }} className="mt-1.5 px-2 text-[0.95rem] text-teal underline underline-offset-4">
                    Remove CV
                  </button>
                )}
                <Problem id="cv-error">{errors.cv}</Problem>
              </div>
            )}
            <Button type="submit" className="w-full" disabled={!experienceDone}>Continue</Button>
          </form>
        </Screen>
      )}

      {step === "motivation" && (
        <Screen step={step} onBack={back} title="Why do you want to help?" lead={<p>What draws you to the conference, and what would you bring to the team?</p>}>
          <form noValidate onSubmit={submit}>
            <label htmlFor="v-motivation" className="sr-only">Why you want to help</label>
            <textarea id="v-motivation" rows={5} value={f.motivation} onChange={set("motivation")} placeholder="I want to help because…" className={box} {...err("motivation")} />
            <Problem id="motivation-error">{errors.motivation}</Problem>
            <EnvelopeSend status={envelope.status}>
              <Button type="submit" variant="highlight" className="mt-6 w-full" disabled={!motivationDone || pending}>
                {pending ? "Sending your application…" : "Send application"}
              </Button>
            </EnvelopeSend>
          </form>
        </Screen>
      )}

      {step === "done" && (
        <Screen step={step} title={`Thank you, ${f.name.trim().split(/\s+/)[0] || "friend"}.`} lead={<p>Your application is in, and a copy is on its way to {f.email}. We will email you once it has been reviewed.</p>}>
          <div className="flex justify-center">
            <Link href="/" className={buttonClass("primary")}>Back to the conference</Link>
          </div>
        </Screen>
      )}
    </div>
  );
}
