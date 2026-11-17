import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { CONFERENCE } from "@/lib/content";
import { db, hasDatabase } from "@/lib/db";
import { sendAll, signInEmail } from "@/lib/email";
import { isEmail } from "@/lib/store";

/**
 * Admin sign-in by email link. Only the addresses in ADMIN_EMAILS (comma separated; the
 * Institute's address when unset) can sign in. A link works once and lasts 15 minutes; a session
 * lasts 7 days. The database keeps only SHA-256 hashes of links and sessions, so a copy of the
 * database cannot be used to sign in. Signing out deletes the session.
 */

const COOKIE = "mirc_admin";
const LINK_MINUTES = 15;
const SESSION_DAYS = 7;
const LINKS_PER_WINDOW = 5; // per address per LINK_MINUTES, so the form cannot be used to flood an inbox

export const adminEnabled = hasDatabase;

export function adminEmails() {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : [CONFERENCE.email.toLowerCase()];
}

const isAdminEmail = (email: string) => adminEmails().includes(email.toLowerCase());
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");

/** The address sign-in links point to. Production always uses the real domain. */
async function origin() {
  if (process.env.VERCEL_ENV === "production") return CONFERENCE.siteUrl;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Emails a sign-in link if the address is allowed. Says nothing either way, so the form does not
 * reveal which addresses can sign in.
 */
export async function sendSignInLink(email: string) {
  const address = email.trim().toLowerCase();
  if (!isEmail(address) || !isAdminEmail(address)) return;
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
  if (!row || !isAdminEmail(row.email)) return false;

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
export const getAdmin = cache(async (): Promise<string | null> => {
  // The cookie is read first, always, so every admin page renders per request and is never built as static.
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id || !hasDatabase()) return null;
  const sql = await db();
  const [row] = await sql<{ email: string }[]>`
    select email from admin_sessions where id_hash = ${hash(id)} and expires_at > now()`;
  return row && isAdminEmail(row.email) ? row.email : null;
});

/** For admin pages and actions: the admin's email, or a redirect to sign in. */
export async function requireAdmin() {
  const email = await getAdmin();
  if (!email) redirect("/admin/sign-in");
  return email;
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
