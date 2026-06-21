import { NextResponse } from "next/server";
import { getDropStats } from "@/lib/reservation-engine";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;

  try {
    const stats = await getDropStats(dropId);

    if (!stats) {
      return NextResponse.json(
        { error: "Drop not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(stats);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load drop stats";

    return NextResponse.json({ error: message }, { status: 503 });
  }
}
