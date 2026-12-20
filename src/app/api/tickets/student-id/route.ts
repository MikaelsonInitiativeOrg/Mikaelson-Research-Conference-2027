import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { logAdmin } from "@/lib/admin/auth";
import { CONFERENCE } from "@/lib/content";
import { db, hasDatabase } from "@/lib/db";
import { blobEnabled, fileSize } from "@/lib/papers";
import { MAX_PROOF_BYTES, MAX_PROOF_LABEL, sniffProof, ticketForProof } from "@/lib/student-proof";

/**
 * Takes a Student ticket holder's proof of student status from /tickets/student-id/<reference>.
 * The link's key, the ticket, the file's size and its first bytes are all checked here; the file
 * then goes to the private Blob store. Uploading again replaces the earlier file.
 */
export async function POST(request: Request) {
  const byEmail = `Email it to ${CONFERENCE.email} with your ticket reference instead.`;
  if (!hasDatabase() || !blobEnabled()) return Response.json({ message: `Uploads are not switched on yet. ${byEmail}` }, { status: 503 });

  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ message: "The upload could not be read. Reload the page and try again." }, { status: 400 });

  const reference = String(form.get("reference") ?? "");
  const ticket = await ticketForProof(reference, String(form.get("key") ?? ""));
  if (!ticket) return Response.json({ message: `This upload link does not work. ${byEmail}` }, { status: 403 });

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ message: "Choose a photo or PDF of your student ID." }, { status: 422 });
  if (file.size > MAX_PROOF_BYTES) return Response.json({ message: `The file is larger than ${MAX_PROOF_LABEL}. Take a smaller photo and try again.` }, { status: 422 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffProof(bytes);
  if (!kind) return Response.json({ message: "That file is not a photo or PDF. Upload a JPG, PNG or PDF of your student ID." }, { status: 422 });

  let pathname: string;
  try {
    const blob = await put(`student-ids/${ticket.reference}/${randomUUID()}.${kind.ext}`, Buffer.from(bytes), { access: "private", contentType: kind.contentType });
    pathname = blob.pathname;
  } catch (error) {
    console.error("Saving a student ID failed:", error);
    return Response.json({ message: `Your file could not be saved. Try again in a moment. ${byEmail}` }, { status: 500 });
  }

  const filename = file.name.trim().slice(0, 200) || `${ticket.reference}.${kind.ext}`;
  const sql = await db();
  await sql`
    update tickets
    set proof_pathname = ${pathname}, proof_filename = ${filename}, proof_size = ${bytes.length}, proof_uploaded_at = now()
    where reference = ${ticket.reference}`;

  const replaced = Boolean(ticket.proof_pathname);
  after(async () => {
    if (ticket.proof_pathname && ticket.proof_pathname !== pathname) await del(ticket.proof_pathname).catch(() => {});
    await logAdmin(ticket.email, replaced ? "Buyer replaced student ID" : "Buyer uploaded student ID", ticket.reference, `${filename}, ${fileSize(bytes.length)}`).catch(() => {});
  });

  return Response.json({ saved: { filename, size: fileSize(bytes.length) } });
}
