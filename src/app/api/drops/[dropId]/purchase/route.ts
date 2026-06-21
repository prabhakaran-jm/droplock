import { NextResponse } from "next/server";
import {
  attemptReservation,
  DropNotFoundError,
} from "@/lib/reservation-engine";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;

  try {
    const outcome = await attemptReservation(dropId);

    if (outcome.soldOut) {
      return NextResponse.json(
        {
          success: false,
          message: "Sold out — reservation rejected at capacity",
          occRetries: outcome.occRetries,
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Purchase confirmed — inventory reserved globally",
        orderId: outcome.orderId,
        bucketId: outcome.bucketId,
        occRetries: outcome.occRetries,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof DropNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Purchase failed";

    return NextResponse.json(
      { success: false, message },
      { status: 503 },
    );
  }
}
