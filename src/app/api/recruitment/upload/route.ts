import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { blobEnabled } from "@/lib/papers";
import {
  MAX_RECRUITMENT_FILE_BYTES,
  RECRUITMENT_FILE_MIME_TYPES,
  detectDocumentKind,
} from "@/lib/recruitment/form";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const UPLOAD_PATH = /^recruitment\/pending\/([a-zA-Z0-9_-]+)\.(pdf|doc|docx)$/i;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`recruitment-upload:${ip}`, 15, 15 * 60 * 1000);
  if (!limit.allowed) {
    return Response.json(
      { error: "Too many upload attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";

  // Local development fallback when BLOB_READ_WRITE_TOKEN is not configured
  if (!blobEnabled()) {
    if (process.env.NODE_ENV === "production") {
      return Response.json(
        { error: "File uploads are temporarily unavailable." },
        { status: 503 },
      );
    }
    if (!contentType.includes("multipart/form-data")) {
      return Response.json({ mode: "local-multipart" }, { status: 200 });
    }
    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "No file provided." }, { status: 400 });
    }
    if (file.size > MAX_RECRUITMENT_FILE_BYTES) {
      return Response.json({ error: "File exceeds the 10 MB limit." }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = detectDocumentKind(bytes);
    if (!kind) {
      return Response.json(
        { error: "Please upload a valid PDF, DOC, or DOCX file." },
        { status: 400 },
      );
    }
    const id = randomUUID();
    const dir = path.join(process.cwd(), ".data", "recruitment-files");
    await mkdir(dir, { recursive: true });
    const filename = `${id}.${kind}`;
    await writeFile(path.join(dir, filename), bytes);
    return Response.json({
      url: `local://recruitment-files/${filename}`,
      filename: file.name,
      size: file.size,
    });
  }

  const body = (await request.json().catch(() => null)) as HandleUploadPresignedBody | null;
  if (!body) {
    return Response.json({ error: "The upload request could not be read." }, { status: 400 });
  }

  try {
    const result = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!UPLOAD_PATH.test(pathname)) {
          throw new Error("Invalid upload path.");
        }
        const validUntil = Date.now() + 15 * 60 * 1000;
        const limits = {
          allowedContentTypes: [...RECRUITMENT_FILE_MIME_TYPES],
          maximumSizeInBytes: MAX_RECRUITMENT_FILE_BYTES,
          validUntil,
        };
        const token = await issueSignedToken({ pathname, operations: ["put"], ...limits });
        return { token, urlOptions: limits };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not initialize upload.";
    console.error("Recruitment upload refused:", message);
    return Response.json({ error: message }, { status: 400 });
  }
}
