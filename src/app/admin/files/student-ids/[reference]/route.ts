import { get } from "@vercel/blob";
import { getAdmin, logAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";

/** Downloads a Student ticket holder's proof of student status. Signed-in admins only; each download is logged. */
export async function GET(_: Request, { params }: RouteContext<"/admin/files/student-ids/[reference]">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in to the admin first.", { status: 401 });

  const { reference } = await params;
  const sql = await db();
  const [row] = await sql<{ proof_pathname: string | null; proof_filename: string | null }[]>`
    select proof_pathname, proof_filename from tickets where reference = ${reference}`;
  if (!row?.proof_pathname) return new Response("No student ID has been uploaded for this ticket.", { status: 404 });

  const file = await get(row.proof_pathname, { access: "private" });
  if (!file || file.statusCode !== 200) return new Response("The file could not be found in storage.", { status: 404 });

  await logAdmin(admin, "Downloaded student ID", reference);
  const ext = row.proof_pathname.split(".").pop() ?? "jpg";
  const base = (row.proof_filename ?? "").replace(/\.[a-z0-9]+$/i, "").replace(/[^\w .()-]+/g, "").trim().slice(0, 80);
  const name = `${reference}${base ? ` ${base}` : ""}.${ext}`;
  return new Response(file.stream, {
    headers: {
      "Content-Type": file.blob.contentType ?? "application/octet-stream",
      "Content-Length": String(file.blob.size),
      "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
