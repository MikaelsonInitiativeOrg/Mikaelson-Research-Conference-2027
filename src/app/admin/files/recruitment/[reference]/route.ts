import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import { getAdminSession, logAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";

/** Downloads a recruitment applicant's CV/portfolio. Authenticated recruitment/super admins only. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const session = await getAdminSession();
  if (!session) return new Response("Sign in to the admin first.", { status: 401 });

  const { reference } = await params;
  const sql = await db();
  const [row] = await sql<{ cv_url: string; cv_filename: string }[]>`
    select cv_url, cv_filename from recruitment_applications where reference = ${reference}
  `;
  if (!row?.cv_url) {
    return new Response("No CV or portfolio file was uploaded with this application.", {
      status: 404,
    });
  }

  const safeBase = (row.cv_filename || "document")
    .replace(/\.(pdf|docx?)$/i, "")
    .replace(/[^\w .()-]+/g, "")
    .trim()
    .slice(0, 80);

  if (row.cv_url.startsWith("local://recruitment-files/") && process.env.NODE_ENV !== "production") {
    const filename = path.basename(row.cv_url.replace("local://recruitment-files/", ""));
    const fullPath = path.join(process.cwd(), ".data", "recruitment-files", filename);
    const bytes = await readFile(fullPath).catch(() => null);
    if (!bytes) return new Response("Local file not found.", { status: 404 });
    await logAdmin(session.email, "Downloaded recruitment CV", reference);
    const ext = filename.split(".").pop() ?? "pdf";
    const name = `${reference}${safeBase ? ` ${safeBase}` : ""}.${ext}`;
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const file = await get(row.cv_url, { access: "private" });
  if (!file || file.statusCode !== 200) {
    return new Response("The file could not be found in storage.", { status: 404 });
  }

  await logAdmin(session.email, "Downloaded recruitment CV", reference);
  const ext = row.cv_url.split(".").pop()?.split("?")[0] ?? "pdf";
  const name = `${reference}${safeBase ? ` ${safeBase}` : ""}.${ext}`;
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
