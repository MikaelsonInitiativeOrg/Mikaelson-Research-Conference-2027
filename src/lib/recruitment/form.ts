export const PROFESSION_OPTIONS = [
  "Undergraduate Student",
  "Postgraduate Student / Researcher",
  "Working Professional",
  "Freelancer / Consultant",
] as const;

export const WEEKLY_COMMITMENT_OPTIONS = [
  "3-5 hours/week",
  "6-8 hours/week",
  "8+ hours/week",
] as const;

export const TOOL_OPTIONS = [
  "Google Workspace (Docs, Sheets, Drive, Calendar)",
  "Microsoft Excel / Spreadsheets",
  "Canva / Figma / Adobe Creative Suite",
  "Project Trackers (Trello, Notion, Asana)",
] as const;

export const EXPECTATIONS_STATEMENTS = [
  "I understand this is an active planning role requiring attendance at weekly coordination check-ins and timely delivery of assigned tasks.",
  "I agree to abide by the Mikaelson Institute Code of Conduct and maintain confidentiality around internal budgets, speaker lists, and attendee records.",
] as const;

export const NDPA_CONSENT_OPTIONS = {
  consent:
    "I consent to the Mikaelson Institute collecting and processing my personal information solely for evaluating my application and coordinating conference team onboarding, in accordance with the Nigeria Data Protection Act (NDPA).",
  decline: "No, I do not consent",
} as const;

export const MAX_RECRUITMENT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const RECRUITMENT_FILE_ACCEPT = ".pdf,.doc,.docx";
export const RECRUITMENT_FILE_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const RECRUITMENT_INTRO = {
  title: "MIAS Research Conference 2027 — Organising Team Application",
  paragraphs: [
    "Thank you for your interest in joining the core planning and organising team for the Mikaelson Institute for African Studies Research Conference 2027.",
    "Please note that this application is for core committee roles that require a consistent weekly commitment in the months leading up to the conference. It is not for one-day event volunteering.",
    "Before applying, please review the available roles and their responsibilities to understand what each position involves and choose a role that matches your skills, experience, and availability.",
  ],
} as const;

export interface RecruitmentFormPayload {
  fullName: string;
  email: string;
  cityState: string;
  profession: string;
  portfolioUrl: string;
  primaryRole: string;
  secondChoiceRole: string;
  weeklyHours: string;
  relevantExperience: string;
  deadlineExample: string;
  tools: string[];
  expectationsConfirmed: string[];
  ndpaConsent: string;
  cvUrl?: string;
  cvFilename?: string;
  cvSize?: number;
  cvUploadToken?: string;
}

export function detectDocumentKind(bytes: Uint8Array): "pdf" | "doc" | "docx" | null {
  if (bytes.length < 4) return null;
  // %PDF
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return "pdf";
  }
  // PK.. (DOCX zip)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return "docx";
  }
  // D0 CF 11 E0 (OLE2 DOC)
  if (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    return "doc";
  }
  return null;
}

export function sanitizeText(value: unknown, maxLength = 5000): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").trim().slice(0, maxLength);
}

export function isValidHttpUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

