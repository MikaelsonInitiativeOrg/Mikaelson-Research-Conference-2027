import { randomBytes, randomUUID } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { after } from "next/server";
import { CONFERENCE, VOLUNTEER_ROLES } from "@/lib/content";
import { db, hasDatabase } from "@/lib/db";
import { sendAll, volunteerEmails } from "@/lib/email";
import { blobEnabled, fileSize } from "@/lib/papers";
import { canStore, isEmail } from "@/lib/store";
import { MAX_CV_BYTES, MIN_LONG_ANSWER, cvKind } from "@/lib/volunteers";

const text = (form: FormData, name: string, max: number) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

/**
 * Takes a volunteer application from /volunteer. The CV is optional; when sent, its size and
 * first bytes are checked and it goes to the private Blob store. The applicant gets a
 * confirmation and the Institute gets the full application.
 */
export async function POST(request: Request) {
  const byEmail = `Email ${CONFERENCE.email} with your details instead.`;
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ message: "The application could not be read. Reload the page and try again." }, { status: 400 });

  const entry = {
    name: text(form, "name", 120),
    email: text(form, "email", 200),
    phone: text(form, "phone", 40),
    location: text(form, "location", 120),
    role: text(form, "role", 40),
    custom_role: text(form, "customRole", 200),
    availability: text(form, "availability", 300),
    hours_per_week: Number.parseInt(text(form, "hoursPerWeek", 4), 10),
    volunteered_before: text(form, "volunteeredBefore", 5),
    experience: text(form, "experience", 4000),
    linkedin: text(form, "linkedin", 300),
    motivation: text(form, "motivation", 4000),
  };
  const role = VOLUNTEER_ROLES.find((r) => r.id === entry.role);

  const errors: Record<string, string> = {};
  if (entry.name.length < 2) errors.name = "Enter your full name.";
  if (!isEmail(entry.email)) errors.email = "Enter an email address we can reply to, like name@example.com.";
  if (entry.phone.replace(/\D/g, "").length < 7) errors.phone = "Enter a phone number we can call or message.";
  if (entry.location.length < 2) errors.location = "Enter the city you live in.";
  if (!role) errors.role = "Choose where you would like to help.";
  if ((role?.id as string) === "other" && !entry.custom_role) errors.customRole = "Tell us what you would like to help with.";
  if (entry.availability.length < 2) errors.availability = "Tell us when you are available.";
  if (!(entry.hours_per_week >= 1 && entry.hours_per_week <= 168)) errors.hoursPerWeek = "Enter how many hours a week you can give, from 1 to 168.";
  if (entry.volunteered_before !== "true" && entry.volunteered_before !== "false") errors.volunteeredBefore = "Tell us whether you have volunteered before.";
  if (entry.experience.length < MIN_LONG_ANSWER) errors.experience = "Tell us a little more about your experience.";
  if (entry.motivation.length < MIN_LONG_ANSWER) errors.motivation = "Tell us a little more about why you want to help.";

  const cv = form.get("cv");
  const hasCv = cv instanceof File && cv.size > 0;
  let cvBytes: Uint8Array | null = null;
  let cvExt: string | null = null;
  if (hasCv) {
    if (!blobEnabled()) errors.cv = "CV uploads are not switched on yet. Send your application without it.";
    else if (cv.size > MAX_CV_BYTES) errors.cv = "Your CV is larger than 4 MB. Save a smaller copy and try again.";
    else {
      cvBytes = new Uint8Array(await cv.arrayBuffer());
      cvExt = cvKind(cvBytes);
      if (!cvExt) errors.cv = "Your CV must be a PDF or Word document.";
    }
  }
  if (!role || Object.keys(errors).length) {
    return Response.json({ message: "Some answers need another look.", errors }, { status: 422 });
  }
  if (!canStore()) return Response.json({ message: `Volunteer applications are not switched on yet. ${byEmail}` }, { status: 503 });

  const reference = `MIRC27-V-${randomBytes(4).toString("hex").toUpperCase()}`;
  let cvPath: string | null = null;
  if (cvBytes && cvExt) {
    try {
      const contentType = cvExt === "pdf" ? "application/pdf" : cvExt === "doc" ? "application/msword" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const blob = await put(`volunteers/${reference}/${randomUUID()}.${cvExt}`, Buffer.from(cvBytes), { access: "private", contentType });
      cvPath = blob.pathname;
    } catch (error) {
      console.error("Saving a volunteer CV failed:", error);
      return Response.json({ message: "Your CV could not be saved. Try again, or send the application without it." }, { status: 500 });
    }
  }

  const cvName = hasCv ? (cv as File).name.slice(0, 200) : null;
  const record = {
    reference,
    ...entry,
    volunteered_before: entry.volunteered_before === "true",
    custom_role: (role.id as string) === "other" ? entry.custom_role : "",
    cv_pathname: cvPath,
    cv_filename: cvName,
    cv_size: cvBytes?.length ?? null,
  };

  try {
    if (!hasDatabase()) {
      const dir = path.join(process.cwd(), ".data");
      await mkdir(dir, { recursive: true });
      await appendFile(
        path.join(dir, "volunteers.jsonl"),
        JSON.stringify({ ...record, status: "received", createdAt: new Date().toISOString() }) + "\n",
        "utf8",
      );
    } else {
      const sql = await db();
      await sql`insert into volunteers ${sql(record)}`;
    }
  } catch (error) {
    console.error("Saving a volunteer application failed:", error);
    return Response.json({ message: `Your application was not saved because of a fault on our side. Try again in a moment. ${byEmail}` }, { status: 500 });
  }

  after(() =>
    sendAll(
      volunteerEmails({
        reference, name: entry.name, email: entry.email, phone: entry.phone, location: entry.location,
        roleLabel: (role.id as string) === "other" ? `Other: ${entry.custom_role}` : role.label,
        availability: entry.availability, hoursPerWeek: entry.hours_per_week, volunteeredBefore: entry.volunteered_before === "true",
        experience: entry.experience, linkedin: entry.linkedin, motivation: entry.motivation,
        cv: cvName && cvBytes ? `${cvName} (${fileSize(cvBytes.length)}), download it from the admin` : "Not sent",
      }),
    ),
  );
  return Response.json({ reference });
}
