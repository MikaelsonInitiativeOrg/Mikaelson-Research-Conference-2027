import { randomUUID } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { db, hasDatabase } from "@/lib/db";
import {
  SEED_POSITIONS,
  isDeadlinePassed,
  isDiscontinuedPosition,
  type RecruitmentPosition,
} from "./positions";
import type { RecruitmentFormPayload } from "./form";

export interface RecruitmentPositionRow {
  id: string;
  slug: string;
  title: string;
  department: string;
  reports_to: string;
  short_description: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  deadline: string;
  status: "open" | "closed";
  published: boolean;
  sort_order: number;
  application_count?: number;
}

function parseStringArray(value: unknown): string[] {
  let current: unknown = value;
  for (let i = 0; i < 2 && typeof current === "string"; i += 1) {
    try {
      current = JSON.parse(current);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(current)) return [];
  return current.map((item) => String(item).trim()).filter(Boolean);
}

function mapPositionRow(row: RecruitmentPositionRow): RecruitmentPosition {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    department: row.department,
    reportsTo: row.reports_to,
    shortDescription: row.short_description,
    summary: row.summary,
    responsibilities: parseStringArray(row.responsibilities),
    qualifications: parseStringArray(row.qualifications),
    deadline: row.deadline,
    status: row.status === "closed" ? "closed" : "open",
    published: Boolean(row.published),
    sortOrder: Number(row.sort_order ?? 0),
    applicationCount: row.application_count !== undefined ? Number(row.application_count) : undefined,
  };
}

export async function listPublicPositions(): Promise<RecruitmentPosition[]> {
  if (!hasDatabase()) {
    return SEED_POSITIONS.filter(
      (p) => p.published && !isDiscontinuedPosition(p.slug),
    );
  }
  const sql = await db();
  const rows = await sql<RecruitmentPositionRow[]>`
    select id, slug, title, department, reports_to, short_description, summary,
           responsibilities, qualifications, deadline, status, published, sort_order
    from recruitment_positions
    where published = true
    order by sort_order asc, created_at asc
  `;
  return rows
    .map(mapPositionRow)
    .filter((p) => !isDiscontinuedPosition(p.slug));
}

export async function getPublicPositionBySlug(slug: string): Promise<RecruitmentPosition | null> {
  if (isDiscontinuedPosition(slug)) return null;
  if (!hasDatabase()) {
    return SEED_POSITIONS.find((p) => p.published && p.slug === slug) ?? null;
  }
  const sql = await db();
  const [row] = await sql<RecruitmentPositionRow[]>`
    select id, slug, title, department, reports_to, short_description, summary,
           responsibilities, qualifications, deadline, status, published, sort_order
    from recruitment_positions
    where slug = ${slug} and published = true
    limit 1
  `;
  return row ? mapPositionRow(row) : null;
}

export function isPositionAcceptingApplications(position: RecruitmentPosition): boolean {
  return (
    !isDiscontinuedPosition(position.slug) &&
    position.published &&
    position.status === "open" &&
    !isDeadlinePassed(position.deadline)
  );
}

export function makeRecruitmentReference(): string {
  return `MIRC27-R-${randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export async function hasDuplicateRecruitmentApplication(
  email: string,
  primaryRoleSlug: string,
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!hasDatabase()) {
    if (process.env.NODE_ENV === "production") return false;
    try {
      const file = path.join(process.cwd(), ".data", "recruitment.jsonl");
      const text = await readFile(file, "utf8");
      return text
        .split("\n")
        .filter(Boolean)
        .some((line) => {
          const item = JSON.parse(line) as { email?: string; primaryRole?: string };
          return (
            item.email?.toLowerCase() === normalizedEmail &&
            item.primaryRole === primaryRoleSlug
          );
        });
    } catch {
      return false;
    }
  }

  const sql = await db();
  const [existing] = await sql<{ reference: string }[]>`
    select reference
    from recruitment_applications
    where lower(email) = ${normalizedEmail}
      and position_slug = ${primaryRoleSlug}
    limit 1
  `;
  return Boolean(existing);
}

export type SaveRecruitmentResult =
  | { created: true; reference: string; createdAt: string }
  | { created: false; existingReference: string };

export async function saveRecruitmentApplication(
  reference: string,
  data: RecruitmentFormPayload,
): Promise<SaveRecruitmentResult> {
  const normalizedEmail = data.email.trim().toLowerCase();
  const createdAt = new Date().toISOString();

  if (!hasDatabase()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is not configured");
    }
    const dir = path.join(process.cwd(), ".data");
    await mkdir(dir, { recursive: true });
    await appendFile(
      path.join(dir, "recruitment.jsonl"),
      JSON.stringify({
        reference,
        ...data,
        email: normalizedEmail,
        status: "received",
        notificationStatus: "pending",
        createdAt,
      }) + "\n",
      "utf8",
    );
    return { created: true, reference, createdAt };
  }

  const sql = await db();
  return sql.begin(async (tx) => {
    const q = tx as unknown as typeof sql;
    const [existing] = await q<{ reference: string }[]>`
      select reference
      from recruitment_applications
      where lower(email) = ${normalizedEmail}
        and position_slug = ${data.primaryRole}
      limit 1
      for update
    `;
    if (existing) {
      return { created: false as const, existingReference: existing.reference };
    }

    const [inserted] = await q<{ reference: string; created_at: Date }[]>`
      insert into recruitment_applications (
        reference, position_slug, second_choice_slug, full_name, email, city_state,
        profession, portfolio_url, weekly_hours, relevant_experience, deadline_example,
        tools, expectations_confirmed, ndpa_consent, cv_url, cv_filename, cv_size,
        status, notification_status
      ) values (
        ${reference},
        ${data.primaryRole},
        ${data.secondChoiceRole},
        ${data.fullName},
        ${normalizedEmail},
        ${data.cityState},
        ${data.profession},
        ${data.portfolioUrl},
        ${data.weeklyHours},
        ${data.relevantExperience},
        ${data.deadlineExample},
        ${JSON.stringify(data.tools)}::jsonb,
        ${JSON.stringify(data.expectationsConfirmed)}::jsonb,
        true,
        ${data.cvUrl ?? ""},
        ${data.cvFilename ?? ""},
        ${data.cvSize ?? 0},
        'received',
        'pending'
      )
      returning reference, created_at
    `;

    return {
      created: true as const,
      reference: inserted.reference,
      createdAt: inserted.created_at.toISOString(),
    };
  });
}

export async function updateRecruitmentNotificationStatus(
  reference: string,
  notificationStatus: "sent" | "queued" | "failed" | "outbox",
  notificationError = "",
  attempts = 1,
): Promise<void> {
  if (!hasDatabase()) return;
  try {
    const sql = await db();
    await sql`
      update recruitment_applications
      set notification_status = ${notificationStatus},
          notification_error = ${notificationError.slice(0, 1000)},
          notification_attempts = ${attempts},
          notification_sent_at = ${notificationStatus === "sent" ? sql`now()` : null}
      where reference = ${reference}
    `;
  } catch (err) {
    console.error("Failed to update recruitment notification_status:", err);
  }
}
