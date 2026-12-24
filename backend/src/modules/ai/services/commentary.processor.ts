
import { Commentary } from "../models/commentary.model.js";
import { generateBallCommentary } from "./commentary.service.js";
import { broadcastCommentary } from "../../realtime/websocket.server.js";

interface ProcessCommentaryInput {
  matchId: string;
  innings: number;
  seq: number;
  ball: {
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
  };
}

export async function processCommentaryInBackground(
  input: ProcessCommentaryInput
): Promise<void> {
  const { matchId, innings, seq, ball } = input;

  try {
    const record = await Commentary.findOneAndUpdate(
      { matchId, innings, seq },
      {
        $setOnInsert: {
          matchId,
          innings,
          seq,
          status: "pending",
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    // Avoid generating duplicate commentary.
    if (record.status === "generated") return;

    const text = await generateBallCommentary({
      innings,
      ...ball,
    });

    await Commentary.findOneAndUpdate(
      { matchId, innings, seq },
      {
        $set: {
          text,
          status: "generated",
        },
        $unset: { error: 1 },
      }
    );

    broadcastCommentary({
      type: "commentary",
      matchId,
      data: {
        innings,
        seq,
        text,
      },
    });
  } catch (error) {
    console.error("Commentary generation failed:", {
      matchId,
      innings,
      seq,
      error,
    });

    await Commentary.findOneAndUpdate(
      { matchId, innings, seq },
      {
        $set: {
          status: "failed",
          error: "Commentary generation failed",
        },
      },
      { upsert: true }
    ).catch((dbError) => {
      console.error("Failed to save commentary error:", dbError);
    });
  }
}
