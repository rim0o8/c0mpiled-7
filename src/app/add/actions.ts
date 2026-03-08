"use server";

import { extractFromMemo } from "@/lib/ai";
import { ingestMemo } from "@/lib/graphiti";
import { redirect } from "next/navigation";
import { nowJST } from "@/lib/date";
import type { ExtractionResult } from "@/lib/types";

export async function analyzeMemory(formData: FormData): Promise<ExtractionResult> {
  const rawText = formData.get("rawText") as string;

  if (!rawText || !rawText.trim()) {
    throw new Error("Please enter a conversation note");
  }

  return extractFromMemo(rawText);
}

export async function saveMemory(formData: FormData) {
  const rawText = formData.get("rawText") as string;
  const timestamp = formData.get("timestamp") as string;
  const location = formData.get("location") as string;
  const latitudeStr = formData.get("latitude") as string | null;
  const longitudeStr = formData.get("longitude") as string | null;
  const extractionJson = formData.get("extraction") as string;

  if (!rawText || !rawText.trim()) {
    throw new Error("Please enter a conversation note");
  }

  const extraction: ExtractionResult = JSON.parse(extractionJson);
  const now = timestamp || nowJST();
  const latitude = latitudeStr ? parseFloat(latitudeStr) : null;
  const longitude = longitudeStr ? parseFloat(longitudeStr) : null;

  const episodeId = await ingestMemo({
    rawText,
    timestamp: now,
    location: location || null,
    latitude,
    longitude,
    extraction,
  });

  redirect(`/episodes/${episodeId}`);
}
