"use client";

import Link from "next/link";
import { upload } from "@vercel/blob/client";
import { useMemo, useRef, useState } from "react";
import {
  EXPECTATIONS_STATEMENTS,
  MAX_RECRUITMENT_FILE_BYTES,
  NDPA_CONSENT_OPTIONS,
  PROFESSION_OPTIONS,
  RECRUITMENT_FILE_ACCEPT,
  RECRUITMENT_INTRO,
  TOOL_OPTIONS,
  WEEKLY_COMMITMENT_OPTIONS,
  isValidHttpUrl,
} from "@/lib/recruitment/form";
import {
  isDeadlinePassed,
  type RecruitmentPosition,
} from "@/lib/recruitment/positions";

const STEPS = [
  { id: 1, title: "Personal Details" },
  { id: 2, title: "Role & Commitment" },
  { id: 3, title: "Experience & Tools" },
  { id: 4, title: "Expectations & Consent" },
  { id: 5, title: "Review & Submit" },
] as const;

interface Props {
  positions: RecruitmentPosition[];
  initialRoleSlug?: string;
  blobUploadEnabled: boolean;
}

export function RecruitmentForm({
  positions,
  initialRoleSlug,
  blobUploadEnabled,
}: Props) {
  const openPositions = useMemo(
    () =>
      positions.filter(
        (p) => p.status === "open" && p.published && !isDeadlinePassed(p.deadline),
      ),
    [positions],
  );

  const defaultPrimary =
    openPositions.find((p) => p.slug === initialRoleSlug)?.slug ??
    openPositions[0]?.slug ??
    "";

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [cityState, setCityState] = useState("");
  const [profession, setProfession] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [primaryRole, setPrimaryRole] = useState(defaultPrimary);
  const [secondChoiceRole, setSecondChoiceRole] = useState("none");
  const [weeklyHours, setWeeklyHours] = useState("");
  const [relevantExperience, setRelevantExperience] = useState("");
  const [deadlineExample, setDeadlineExample] = useState("");
  const [tools, setTools] = useState<string[]>([]);
  const [expectationsConfirmed, setExpectationsConfirmed] = useState<string[]>([]);
  const [ndpaConsent, setNdpaConsent] = useState("");

  const [cvUrl, setCvUrl] = useState("");
  const [cvFilename, setCvFilename] = useState("");
  const [cvSize, setCvSize] = useState(0);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const progressRef = useRef<HTMLElement>(null);
  const [confirmation, setConfirmation] = useState<{
    reference: string;
    primaryRole: string;
    emailStatus?: "sent" | "queued" | "outbox";
  } | null>(null);

  const primaryPosition = openPositions.find((p) => p.slug === primaryRole);
  const secondChoicePosition = openPositions.find((p) => p.slug === secondChoiceRole);

  function toggleArrayItem(
    list: string[],
    setList: (next: string[]) => void,
    item: string,
  ) {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["pdf", "doc", "docx"].includes(ext)) {
      setError("Please upload a PDF, DOC, or DOCX file.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_RECRUITMENT_FILE_BYTES) {
      setError("File size must not exceed 10 MB.");
      e.target.value = "";
      return;
    }

    setUploadingFile(true);
    try {
      if (blobUploadEnabled) {
        const key = `${crypto.randomUUID()}.${ext}`;
        const result = await upload(`recruitment/pending/${key}`, file, {
          access: "private",
          handleUploadUrl: "/api/recruitment/upload",
          multipart: file.size > 4 * 1024 * 1024,
        });
        setCvUrl(result.url);
        setCvFilename(file.name);
        setCvSize(file.size);
      } else {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/recruitment/upload", {
          method: "POST",
          body,
        });
        const data = (await res.json()) as {
          url?: string;
          filename?: string;
          size?: number;
          error?: string;
        };
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Could not upload file.");
        }
        setCvUrl(data.url);
        setCvFilename(data.filename ?? file.name);
        setCvSize(data.size ?? file.size);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload file.");
      setCvUrl("");
      setCvFilename("");
      setCvSize(0);
    } finally {
      setUploadingFile(false);
    }
  }

  function validateStep(currentStep: number): string | null {
    if (currentStep === 1) {
      if (fullName.trim().length < 2) return "Please enter your full name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return "Please enter a valid email address.";
      }
      if (!profession) return "Please select your current status or profession.";
      if (portfolioUrl.trim() && !isValidHttpUrl(portfolioUrl.trim())) {
        return "Please enter a valid LinkedIn or portfolio URL.";
      }
    }
    if (currentStep === 2) {
      if (!primaryRole) return "Please select the primary role you are applying for.";
      if (secondChoiceRole !== "none" && secondChoiceRole === primaryRole) {
        return "Second-choice role must differ from your primary role (or choose No second choice).";
      }
      if (!weeklyHours) return "Please select how many hours per week you can commit.";
    }
    if (currentStep === 3) {
      if (relevantExperience.trim().length < 20) {
        return "Please describe your relevant experience in at least 20 characters.";
      }
      if (deadlineExample.trim().length < 20) {
        return "Please share a concrete example of a deadline-driven project (at least 20 characters).";
      }
      if (tools.length === 0) {
        return "Please select at least one tool you are comfortable using independently.";
      }
      if (uploadingFile) return "Please wait for your file upload to finish.";
    }
    if (currentStep === 4) {
      const allConfirmed = EXPECTATIONS_STATEMENTS.every((s) =>
        expectationsConfirmed.includes(s),
      );
      if (!allConfirmed) {
        return "Please confirm both role expectations statements to continue.";
      }
      if (ndpaConsent !== NDPA_CONSENT_OPTIONS.consent) {
        return "NDPA data protection consent is required to submit your application.";
      }
    }
    return null;
  }

  function scrollToFormTop() {
    requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      progressRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  function handleNext() {
    const issue = validateStep(step);
    if (issue) {
      setError(issue);
      scrollToFormTop();
      return;
    }
    setError("");
    setStep((s) => Math.min(5, s + 1));
    scrollToFormTop();
  }

  function handleBack() {
    setError("");
    setStep((s) => Math.max(1, s - 1));
    scrollToFormTop();
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 5) {
      handleNext();
    }
  }

  async function submitApplication() {
    if (step !== 5 || submitting) return;
    for (let s = 1; s <= 4; s += 1) {
      const issue = validateStep(s);
      if (issue) {
        setStep(s);
        setError(issue);
        scrollToFormTop();
        return;
      }
    }

    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/recruitment/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          cityState: cityState.trim(),
          profession,
          portfolioUrl: portfolioUrl.trim(),
          primaryRole,
          secondChoiceRole,
          weeklyHours,
          relevantExperience: relevantExperience.trim(),
          deadlineExample: deadlineExample.trim(),
          tools,
          expectationsConfirmed,
          ndpaConsent,
          cvUrl: cvUrl || undefined,
          cvFilename: cvFilename || undefined,
          cvSize: cvSize || undefined,
        }),
      });
      const data = (await response.json()) as {
        reference?: string;
        primaryRole?: string;
        emailStatus?: "sent" | "queued" | "outbox";
        error?: string;
      };
      if (!response.ok || !data.reference) {
        throw new Error(data.error || "Could not submit your application.");
      }
      setConfirmation({
        reference: data.reference,
        primaryRole: data.primaryRole ?? primaryPosition?.title ?? primaryRole,
        emailStatus: data.emailStatus,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (openPositions.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-teal/15 bg-white p-8 text-center">
        <h2 className="font-serif text-2xl font-medium text-teal">
          Applications are currently closed
        </h2>
        <p className="mt-3 text-sm text-ink/80">
          There are no open organising team positions accepting applications at the moment.
        </p>
        <Link
          href="/recruitment"
          className="mt-6 inline-flex items-center rounded-md bg-[#062b30] px-4 py-2 text-sm font-medium text-white hover:bg-[#062b30]/90"
        >
          View recruitment page
        </Link>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-teal/15 bg-white p-8 shadow-xs sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-lagoon">
          Application Received
        </p>
        <h2 className="mt-2 font-serif text-3xl font-medium text-teal">
          Thank you for applying, {fullName}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-ink/85">
          Your application for <strong>{confirmation.primaryRole}</strong> on the MIAS
          Research Conference 2027 Organising Team has been saved.{" "}
          {confirmation.emailStatus === "sent" && (
            <>
              We have sent an acknowledgement email to <strong>{email}</strong>.
            </>
          )}
          {confirmation.emailStatus === "queued" && (
            <>
              Our confirmation email to <strong>{email}</strong> is queued for delivery; your
              application is safely recorded under the reference below.
            </>
          )}
          {confirmation.emailStatus === "outbox" && (
            <>
              Confirmation emails were written to the local development outbox for{" "}
              <strong>{email}</strong>.
            </>
          )}
        </p>

        <div className="mt-6 rounded-md border border-teal/15 bg-parchment-soft p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Application Reference Number
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-teal">
            {confirmation.reference}
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            Please save this reference number and quote it in any follow-up correspondence.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/recruitment"
            className="inline-flex items-center rounded-md bg-[#062b30] px-4 py-2 text-sm font-medium text-white hover:bg-[#062b30]/90"
          >
            Back to recruitment
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-md border border-teal/25 px-4 py-2 text-sm font-medium text-teal hover:bg-teal/5"
          >
            Return home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 rounded-lg border border-teal/15 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-lagoon">
          Organising Team Application
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-teal">
          {RECRUITMENT_INTRO.title}
        </h1>
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink/80">
          {RECRUITMENT_INTRO.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </div>

      {/* Step progress */}
      <nav
        ref={progressRef}
        aria-label="Application progress"
        className="mb-8 scroll-mt-24"
      >
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STEPS.map((s) => {
            const active = s.id === step;
            const completed = s.id < step;
            return (
              <li key={s.id}>
                {completed ? (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(s.id);
                    }}
                    className="w-full rounded-md border border-lagoon/40 bg-lagoon/10 px-3 py-2 text-left text-xs text-[#062b30] transition-colors hover:bg-lagoon/20"
                  >
                    <span className="block font-semibold">Step {s.id}</span>
                    <span className="block truncate">{s.title}</span>
                  </button>
                ) : (
                  <div
                    aria-current={active ? "step" : undefined}
                    className={`rounded-md border px-3 py-2 text-xs transition-colors ${active
                        ? "border-[#062b30] bg-[#062b30] text-white"
                        : "border-teal/15 bg-white text-ink-muted"
                      }`}
                  >
                    <span className="block font-semibold">Step {s.id}</span>
                    <span className="block truncate">{s.title}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        onSubmit={handleFormSubmit}
        className="rounded-lg border border-teal/15 bg-white p-6 shadow-xs sm:p-8"
        noValidate
      >
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {/* Step 1: Personal & Background */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-teal">
                Personal & Background Details
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Fields marked with <span className="text-red-600">*</span> are required.
              </p>
            </div>

            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-teal">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-teal">
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cityState" className="block text-sm font-medium text-teal">
                Current City & State
              </label>
              <input
                id="cityState"
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                placeholder="e.g. Lagos, Nigeria"
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                Current Status / Profession <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2">
                {PROFESSION_OPTIONS.map((option) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-3 rounded-md border border-teal/20 px-3.5 py-2.5 text-sm text-teal hover:bg-parchment-soft"
                  >
                    <input
                      type="radio"
                      name="profession"
                      value={option}
                      checked={profession === option}
                      onChange={(e) => setProfession(e.target.value)}
                      className="h-4 w-4 accent-[#062b30]"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="portfolioUrl" className="block text-sm font-medium text-teal">
                LinkedIn Profile or Portfolio Link
              </label>
              <input
                id="portfolioUrl"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Step 2: Role & Commitment */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-teal">
                Role Selection & Weekly Commitment
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Choose your preferred committee role and confirm your weekly availability.
              </p>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                Primary Role You Are Applying For <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2">
                {openPositions.map((pos) => (
                  <label
                    key={pos.slug}
                    className="flex cursor-pointer items-start gap-3 rounded-md border border-teal/20 px-3.5 py-3 text-sm text-teal hover:bg-parchment-soft"
                  >
                    <input
                      type="radio"
                      name="primaryRole"
                      value={pos.slug}
                      checked={primaryRole === pos.slug}
                      onChange={(e) => {
                        setPrimaryRole(e.target.value);
                        if (secondChoiceRole === e.target.value) {
                          setSecondChoiceRole("none");
                        }
                      }}
                      className="mt-0.5 h-4 w-4 accent-[#062b30]"
                    />
                    <span>
                      <span className="block font-medium">{pos.title}</span>
                      <span className="block text-xs text-ink-muted">{pos.department}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="secondChoiceRole" className="block text-sm font-medium text-teal">
                Second-Choice Role <span className="text-red-600">*</span>
              </label>
              <p className="mt-0.5 text-xs text-ink-muted">
                Select another role you would be open to if your primary choice is filled, or
                choose &ldquo;No second choice&rdquo;.
              </p>
              <select
                id="secondChoiceRole"
                value={secondChoiceRole}
                onChange={(e) => setSecondChoiceRole(e.target.value)}
                className="mt-2 w-full rounded-md border border-teal/25 bg-white px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              >
                <option value="none">No second choice</option>
                {openPositions
                  .filter((p) => p.slug !== primaryRole)
                  .map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title} ({p.department})
                    </option>
                  ))}
              </select>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                How many hours per week can you realistically commit to conference planning?{" "}
                <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2">
                {WEEKLY_COMMITMENT_OPTIONS.map((option) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center gap-3 rounded-md border border-teal/20 px-3.5 py-2.5 text-sm text-teal hover:bg-parchment-soft"
                  >
                    <input
                      type="radio"
                      name="weeklyHours"
                      value={option}
                      checked={weeklyHours === option}
                      onChange={(e) => setWeeklyHours(e.target.value)}
                      className="h-4 w-4 accent-[#062b30]"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        {/* Step 3: Experience, Tools & CV */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-teal">
                Experience, Tools & Supporting Document
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Tell us about your practical background and the tools you work with.
              </p>
            </div>

            <div>
              <label
                htmlFor="relevantExperience"
                className="block text-sm font-medium text-teal"
              >
                Briefly describe your relevant experience for your chosen role{" "}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                id="relevantExperience"
                rows={4}
                required
                value={relevantExperience}
                onChange={(e) => setRelevantExperience(e.target.value)}
                placeholder="Highlight relevant roles, projects, or skills..."
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="deadlineExample"
                className="block text-sm font-medium text-teal"
              >
                Share one concrete example of a deadline-driven project or event you helped
                deliver and how you handled a last-minute obstacle.{" "}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                id="deadlineExample"
                rows={4}
                required
                value={deadlineExample}
                onChange={(e) => setDeadlineExample(e.target.value)}
                placeholder="Describe the context, the obstacle, your action, and the outcome..."
                className="mt-1.5 w-full rounded-md border border-teal/25 px-3.5 py-2.5 text-sm text-teal focus:border-lagoon focus:outline-none"
              />
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                Which tools are you comfortable using independently?{" "}
                <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2">
                {TOOL_OPTIONS.map((tool) => (
                  <label
                    key={tool}
                    className="flex cursor-pointer items-center gap-3 rounded-md border border-teal/20 px-3.5 py-2.5 text-sm text-teal hover:bg-parchment-soft"
                  >
                    <input
                      type="checkbox"
                      checked={tools.includes(tool)}
                      onChange={() => toggleArrayItem(tools, setTools, tool)}
                      className="h-4 w-4 accent-[#062b30]"
                    />
                    <span>{tool}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="cvUpload" className="block text-sm font-medium text-teal">
                CV, Resume or Design/Work Portfolio (Optional)
              </label>
              <p className="mt-0.5 text-xs text-ink-muted">
                Accepted formats: PDF, DOC, DOCX (max 10 MB). Recommended for all roles and
                strongly encouraged for Content & Design Lead.
              </p>
              <div className="mt-2 rounded-md border border-dashed border-teal/30 bg-parchment-soft p-4">
                <input
                  id="cvUpload"
                  type="file"
                  accept={RECRUITMENT_FILE_ACCEPT}
                  onChange={handleFileChange}
                  disabled={uploadingFile}
                  className="block w-full text-sm text-teal file:mr-4 file:rounded-md file:border-0 file:bg-[#062b30] file:px-3.5 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-[#062b30]/90"
                />
                {uploadingFile && (
                  <p className="mt-2 text-xs font-medium text-lagoon">
                    Uploading document...
                  </p>
                )}
                {cvFilename && !uploadingFile && (
                  <p className="mt-2 text-xs text-emerald-800">
                    Uploaded: <strong>{cvFilename}</strong> (
                    {(cvSize / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Expectations & NDPA Consent */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-teal">
                Role Expectations & Data Protection
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Please review and confirm the committee expectations and NDPA consent.
              </p>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                Role Expectations Confirmation <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2.5">
                {EXPECTATIONS_STATEMENTS.map((stmt) => (
                  <label
                    key={stmt}
                    className="flex cursor-pointer items-start gap-3 rounded-md border border-teal/20 px-3.5 py-3 text-sm text-teal hover:bg-parchment-soft"
                  >
                    <input
                      type="checkbox"
                      checked={expectationsConfirmed.includes(stmt)}
                      onChange={() =>
                        toggleArrayItem(
                          expectationsConfirmed,
                          setExpectationsConfirmed,
                          stmt,
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-[#062b30]"
                    />
                    <span>{stmt}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-medium text-teal">
                Data Protection Consent <span className="text-red-600">*</span>
              </legend>
              <div className="mt-2.5 space-y-2.5">
                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-teal/20 px-3.5 py-3 text-sm text-teal hover:bg-parchment-soft">
                  <input
                    type="radio"
                    name="ndpaConsent"
                    value={NDPA_CONSENT_OPTIONS.consent}
                    checked={ndpaConsent === NDPA_CONSENT_OPTIONS.consent}
                    onChange={(e) => setNdpaConsent(e.target.value)}
                    className="mt-0.5 h-4 w-4 accent-[#062b30]"
                  />
                  <span>{NDPA_CONSENT_OPTIONS.consent}</span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-teal/20 px-3.5 py-3 text-sm text-teal hover:bg-parchment-soft">
                  <input
                    type="radio"
                    name="ndpaConsent"
                    value={NDPA_CONSENT_OPTIONS.decline}
                    checked={ndpaConsent === NDPA_CONSENT_OPTIONS.decline}
                    onChange={(e) => setNdpaConsent(e.target.value)}
                    className="mt-0.5 h-4 w-4 accent-[#062b30]"
                  />
                  <span>{NDPA_CONSENT_OPTIONS.decline}</span>
                </label>
              </div>

              {ndpaConsent === NDPA_CONSENT_OPTIONS.decline && (
                <div
                  role="alert"
                  className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                >
                  Because we must process your contact details and responses to evaluate
                  your application under the Nigeria Data Protection Act (NDPA), we cannot
                  accept applications without consent.
                </div>
              )}
            </fieldset>
          </div>
        )}

        {/* Step 5: Review & Submit */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-teal">
                Review Your Application
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Please verify your responses below before submitting.
              </p>
            </div>

            <div className="space-y-4 divide-y divide-teal/15 rounded-md border border-teal/15 bg-parchment-soft p-5 text-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-teal">1. Personal Details</h3>
                  <p className="mt-1 text-ink/85">
                    {fullName} · {email}
                  </p>
                  <p className="text-ink/75">
                    {profession}
                    {cityState ? ` · ${cityState}` : ""}
                  </p>
                  {portfolioUrl && (
                    <p className="text-ink/75 break-all">{portfolioUrl}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-lagoon hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 pt-4">
                <div>
                  <h3 className="font-semibold text-teal">2. Role & Commitment</h3>
                  <p className="mt-1 text-ink/85">
                    Primary Role: <strong>{primaryPosition?.title ?? primaryRole}</strong>
                  </p>
                  <p className="text-ink/75">
                    Second Choice:{" "}
                    {secondChoicePosition?.title ?? "No second choice"}
                  </p>
                  <p className="text-ink/75">Weekly Commitment: {weeklyHours}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-lagoon hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 pt-4">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-teal">3. Experience & Tools</h3>
                  <p className="mt-1 text-ink/85 whitespace-pre-line">
                    {relevantExperience}
                  </p>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Deadline Example
                  </p>
                  <p className="mt-1 text-ink/85 whitespace-pre-line">
                    {deadlineExample}
                  </p>
                  <p className="mt-2 text-ink/75">Tools: {tools.join(", ")}</p>
                  <p className="text-ink/75">
                    CV / Portfolio: {cvFilename || "Not uploaded"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="shrink-0 text-xs font-medium text-lagoon hover:underline"
                >
                  Edit
                </button>
              </div>

              <div className="flex items-start justify-between gap-4 pt-4">
                <div>
                  <h3 className="font-semibold text-teal">
                    4. Expectations & NDPA Consent
                  </h3>
                  <p className="mt-1 text-ink/85">
                    Both role expectations confirmed · NDPA consent granted
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="text-xs font-medium text-lagoon hover:underline"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-teal/15 pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="rounded-md border border-teal/25 px-4 py-2 text-sm font-medium text-teal hover:bg-teal/5"
            >
              Back
            </button>
          ) : (
            <Link
              href="/recruitment"
              className="text-sm font-medium text-ink-muted hover:text-teal"
            >
              Cancel
            </Link>
          )}

          {step < 5 ? (
            <button
              key="continue-btn"
              type="button"
              onClick={handleNext}
              disabled={uploadingFile}
              className="rounded-md bg-[#062b30] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#062b30]/90 disabled:opacity-50"
            >
              Continue
            </button>
          ) : (
            <button
              key="submit-btn"
              type="button"
              onClick={submitApplication}
              disabled={submitting}
              className="rounded-md bg-[#062b30] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#062b30]/90 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
