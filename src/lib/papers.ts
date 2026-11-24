import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { origin } from "@/lib/origin";

/**
 * Full papers, uploaded as PDFs after an abstract is accepted. Each accepted paper gets a private
 * upload link; its key is stored only as a hash, and a new link replaces the old one. Files go to
 * a private Vercel Blob store and can only be downloaded from the admin.
 */

export const MAX_PAPER_BYTES = 20 * 1024 * 1024;
export const MAX_PAPER_LABEL = "20 MB";

/** Where a paper's file lives in the store: papers/<reference>/<random id>.pdf */
export const PAPER_PATH = /^papers\/(MIRC27-[A-F0-9]{8})\/[a-f0-9-]{36}\.pdf$/;

export const blobEnabled = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export type PaperRecord = {
  reference: string; name: string; email: string; title: string; status: string;
  paper_pathname: string | null; paper_filename: string | null; paper_size: number | null; paper_uploaded_at: Date | null;
};

/** Makes a new upload link for a paper, replacing any earlier one. */
export async function newUploadLink(reference: string) {
  const key = randomBytes(24).toString("base64url");
  const sql = await db();
  await sql`update submissions set paper_key_hash = ${hash(key)} where reference = ${reference}`;
  return `${await origin()}/submit/paper/${reference}?key=${key}`;
}

/** Stops a paper's upload link working, e.g. when an accepted paper is later declined. */
export async function revokeUploadLink(reference: string) {
  const sql = await db();
  await sql`update submissions set paper_key_hash = null where reference = ${reference}`;
}

/** The paper an upload link belongs to, if the link is current and the paper is still accepted. */
export async function paperForKey(reference: string, key: string) {
  if (!reference || !key) return null;
  const sql = await db();
  const [row] = await sql<PaperRecord[]>`
    select reference, name, email, title, status, paper_pathname, paper_filename, paper_size, paper_uploaded_at
    from submissions
    where reference = ${reference} and paper_key_hash = ${hash(key)} and status = 'accepted'`;
  return row ?? null;
}

export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** A safe download name: the author's own file name, or the reference. */
export const downloadName = (reference: string, filename: string | null) => {
  const base = (filename ?? "").replace(/\.pdf$/i, "").replace(/[^\w .()-]+/g, "").trim().slice(0, 80);
  return `${reference}${base ? ` ${base}` : ""}.pdf`;
};
