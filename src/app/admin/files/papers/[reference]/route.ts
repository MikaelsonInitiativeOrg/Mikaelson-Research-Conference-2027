import { get } from "@vercel/blob";
import { getAdmin, logAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { downloadName } from "@/lib/papers";

/** Downloads an accepted paper's PDF from the private store. Signed-in admins only; each download is logged. */
export async function GET(_: Request, { params }: RouteContext<"/admin/files/papers/[reference]">) {
  const admin = await getAdmin();
  if (!admin) return new Response("Sign in to the admin first.", { status: 401 });

  const { reference } = await params;
  const sql = await db();
  const [row] = await sql<{ paper_pathname: string | null; paper_filename: string | null }[]>`
    select paper_pathname, paper_filename from submissions where reference = ${reference}`;
  if (!row?.paper_pathname) return new Response("No full paper has been uploaded for this reference.", { status: 404 });

  const file = await get(row.paper_pathname, { access: "private" });
  if (!file || file.statusCode !== 200) return new Response("The file could not be found in storage.", { status: 404 });

  await logAdmin(admin, "Downloaded full paper", reference);
  const name = downloadName(reference, row.paper_filename);
  return new Response(file.stream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(file.blob.size),
      "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
