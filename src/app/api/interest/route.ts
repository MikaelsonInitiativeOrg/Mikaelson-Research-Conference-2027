import { after } from "next/server";
import { CONFERENCE } from "@/lib/content";
import { interestEmails, sendAll } from "@/lib/email";
import { canStore, isEmail, saveInterest } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  if (!isEmail(email)) {
    return Response.json({ message: "Enter an email address, like name@example.com." }, { status: 422 });
  }
  if (!canStore()) {
    return Response.json(
      { message: `The list is not switched on yet. Email ${CONFERENCE.email} and we will add you by hand.` },
      { status: 503 },
    );
  }
  try {
    // Someone already on the list is told the same thing, without a second round of emails.
    if (await saveInterest(email)) after(() => sendAll(interestEmails(email)));
  } catch (error) {
    console.error("Saving an interest sign-up failed:", error);
    return Response.json({ message: "That did not go through because of a fault on our side. Try again in a moment." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
