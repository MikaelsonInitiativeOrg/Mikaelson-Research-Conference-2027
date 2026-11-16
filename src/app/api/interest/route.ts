import { CONFERENCE } from "@/lib/content";
import { isEmail, saveEntry } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  if (!isEmail(email)) {
    return Response.json({ message: "Enter an email address, like name@example.com." }, { status: 422 });
  }
  const saved = await saveEntry("interest", { email });
  if (!saved.ok) {
    return Response.json(
      { message: `The list is not switched on yet. Email ${CONFERENCE.email} and we will add you by hand.` },
      { status: 503 },
    );
  }
  return Response.json({ ok: true });
}
