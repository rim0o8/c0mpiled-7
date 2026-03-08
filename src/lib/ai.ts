import Anthropic from "@anthropic-ai/sdk";
import type { ExtractionResult } from "./types";

const client = new Anthropic();

export async function extractFromMemo(rawText: string): Promise<ExtractionResult> {
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are an assistant that extracts information from conversation notes. Extract information from the following conversation note and return it in JSON format.

Conversation note:
${rawText}

Return in the following JSON format (JSON only, no other text):
{
  "persons": [{"name": "Full Name", "company": "Company (if known)", "title": "Title (if known)"}],
  "summary": "Summary of the conversation (2-3 sentences)",
  "topics": ["topic1", "topic2"],
  "interests": ["their interest 1", "their interest 2"],
  "nextAction": "What to do next"
}

Notes:
- Include all people mentioned in the note (exclude the note author)
- Set company/title to null if unknown
- Suggest one specific action for nextAction
- Respond in English`,
      },
    ],
  });

  const text =
    message.content[0].type === "text" ? message.content[0].text : "";

  // Extract JSON from response (handle potential markdown code blocks)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Failed to extract JSON from AI response");
  }

  const result = JSON.parse(jsonMatch[0]) as ExtractionResult;

  // Ensure arrays
  result.persons = result.persons || [];
  result.topics = result.topics || [];
  result.interests = result.interests || [];
  result.nextAction = result.nextAction || "";
  result.summary = result.summary || "";

  return result;
}
