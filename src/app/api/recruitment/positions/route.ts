import { listPublicPositions } from "@/lib/recruitment/store";

export async function GET() {
  try {
    const positions = await listPublicPositions();
    return Response.json({ positions });
  } catch (error) {
    console.error("Failed to list recruitment positions:", error);
    return Response.json(
      { error: "Could not load recruitment positions right now." },
      { status: 500 },
    );
  }
}
