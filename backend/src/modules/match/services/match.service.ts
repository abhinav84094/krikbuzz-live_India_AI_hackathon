import mongoose from "mongoose";
import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import {
  processBall,
  BallInput,
} from "./scoring.service.js";

export async function processMatchBall(
  matchId: string,
  ballInput: BallInput
) {
  const session = await mongoose.startSession();

  try {
    let result: any;

    await session.withTransaction(async () => {
      const match = await Match.findOne({ matchId }).session(session);

      if (!match) {
        throw new Error("Match not found");
      }

      if (match.status !== "live") {
        throw new Error("Match is not live");
      }

      const lastBall = await Ball.findOne({
        matchId,
        innings: match.innings,
      })
        .sort({ seq: -1 })
        .session(session);

      const nextSeq = (lastBall?.seq ?? 0) + 1;

      const scoreResult = processBall(ballInput, {
        totalRuns: match.totalRuns,
        wickets: match.wickets,
        legalBalls: match.legalBalls,
      });

      const ball = new Ball({
        matchId,
        innings: match.innings,
        seq: nextSeq,

        overNumber: Math.floor(match.legalBalls / 6),
        ballInOver: (match.legalBalls % 6) + 1,

        batsmanRuns: ballInput.batsmanRuns,
        extras: ballInput.extras,

        totalRuns: scoreResult.totalRuns,
        isWicket: ballInput.isWicket,
        wicketType: ballInput.wicketType,

        isLegalDelivery: scoreResult.isLegalDelivery,
      });

      await ball.save({ session });

      match.totalRuns = scoreResult.score.totalRuns;
      match.wickets = scoreResult.score.wickets;
      match.legalBalls = scoreResult.score.legalBalls;

      await match.save({ session });

      result = {
        ball,
        score: scoreResult.score,
        runRate: scoreResult.runRate,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}