import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { BIO_WORD_LIMIT, CAPACITIES, CONFERENCE, FORMATS, TRACKS } from "@/lib/content";
import { submissionEmails, sendAll } from "@/lib/email";
import { canStore, countWords, isEmail, logMessage, saveSubmission } from "@/lib/store";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ message: "The form could not be read. Reload the page and try again." }, { status: 400 });
  }

  const entry = {
    name: text(body.name, 120),
    email: text(body.email, 200),
    capacity: text(body.capacity, 40),
    organisation: text(body.organisation, 160),
    country: text(body.country, 80),
    track: text(body.track, 40),
    format: text(body.format, 40),
    title: text(body.title, 200),
    abstract: text(body.abstract, 6000),
    keywords: text(body.keywords, 300),
    coauthors: text(body.coauthors, 2000),
    bio: text(body.bio, 2000),
  };

  const errors: Record<string, string> = {};
  if (!entry.name) errors.name = "Enter your full name.";
  if (!isEmail(entry.email)) errors.email = "Enter an email address we can reply to, like name@example.com.";
  if (!CAPACITIES.some((c) => c.id === entry.capacity)) errors.capacity = "Choose the capacity you are submitting in.";
  if (!entry.country) errors.country = "Enter the country you are based in.";
  if (!TRACKS.some((t) => t.id === entry.track)) errors.track = "Choose the track closest to your work.";
  if (!FORMATS.some((f) => f.id === entry.format)) errors.format = "Choose how you would like to present.";
  if (!entry.title) errors.title = "Give your work a title.";
  const words = countWords(entry.abstract);
  if (words < 30) errors.abstract = "Write at least 30 words so reviewers can assess it.";
  if (words > CONFERENCE.abstractWordLimit) {
    errors.abstract = `Shorten your abstract to ${CONFERENCE.abstractWordLimit} words. It is ${words} now.`;
  }
  if (countWords(entry.bio) > BIO_WORD_LIMIT) errors.bio = `Shorten your biography to ${BIO_WORD_LIMIT} words. It is ${countWords(entry.bio)} now.`;
  if (Object.keys(errors).length) {
    return Response.json({ message: "Check the highlighted fields and send again.", errors }, { status: 422 });
  }

  if (!canStore()) {
    return Response.json(
      { message: `Online submission is not switched on yet. Email your abstract to ${CONFERENCE.email} and it will be logged by hand.` },
      { status: 503 },
    );
  }

  const reference = `MIRC27-${randomBytes(4).toString("hex").toUpperCase()}`;
  const submission = { reference, ...entry };
  try {
    await saveSubmission(submission);
  } catch (error) {
    console.error("Saving a submission failed:", error);
    return Response.json(
      { message: `Your abstract was not saved because of a fault on our side. Try again in a moment, or email it to ${CONFERENCE.email}.` },
      { status: 500 },
    );
  }
  // The confirmation and the Institute's copy go out after the reply, so the author is not kept waiting.
  after(async () => {
    const [ack, copy] = submissionEmails(submission);
    await sendAll([ack, copy]);
    await logMessage(reference, "acknowledgement", ack.subject, "", submission.email, "Sent automatically");
  });
  return Response.json({ reference });
}
