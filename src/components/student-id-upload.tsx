"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const MAX = 4 * 1024 * 1024;

type Status = { step: "idle" } | { step: "sending" } | { step: "done"; filename: string; size: string } | { step: "error"; message: string };

/** Picks a photo or PDF of a student ID and sends it. "Uploaded" only appears once the server has saved it. */
export function StudentIdUpload({ reference, uploadKey, hasProof }: { reference: string; uploadKey: string; hasProof: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const busy = status.step === "sending";

  function choose(next: File | null) {
    setFile(null);
    if (!next) return setStatus({ step: "idle" });
    if (next.size > MAX) return setStatus({ step: "error", message: "The file is larger than 4 MB. Take a smaller photo and try again." });
    setFile(next);
    setStatus({ step: "idle" });
  }

  async function send() {
    if (!file) return;
    setStatus({ step: "sending" });
    const form = new FormData();
    form.set("reference", reference);
    form.set("key", uploadKey);
    form.set("file", file);
    try {
      const response = await fetch("/api/tickets/student-id", { method: "POST", body: form });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.saved) {
        setFile(null);
        if (input.current) input.current.value = "";
        return setStatus({ step: "done", ...result.saved });
      }
      setStatus({ step: "error", message: result?.message ?? "The upload did not go through. Try again in a moment." });
    } catch {
      setStatus({ step: "error", message: "You seem to be offline. Check your connection and try again." });
    }
  }

  return (
    <div className="grid gap-5 rounded-[2rem] bg-paper p-6 sm:p-8">
      <div>
        <label htmlFor={id} className="block text-[0.95rem] font-semibold text-teal">
          {hasProof || status.step === "done" ? "Replace your student ID" : "Your student ID"}
        </label>
        <p className="mt-1 text-base text-ink-muted">A clear photo or PDF of the front of your ID card or admission letter. JPG, PNG or PDF, up to 4 MB.</p>
        <input
          ref={input}
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
          disabled={busy}
          onChange={(event) => choose(event.target.files?.[0] ?? null)}
          className="mt-3 block w-full min-w-0 text-base text-ink file:mr-4 file:min-h-11 file:rounded-full file:border-0 file:bg-teal file:px-5 file:font-semibold file:text-parchment"
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="button" variant="highlight" disabled={!file || busy} onClick={send} className="min-h-12 px-7">
          {busy ? "Uploading" : "Upload"}
        </Button>
        <p role="status" className={`min-w-0 flex-1 basis-56 text-base ${status.step === "error" ? "text-[#a3261b]" : "text-teal"}`}>
          {status.step === "error" && status.message}
          {status.step === "done" && `Uploaded: ${status.filename} (${status.size}). Thank you, there is nothing more to do.`}
        </p>
      </div>
    </div>
  );
}
