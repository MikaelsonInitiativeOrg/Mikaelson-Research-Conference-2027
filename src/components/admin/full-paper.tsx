"use client";

import { useActionState } from "react";
import { resendUploadLink } from "@/app/admin/actions";
import { DownloadIcon, MailIcon, PaperIcon } from "@/components/admin/icons";
import { btn } from "@/components/admin/styles";

type State = { error?: string; saved?: string } | null;
type Paper = { filename: string; size: string; uploaded: string } | null;

/** The full-paper panel on a paper's admin page: the PDF if there is one, and a fresh upload link. */
export function FullPaper({ reference, accepted, paper, uploadsOn }: { reference: string; accepted: boolean; paper: Paper; uploadsOn: boolean }) {
  const [state, action, pending] = useActionState<State, FormData>(resendUploadLink, null);

  return (
    <section className="rounded-lg border border-ws-line bg-ws-panel shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      <div className="border-b border-ws-line px-4 py-3">
        <h2 className="text-sm font-semibold text-ws-text">Full paper</h2>
      </div>
      <div className="grid gap-3 p-4 text-sm">
        {paper ? (
          <>
            <div className="flex items-start gap-2.5">
              <PaperIcon className="mt-0.5 shrink-0 text-ws-muted" />
              <div className="min-w-0">
                <p className="font-medium break-all text-ws-text">{paper.filename}</p>
                <p className="text-xs text-ws-muted">{paper.size}, uploaded {paper.uploaded}</p>
              </div>
            </div>
            <a href={`/admin/files/papers/${reference}`} className={btn("primary", "w-full")}><DownloadIcon /> Download PDF</a>
          </>
        ) : (
          <p className="text-ws-muted">
            {accepted ? "Not uploaded yet. The author was sent an upload link when the paper was accepted." : "Authors can upload the full paper once their abstract is accepted."}
          </p>
        )}

        {accepted && uploadsOn && (
          <form action={action}>
            <input type="hidden" name="reference" value={reference} />
            <button className={btn("secondary", "w-full")} disabled={pending}>
              <MailIcon /> {pending ? "Sending…" : "Email a new upload link"}
            </button>
            {(state?.saved || state?.error) && (
              <p role="status" className={`mt-2 text-xs ${state.error ? "text-[#b42318]" : "text-[#067647]"}`}>{state.saved ?? state.error}</p>
            )}
          </form>
        )}
        {accepted && !uploadsOn && <p className="text-xs text-[#b54708]">Uploads are off until the Blob store is connected.</p>}
      </div>
    </section>
  );
}
