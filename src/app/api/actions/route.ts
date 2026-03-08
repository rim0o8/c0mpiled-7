import { NextRequest, NextResponse } from "next/server";
import { toggleActionStatus } from "@/lib/graphiti";

export async function POST(request: NextRequest) {
  const { actionId, done } = await request.json();
  await toggleActionStatus(actionId, done);
  return NextResponse.json({ success: true });
}
