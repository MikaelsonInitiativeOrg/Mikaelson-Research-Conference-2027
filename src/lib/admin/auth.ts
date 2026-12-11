import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { CONFERENCE } from "@/lib/content";
import { db, hasDatabase } from "@/lib/db";
import { sendAll, signInEmail } from "@/lib/email";
import { origin } from "@/lib/origin";
import { isEmail } from "@/lib/store";

/**
 * Admin sign-in by email link. Owners are the addresses in ADMIN_EMAILS (comma separated; the
 * Institute's address when unset); owners add everyone else on the Team access page, which stores
 * them in admin_users. Only those addresses can sign in. A link works once and lasts 15 minutes; a session
 * lasts 7 days. The database keeps only SHA-256 hashes of links and sessions, so a copy of the
 * database cannot be used to sign in. Signing out deletes the session.
 */

const COOKIE = "mirc_admin";
const LINK_MINUTES = 15;
const SESSION_DAYS = 7;
const LINKS_PER_WINDOW = 5; // per address per LINK_MINUTES, so the form cannot be used to flood an inbox

export const adminEnabled = hasDatabase;

// "super_admin" sees everything. "recruitment" admins used to run team recruitment; recruitment has
// closed, so this role now sees only the Volunteers screen (shown as "Volunteers only").
export type AdminRole = "super_admin" | "recruitment";
export const ADMIN_ROLES: readonly { id: AdminRole; label: string; hint: string }[] = [
  { id: "super_admin", label: "Full access", hint: "Papers, reviewers, tickets, volunteers, the interest list and Team access" },
  { id: "recruitment", label: "Volunteers only", hint: "The Volunteers screen and its activity" },
];

export interface AdminSession {
  email: string;
  role: AdminRole;
}

const DEFAULT_RECRUITMENT_ADMIN = "juwon@mikaelsoninitiative.org";

export function adminEmails() {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : [CONFERENCE.email.toLowerCase()];
}

export function recruitmentAdminEmails() {
  const list = (process.env.RECRUITMENT_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : [DEFAULT_RECRUITMENT_ADMIN];
}

/** Addresses set in the environment. They cannot be changed or removed from inside the admin. */
export function fixedRole(email: string): AdminRole | null {
  const lower = email.trim().toLowerCase();
  if (adminEmails().includes(lower)) return "super_admin";
  if (recruitmentAdminEmails().includes(lower)) return "recruitment";
  return null;
}

export async function roleForEmail(email: string): Promise<AdminRole | null> {
  const lower = email.trim().toLowerCase();
  const fixed = fixedRole(lower);
  if (fixed === "super_admin") return fixed;
  const sql = await db();
  const [row] = await sql<{ role: AdminRole }[]>`select role from admin_users where email = ${lower}`;
  return row?.role ?? fixed;
}

const isAdminEmail = async (email: string) => (await roleForEmail(email)) !== null;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");


/**
 * Emails a sign-in link if the address is allowed. Says nothing either way, so the form does not
 * reveal which addresses can sign in.
 */
export async function sendSignInLink(email: string) {
  const address = email.trim().toLowerCase();
  if (!isEmail(address) || !(await isAdminEmail(address))) return;
  const sql = await db();
  await sql`delete from admin_tokens where expires_at < now()`;
  const [{ count }] = await sql<{ count: number }[]>`
    select count(*)::int as count from admin_tokens
    where email = ${address} and created_at > now() - make_interval(mins => ${LINK_MINUTES})`;
  if (count >= LINKS_PER_WINDOW) return;

  const secret = token();
  await sql`
    insert into admin_tokens (token_hash, email, expires_at)
    values (${hash(secret)}, ${address}, now() + make_interval(mins => ${LINK_MINUTES}))`;
  await sendAll([signInEmail(address, `${await origin()}/admin/sign-in/confirm?token=${secret}`)]);
}

/** Uses a sign-in link once and starts a session. Returns false if the link is wrong, used or expired. */
export async function redeemSignInLink(secret: string) {
  if (!secret) return false;
  const sql = await db();
  const [row] = await sql<{ email: string }[]>`
    delete from admin_tokens where token_hash = ${hash(secret)} and expires_at > now() returning email`;
  if (!row || !(await isAdminEmail(row.email))) return false;

  const id = token();
  await sql`delete from admin_sessions where expires_at < now()`;
  await sql`
    insert into admin_sessions (id_hash, email, expires_at)
    values (${hash(id)}, ${row.email}, now() + make_interval(days => ${SESSION_DAYS}))`;
  await logAdmin(row.email, "Signed in");
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return true;
}

/** The signed-in admin's email, or null. Also checks the address is still on the list. */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  // The cookie is read first, always, so every admin page renders per request and is never built as static.
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id || !hasDatabase()) return null;
  const sql = await db();
  const [row] = await sql<{ email: string }[]>`
    select email from admin_sessions where id_hash = ${hash(id)} and expires_at > now()`;
  if (!row) return null;
  const role = await roleForEmail(row.email);
  return role ? { email: row.email, role } : null;
});

export const getAdmin = cache(async (): Promise<string | null> => {
  return (await getAdminSession())?.email ?? null;
});

/** For admin pages and actions: the admin session, or a redirect to sign in / allowed section. */
export async function requireAdminSession(requiredRole?: AdminRole): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/sign-in");
  if (requiredRole === "super_admin" && session.role !== "super_admin") {
    redirect("/admin?s=volunteers");
  }
  return session;
}

/** For admin pages and actions: the admin's email, or a redirect to sign in. */
export async function requireAdmin(requiredRole?: AdminRole) {
  return (await requireAdminSession(requiredRole)).email;
}

export async function endSession() {
  const store = await cookies();
  const id = store.get(COOKIE)?.value;
  if (id && hasDatabase()) {
    const sql = await db();
    await sql`delete from admin_sessions where id_hash = ${hash(id)}`;
  }
  store.delete({ name: COOKIE, path: "/admin" });
}

export async function logAdmin(email: string, action: string, reference = "", detail = "") {
  const sql = await db();
  await sql`insert into admin_log (email, action, reference, detail) values (${email}, ${action}, ${reference}, ${detail})`;
}
