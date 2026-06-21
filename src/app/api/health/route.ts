import { NextResponse } from "next/server";
import { healthCheck } from "@/lib/db";

export async function GET() {
  try {
    await healthCheck();
    return NextResponse.json({
      status: "ok",
      auth: process.env.AWS_ROLE_ARN ? "oidc" : "static",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database health check failed";

    return NextResponse.json(
      { status: "error", message },
      { status: 503 },
    );
  }
}
