import { NextResponse } from "next/server";
import {
  CompareNotAllowedError,
  runCompareBurst,
} from "@/lib/compare-burst";
import { DropNotFoundError } from "@/lib/reservation-engine";

export const maxDuration = 300;

const MAX_BUYERS = 5000;

function parseBuyers(body: unknown): number | null {
  if (!body || typeof body !== "object") return null;

  const buyers = (body as { buyers?: unknown }).buyers;
  if (typeof buyers !== "number" || !Number.isInteger(buyers)) return null;
  if (buyers <= 0 || buyers > MAX_BUYERS) return null;

  return buyers;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const buyers = parseBuyers(body);
  if (buyers === null) {
    return NextResponse.json(
      {
        error: `buyers must be a positive integer between 1 and ${MAX_BUYERS}`,
      },
      { status: 400 },
    );
  }

  try {
    const result = await runCompareBurst(dropId, buyers);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DropNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    if (error instanceof CompareNotAllowedError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    const message =
      error instanceof Error ? error.message : "Comparison failed";

    return NextResponse.json({ error: message }, { status: 503 });
  }
}
