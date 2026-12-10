import { after } from "next/server";
import { get as getBlob } from "@vercel/blob";
import { blobEnabled } from "@/lib/papers";
import {
  recruitmentApplicationEmails,
  retryFailedEmails,
  sendAllWithStatus,
} from "@/lib/email";
import { origin } from "@/lib/origin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  MAX_RECRUITMENT_FILE_BYTES,
  detectDocumentKind,
  validateRecruitmentPayload,
  type RecruitmentFormPayload,
} from "@/lib/recruitment/form";
import {
  hasDuplicateRecruitmentApplication,
  isPositionAcceptingApplications,
  listPublicPositions,
  makeRecruitmentReference,
  saveRecruitmentApplication,
  updateRecruitmentNotificationStatus,
} from "@/lib/recruitment/store";
import { canStore } from "@/lib/store";

export async function POST(request: Request) {
  if (!canStore()) {
    return Response.json(
      { error: "Applications cannot be saved right now. Please try again later." },
      { status: 503 },
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`recruitment-submit:${ip}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many submissions from your network. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const raw = (await request.json().catch(() => null)) as RecruitmentFormPayload | null;
  if (!raw || typeof raw !== "object") {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const positions = await listPublicPositions();
  const openPositions = positions.filter(isPositionAcceptingApplications);
  const openSlugs = openPositions.map((p) => p.slug);

  const validated = validateRecruitmentPayload(raw, openSlugs);
  if (!validated.ok) {
    return Response.json(
      { error: validated.error, field: validated.field },
      { status: 400 },
    );
  }

  const data = validated.data;

  // Verify uploaded file if a URL was provided
  if (data.cvUrl) {
    if (data.cvUrl.startsWith("local://recruitment-files/")) {
      if (process.env.NODE_ENV === "production") {
        return Response.json({ error: "Invalid file reference." }, { status: 400 });
      }
    } else if (blobEnabled()) {
      try {
        const blob = await getBlob(data.cvUrl, { access: "private" });
        if (!blob || blob.statusCode !== 200 || !blob.stream) {
          return Response.json(
            { error: "Uploaded CV/portfolio file could not be verified. Please re-upload." },
            { status: 400 },
          );
        }
        if (blob.blob.size > MAX_RECRUITMENT_FILE_BYTES) {
          return Response.json(
            { error: "Uploaded file exceeds the 10 MB limit." },
            { status: 400 },
          );
        }
        const reader = blob.stream.getReader();
        const firstChunk = await reader.read();
        await reader.cancel().catch(() => {});
        const headerBytes = firstChunk.value ?? new Uint8Array();
        if (!detectDocumentKind(headerBytes)) {
          return Response.json(
            { error: "Uploaded file must be a valid PDF, DOC, or DOCX document." },
            { status: 400 },
          );
        }
        data.cvSize = blob.blob.size;
      } catch (err) {
        console.error("Recruitment file verification failed:", err);
        return Response.json(
          { error: "Uploaded CV/portfolio could not be verified. Please try uploading again." },
          { status: 400 },
        );
      }
    } else {
      return Response.json({ error: "File uploads are not enabled." }, { status: 400 });
    }
  }

  const duplicate = await hasDuplicateRecruitmentApplication(data.email, data.primaryRole);
  if (duplicate) {
    return Response.json(
      {
        error:
          "We already have an application on file from this email address for this primary role.",
      },
      { status: 409 },
    );
  }

  const reference = makeRecruitmentReference();
  const saved = await saveRecruitmentApplication(reference, data);
  if (!saved.created) {
    return Response.json(
      {
        error:
          "We already have an application on file from this email address for this primary role.",
      },
      { status: 409 },
    );
  }

  const primaryPosition = openPositions.find((p) => p.slug === data.primaryRole);
  const secondChoicePosition =
    data.secondChoiceRole !== "none"
      ? openPositions.find((p) => p.slug === data.secondChoiceRole)
      : undefined;

  const base = await origin();
  const submittedAt = new Date(saved.createdAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
    timeZoneName: "short",
  });

  const emails = recruitmentApplicationEmails({
    reference: saved.reference,
    submittedAt,
    fullName: data.fullName,
    email: data.email,
    cityState: data.cityState,
    profession: data.profession,
    portfolioUrl: data.portfolioUrl,
    primaryRoleTitle: primaryPosition?.title ?? data.primaryRole,
    secondChoiceTitle: secondChoicePosition?.title ?? "",
    weeklyHours: data.weeklyHours,
    relevantExperience: data.relevantExperience,
    deadlineExample: data.deadlineExample,
    tools: data.tools,
    expectationsConfirmed: data.expectationsConfirmed,
    ndpaConsent: data.ndpaConsent,
    cvFilename: data.cvFilename ?? "",
    cvAccessUrl: data.cvUrl
      ? `${base}/admin/files/recruitment/${encodeURIComponent(saved.reference)}`
      : undefined,
    adminUrl: `${base}/admin?s=recruitment&id=${encodeURIComponent(saved.reference)}`,
  });

  const emailResult = await sendAllWithStatus(emails);
  await updateRecruitmentNotificationStatus(
    saved.reference,
    emailResult.status,
    emailResult.errors.join(" | "),
    1,
  );
  after(() => retryFailedEmails());

  return Response.json(
    {
      reference: saved.reference,
      primaryRole: primaryPosition?.title ?? data.primaryRole,
      emailStatus: emailResult.status,
      message: "Your organising team application has been received.",
    },
    { status: 201 },
  );
}
