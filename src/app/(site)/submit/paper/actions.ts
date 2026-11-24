"use server";

import { del, get, head } from "@vercel/blob";
import { after } from "next/server";
import { logAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { paperUploadedEmails, sendAll } from "@/lib/email";
import { MAX_PAPER_BYTES, PAPER_PATH, fileSize, paperForKey } from "@/lib/papers";

/** True when the stored file starts like a PDF ("%PDF-"), not just named like one. */
async function looksLikePdf(pathname: string) {
  const file = await get(pathname, { access: "private", useCache: false });
  if (!file || file.statusCode !== 200) return false;
  const reader = file.stream.getReader();
  const { value } = await reader.read();
  await reader.cancel().catch(() => {});
  return Boolean(value && new TextDecoder().decode(value.slice(0, 5)) === "%PDF-");
}

/**
 * Records a full paper the author's browser has just uploaded. The browser's word is not taken
 * for anything: the link, the file's place, its size, its type and its first bytes are checked
 * here before the paper is saved.
 */
export async function confirmPaperUpload(input: { reference: string; key: string; pathname: string; filename: string }) {
  const paper = await paperForKey(input.reference, input.key);
  if (!paper) return { error: "This upload link has expired or been replaced. Ask the Institute for a new one." };

  const match = PAPER_PATH.exec(input.pathname);
  if (!match || match[1] !== paper.reference) return { error: "The upload could not be matched to your paper. Try again." };

  const reject = async (error: string) => {
    await del(input.pathname).catch(() => {});
    return { error };
  };
  const meta = await head(input.pathname).catch(() => null);
  if (!meta) return { error: "The file did not arrive. Try uploading again." };
  if (meta.size > MAX_PAPER_BYTES) return reject("The file is larger than 20 MB. Make it smaller and upload again.");
  if (meta.contentType !== "application/pdf" || !(await looksLikePdf(input.pathname))) return reject("That file is not a PDF. Save your paper as a PDF and upload it again.");

  const filename = input.filename.trim().slice(0, 200) || `${paper.reference}.pdf`;
  const sql = await db();
  await sql`
    update submissions
    set paper_pathname = ${input.pathname}, paper_filename = ${filename}, paper_size = ${meta.size}, paper_uploaded_at = now()
    where reference = ${paper.reference}`;

  const replaced = Boolean(paper.paper_pathname);
  after(async () => {
    if (paper.paper_pathname && paper.paper_pathname !== input.pathname) await del(paper.paper_pathname).catch(() => {});
    await sendAll(paperUploadedEmails({ ...paper, filename, size: fileSize(meta.size), replaced }));
  });
  await logAdmin(paper.email, replaced ? "Author replaced full paper" : "Author uploaded full paper", paper.reference, `${filename}, ${fileSize(meta.size)}`);

  return { saved: { filename, size: fileSize(meta.size) } };
}
