
import {
  getGeminiClient,
  GEMINI_MODEL,
} from "./gemini.client.js";


interface CommentaryInput {
  innings: number;
  overNumber: number;
  ballInOver: number;
  batsmanRuns: number;
  totalRuns: number;
  isWicket: boolean;
  wicketType?: string;
  isLegalDelivery: boolean;
  totalScore: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
}

export async function generateBallCommentary(
  ball: CommentaryInput
): Promise<string> {
  const prompt = `
You are a professional cricket commentator.

Generate exactly ONE short, engaging commentary sentence
for this delivery.

Use ONLY the supplied data.
Do not invent player names, teams, player statistics,
match history, or events.

Delivery data:
${JSON.stringify(ball)}

Rules:
- Maximum 25 words.
- Be natural and exciting.
- Mention a wicket only if isWicket is true.
- Do not claim a boundary unless the supplied runs support it.
- Do not invent what happened beyond the supplied data.
- Return only the commentary sentence.
`;

const response = await getGeminiClient().models.generateContent({    model: GEMINI_MODEL,
    contents: prompt,
    config: {
        temperature: 0.4,
        maxOutputTokens: 60,
    },
    });

  const commentary = response.text?.trim();

  if (!commentary) {
    throw new Error("Gemini returned empty commentary");
  }

  return commentary.replace(/^["']|["']$/g, "");
}
