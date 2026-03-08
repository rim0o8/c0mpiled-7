import { NextResponse } from "next/server";
import { clearAndReseed } from "@/lib/seed";

export async function GET() {
  await clearAndReseed();
  return NextResponse.json({ success: true, message: "Neo4j graph reseeded" });
}
