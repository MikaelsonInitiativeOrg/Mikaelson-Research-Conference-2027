import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { origin } from "@/lib/origin";

/**
 * Proof of student status for Student tickets. After paying, the buyer gets a private link to
 * upload a photo or PDF of their student ID. The link's key is derived from the reference with the
 * server's secret, so nothing extra is stored and only the buyer's emails and confirmation page
 * carry it. Files go to the private Blob store and can only be downloaded from the admin.
 */

export const MAX_PROOF_BYTES = 4 * 1024 * 1024; // under Vercel's request body limit
export const MAX_PROOF_LABEL = "4 MB";

const secret = () => process.env.PAYSTACK_SECRET_KEY ?? "";

export function proofKey(reference: string) {
  return createHmac("sha256", secret()).update(`student-proof:${reference}`).digest("base64url").slice(0, 32);
}

function keyMatches(reference: string, key: string) {
  if (!secret() || !key) return false;
  const expected = Buffer.from(proofKey(reference));
  const given = Buffer.from(key);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** The private upload link. Pass the site's address when calling from inside after(). */
export async function proofUrl(reference: string, base?: string) {
  return `${base ?? (await origin())}/tickets/student-id/${reference}?key=${proofKey(reference)}`;
}

export type ProofTicket = {
  reference: string; name: string; email: string; quantity: number; paid_at: Date | null;
  proof_pathname: string | null; proof_filename: string | null; proof_size: number | null; proof_uploaded_at: Date | null;
};

/** The paid Student ticket a proof link belongs to, if the key is right. */
export async function ticketForProof(reference: string, key: string) {
  if (!keyMatches(reference, key)) return null;
  const sql = await db();
  const [row] = await sql<ProofTicket[]>`
    select reference, name, email, quantity, paid_at, proof_pathname, proof_filename, proof_size, proof_uploaded_at
    from tickets
    where reference = ${reference} and ticket = 'student' and status = 'paid'`;
  return row ?? null;
}

/** What kind of file this really is, from its first bytes, or null if it is not one we accept. */
export function sniffProof(bytes: Uint8Array): { ext: string; contentType: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 5) === "%PDF-") return { ext: "pdf", contentType: "application/pdf" };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", contentType: "image/jpeg" };
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", contentType: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", contentType: "image/webp" };
  if (ascii(4, 8) === "ftyp" && ["heic", "heix", "mif1", "msf1"].includes(ascii(8, 12))) return { ext: "heic", contentType: "image/heic" };
  return null;
}
