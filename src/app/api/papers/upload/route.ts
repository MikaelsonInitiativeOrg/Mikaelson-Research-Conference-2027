import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { MAX_PAPER_BYTES, PAPER_PATH, blobEnabled, paperForKey } from "@/lib/papers";

/**
 * Gives an author's browser a short-lived, presigned address to upload their full paper straight
 * to the private Blob store, so large PDFs never pass through this function. The address works
 * only for one PDF, under that paper's folder, up to the size limit, for 15 minutes, and only
 * with a current upload link for an accepted paper.
 */
export async function POST(request: Request) {
  if (!blobEnabled()) return Response.json({ error: "Paper uploads are not switched on yet." }, { status: 503 });
  const body = (await request.json().catch(() => null)) as HandleUploadPresignedBody | null;
  if (!body) return Response.json({ error: "The upload could not be read." }, { status: 400 });

  try {
    const result = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname, clientPayload) => {
        const { reference, key } = JSON.parse(clientPayload ?? "{}") as { reference?: string; key?: string };
        const match = PAPER_PATH.exec(pathname);
        if (!match || match[1] !== reference) throw new Error("That is not a valid place to upload this paper.");
        if (!(await paperForKey(reference, key ?? ""))) throw new Error("This upload link has expired or been replaced.");

        const validUntil = Date.now() + 15 * 60 * 1000;
        const limits = { allowedContentTypes: ["application/pdf"], maximumSizeInBytes: MAX_PAPER_BYTES, validUntil };
        const token = await issueSignedToken({ pathname, operations: ["put"], ...limits });
        return { token, urlOptions: limits };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The upload could not be started.";
    console.error("Paper upload refused:", message);
    return Response.json({ error: message }, { status: 400 });
  }
}
