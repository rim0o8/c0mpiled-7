import { NextResponse } from "next/server";

export async function GET() {
  // Return the API key for client-side WebSocket connection
  // In production, use Deepgram's temporary key API instead
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "DEEPGRAM_API_KEY not set" }, { status: 500 });
  }
  return NextResponse.json({ apiKey });
}
