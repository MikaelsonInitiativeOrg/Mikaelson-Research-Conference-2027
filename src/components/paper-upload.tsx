"use client";

import { uploadPresigned } from "@vercel/blob/client";
import { useId, useRef, useState } from "react";
import { confirmPaperUpload } from "@/app/(site)/submit/paper/actions";
import { Button } from "@/components/ui/button";

const MAX = 20 * 1024 * 1024;

type Status =
  | { step: "idle" }
  | { step: "uploading"; percent: number }
  | { step: "checking" }
  | { step: "done"; filename: string; size: string }
  | { step: "error"; message: string };

/**
 * Picks a PDF and sends it straight to the private store, showing progress. The server then checks
 * the file before the paper is recorded, so "Uploaded" only appears once it is really saved.
 */
export function PaperUpload({ reference, uploadKey, hasPaper }: { reference: string; uploadKey: string; hasPaper: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const busy = status.step === "uploading" || status.step === "checking";

  function choose(next: File | null) {
    setFile(null);
    if (!next) return setStatus({ step: "idle" });
    if (next.type !== "application/pdf" && !/\.pdf$/i.test(next.name)) return setStatus({ step: "error", message: "Choose a PDF file. Save your paper as a PDF first." });
    if (next.size > MAX) return setStatus({ step: "error", message: "The file is larger than 20 MB. Make it smaller, for example by compressing the images, and try again." });
    setFile(next);
    setStatus({ step: "idle" });
  }

  async function send() {
    if (!file) return;
    setStatus({ step: "uploading", percent: 0 });
    try {
      const blob = await uploadPresigned(`papers/${reference}/${crypto.randomUUID()}.pdf`, file, {
        access: "private",
        contentType: "application/pdf",
        handleUploadUrl: "/api/papers/upload",
        clientPayload: JSON.stringify({ reference, key: uploadKey }),
        multipart: file.size > 8 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setStatus({ step: "uploading", percent: Math.round(percentage) }),
      });
      setStatus({ step: "checking" });
      const result = await confirmPaperUpload({ reference, key: uploadKey, pathname: blob.pathname, filename: file.name });
      if ("error" in result && result.error) return setStatus({ step: "error", message: result.error });
      if ("saved" in result && result.saved) {
        setFile(null);
        if (input.current) input.current.value = "";
        setStatus({ step: "done", ...result.saved });
      }
    } catch (error) {
      console.error(error);
      setStatus({ step: "error", message: "The upload did not finish. Check your connection and try again." });
    }
  }

  return (
    <div className="rounded-3xl border border-teal/15 bg-paper p-6 sm:p-8">
      <label htmlFor={id} className="block text-[0.95rem] font-semibold text-teal">
        {hasPaper || status.step === "done" ? "Upload a new version" : "Your full paper"}
        <span className="ml-2 font-normal text-ink-muted">PDF, up to 20 MB</span>
      </label>
      <input
        ref={input} id={id} type="file" accept="application/pdf,.pdf" disabled={busy}
        onChange={(e) => choose(e.currentTarget.files?.[0] ?? null)}
        className="mt-3 block w-full min-w-0 rounded-2xl border border-dashed border-teal/30 bg-parchment-soft p-4 text-base text-ink file:mr-4 file:rounded-full file:border-0 file:bg-teal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-parchment hover:border-teal"
      />

      {status.step === "uploading" && (
        <div className="mt-5" role="status" aria-live="polite">
          <div className="flex justify-between text-sm text-ink-muted"><span>Uploading</span><span className="tabular-nums">{status.percent}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-parchment">
            <div className="h-full rounded-full bg-lagoon transition-[width] duration-200 ease-out" style={{ width: `${status.percent}%` }} />
          </div>
        </div>
      )}
      {status.step === "checking" && <p className="mt-5 text-base text-ink-muted" role="status">Checking the file…</p>}
      {status.step === "error" && <p className="mt-4 text-[0.95rem] text-[#a3261b]" role="alert">{status.message}</p>}
      {status.step === "done" && (
        <p className="mt-5 rounded-2xl bg-[#e3f1e4] px-4 py-3 text-base text-[#1d5a26]" role="status">
          Uploaded <strong className="font-semibold break-all">{status.filename}</strong> ({status.size}). A confirmation is on its way to your email.
        </p>
      )}

      <Button variant="highlight" className="mt-6" disabled={!file || busy} onClick={send}>
        {busy ? "Uploading…" : "Upload paper"}
      </Button>
    </div>
  );
}
