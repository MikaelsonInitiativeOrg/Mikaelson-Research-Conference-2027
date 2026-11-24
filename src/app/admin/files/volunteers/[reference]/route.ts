import { get } from "@vercel/blob";
import { getAdmin, logAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";

/** Downloads a volunteer's CV from the private store. Signed-in admins only; each download is logged. */
export async function GET(_: Request, { params }: RouteContext<"/admin/files/volunteers/[reference]">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in to the admin first.", { status: 401 });

  const { reference } = await params;
  const sql = await db();
  const [row] = await sql<{ cv_pathname: string | null; cv_filename: string | null }[]>`
    select cv_pathname, cv_filename from volunteers where reference = ${reference}`;
  if (!row?.cv_pathname) return new Response("No CV was sent with this application.", { status: 404 });

  const file = await get(row.cv_pathname, { access: "private" });
  if (!file || file.statusCode !== 200) return new Response("The file could not be found in storage.", { status: 404 });

  await logAdmin(admin, "Downloaded volunteer CV", reference);
  const ext = row.cv_pathname.split(".").pop() ?? "pdf";
  const base = (row.cv_filename ?? "").replace(/\.(pdf|docx?)$/i, "").replace(/[^\w .()-]+/g, "").trim().slice(0, 80);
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
