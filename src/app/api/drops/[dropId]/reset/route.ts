import { NextResponse } from "next/server";
import {
  DropNotFoundError,
  resetDemoDrop,
} from "@/lib/reservation-engine";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;

  try {
    const stats = await resetDemoDrop(dropId);
    return NextResponse.json({ stats });
  } catch (error) {
    if (error instanceof DropNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    const message =
      error instanceof Error ? error.message : "Reset failed";

    return NextResponse.json({ error: message }, { status: 503 });
  }
}
