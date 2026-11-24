import { VOLUNTEER_ROLES } from "@/lib/content";

/** Shared rules for volunteer applications: the form checks these, and the API checks them again. */

export const MAX_CV_BYTES = 4 * 1024 * 1024; // under Vercel's 4.5 MB request limit, with room for the form
export const CV_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};
export const CV_ACCEPT = ".pdf,.doc,.docx," + Object.keys(CV_TYPES).join(",");

export const MIN_LONG_ANSWER = 20;

/** The first bytes of each allowed CV type, so a renamed file is not accepted. */
export function cvKind(bytes: Uint8Array): "pdf" | "doc" | "docx" | null {
  const hex = Array.from(bytes.slice(0, 4), (b) => b.toString(16).padStart(2, "0")).join("");
  if (hex === "25504446") return "pdf"; // %PDF
  if (hex === "504b0304") return "docx"; // zip, which .docx is
  if (hex === "d0cf11e0") return "doc"; // old Word
  return null;
}

/** "Tech & AV", or "Other: what they wrote". */
export const roleName = (role: string, custom: string) =>
  role === "other" ? `Other: ${custom}` : (VOLUNTEER_ROLES.find((r) => r.id === role)?.label ?? role);
