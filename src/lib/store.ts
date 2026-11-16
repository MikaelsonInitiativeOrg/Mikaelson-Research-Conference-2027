import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * Where form entries go. In local development they are appended to a
 * gitignored .data/<name>.jsonl file so the forms work end to end. No
 * production storage is connected yet, so in production this reports
 * "unavailable" and the forms tell people to email instead of pretending
 * the entry was saved.
 */
export async function saveEntry(name: "submissions" | "interest" | "tickets", entry: Record<string, unknown>) {
  if (process.env.NODE_ENV === "production") return { ok: false as const };
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  await appendFile(path.join(dir, `${name}.jsonl`), JSON.stringify({ ...entry, receivedAt: new Date().toISOString() }) + "\n");
  return { ok: true as const };
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export const countWords = (value: string) => (value.trim() ? value.trim().split(/\s+/).length : 0);