export function validateRecruitmentPayload(
  input: RecruitmentFormPayload,
  validRoleSlugs: string[],
): { ok: true; data: RecruitmentFormPayload } | { ok: false; error: string; field?: string } {
  const fullName = sanitizeText(input.fullName, 160);
  const email = sanitizeText(input.email, 200).toLowerCase();
  const cityState = sanitizeText(input.cityState, 160);
  const profession = sanitizeText(input.profession, 120);
  const portfolioUrlRaw = sanitizeText(input.portfolioUrl, 400);
  const primaryRole = sanitizeText(input.primaryRole, 100);
  const secondChoiceRole = sanitizeText(input.secondChoiceRole, 100);
  const weeklyHours = sanitizeText(input.weeklyHours, 80);
  const relevantExperience = sanitizeText(input.relevantExperience, 4000);
  const deadlineExample = sanitizeText(input.deadlineExample, 4000);
  const tools = Array.isArray(input.tools)
    ? input.tools.map((t) => sanitizeText(t, 120)).filter(Boolean)
    : [];
  const expectationsConfirmed = Array.isArray(input.expectationsConfirmed)
    ? input.expectationsConfirmed.map((e) => sanitizeText(e, 300)).filter(Boolean)
    : [];
  const ndpaConsent = sanitizeText(input.ndpaConsent, 400);

  if (fullName.length < 2) {
    return { ok: false, field: "fullName", error: "Please enter your full name." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, field: "email", error: "Please enter a valid email address." };
  }
  if (!PROFESSION_OPTIONS.includes(profession as (typeof PROFESSION_OPTIONS)[number])) {
    return { ok: false, field: "profession", error: "Please select your current status or profession." };
  }
  if (portfolioUrlRaw && !isValidHttpUrl(portfolioUrlRaw)) {
    return { ok: false, field: "portfolioUrl", error: "Please enter a valid LinkedIn or portfolio URL." };
  }
  if (!validRoleSlugs.includes(primaryRole)) {
    return { ok: false, field: "primaryRole", error: "Please select an open primary role." };
  }
  if (
    secondChoiceRole !== "none" &&
    (!validRoleSlugs.includes(secondChoiceRole) || secondChoiceRole === primaryRole)
  ) {
    return {
      ok: false,
      field: "secondChoiceRole",
      error: "Please choose a different second-choice role or select No second choice.",
    };
  }
  if (!WEEKLY_COMMITMENT_OPTIONS.includes(weeklyHours as (typeof WEEKLY_COMMITMENT_OPTIONS)[number])) {
    return { ok: false, field: "weeklyHours", error: "Please select your weekly availability." };
  }
  if (relevantExperience.length < 20) {
    return {
      ok: false,
      field: "relevantExperience",
      error: "Please describe your relevant experience in at least 20 characters.",
    };
  }
  if (deadlineExample.length < 20) {
    return {
      ok: false,
      field: "deadlineExample",
      error: "Please share a concrete example of a deadline-driven project (at least 20 characters).",
    };
  }
  const validTools = tools.filter((t) => TOOL_OPTIONS.includes(t as (typeof TOOL_OPTIONS)[number]));
  if (validTools.length === 0) {
    return {
      ok: false,
      field: "tools",
      error: "Please select at least one tool you are comfortable using independently.",
    };
  }
  const hasAllExpectations = EXPECTATIONS_STATEMENTS.every((stmt) =>
    expectationsConfirmed.includes(stmt),
  );
  if (!hasAllExpectations) {
    return {
      ok: false,
      field: "expectationsConfirmed",
      error: "Please confirm both role expectations statements to continue.",
    };
  }
  if (ndpaConsent !== NDPA_CONSENT_OPTIONS.consent) {
    return {
      ok: false,
      field: "ndpaConsent",
      error:
        "NDPA data protection consent is required to evaluate your application and coordinate team onboarding.",
    };
  }

  return {
    ok: true,
    data: {
      fullName,
      email,
      cityState,
      profession,
      portfolioUrl: normalizeUrl(portfolioUrlRaw),
      primaryRole,
      secondChoiceRole,
      weeklyHours,
      relevantExperience,
      deadlineExample,
      tools: validTools,
      expectationsConfirmed: [...EXPECTATIONS_STATEMENTS],
      ndpaConsent,
      cvUrl: sanitizeText(input.cvUrl, 500) || undefined,
      cvFilename: sanitizeText(input.cvFilename, 200) || undefined,
      cvSize: typeof input.cvSize === "number" && input.cvSize > 0 ? input.cvSize : undefined,
      cvUploadToken: sanitizeText(input.cvUploadToken, 300) || undefined,
    },
  };
}
