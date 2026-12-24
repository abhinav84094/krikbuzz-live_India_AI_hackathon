import mongoose from "mongoose";
import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import { processCommentaryInBackground } from "../../ai/services/commentary.processor.js";

import {
  processBall,
  BallInput,
} from "./scoring.service.js";

import { broadcastBall } from "../../realtime/websocket.server.js";

import { evaluateOverPredictions } from "../../prediction/services/evaluation.service.js";

export async function processMatchBall(
  matchId: string,
  ballInput: BallInput
) {
  const session = await mongoose.startSession();

  try {
    let result: any;

    // Step 1: Database transaction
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

      const previousOver = Math.floor(match.legalBalls / 6);
      const newOver = Math.floor(scoreResult.score.legalBalls / 6);

      const completedOver =
        scoreResult.isLegalDelivery && newOver > previousOver
          ? previousOver
          : null;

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
        completedOver,
      };
    });

    // Step 2: Transaction successfully committed.
    // Now broadcast the ball to connected fans.

    if (result) {
      broadcastBall({
        type: "ball",
        matchId: result.ball.matchId,
        seq: result.ball.seq,

        innings: result.ball.innings,
        overNumber: result.ball.overNumber,
        ballInOver: result.ball.ballInOver,

        batsmanRuns: result.ball.batsmanRuns,
        extras: result.ball.extras,

        totalRuns: result.ball.totalRuns,
        isWicket: result.ball.isWicket,
        isLegalDelivery: result.ball.isLegalDelivery,

        score: result.score,
        runRate: result.runRate,
      });



      // Step 3: Generate AI commentary asynchronously.
      // This must never block the live ball broadcast.

      void processCommentaryInBackground({
        matchId,
        innings: result.ball.innings,
        seq: result.ball.seq,
        ball: {
          overNumber: result.ball.overNumber,
          ballInOver: result.ball.ballInOver,
          batsmanRuns: result.ball.batsmanRuns,
          totalRuns: result.ball.totalRuns,
          isWicket: result.ball.isWicket,
          wicketType: result.ball.wicketType,
          isLegalDelivery: result.ball.isLegalDelivery,
          totalScore: result.score.totalRuns,
          wickets: result.score.wickets,
          legalBalls: result.score.legalBalls,
          runRate: result.runRate,
        },
      });

      
    }

    

    if (result?.completedOver !== null && result?.completedOver !== undefined) {
      try {
        const overBalls = await Ball.find({
          matchId,
          innings: result.ball.innings,
          overNumber: result.completedOver,
        });

        const actualRuns = overBalls.reduce(
          (total, ball) => total + ball.totalRuns,
          0
        );

        await evaluateOverPredictions(
          matchId,
          result.ball.innings,
          result.completedOver + 1,
          actualRuns
        );

        console.log(
          `[${matchId}] Over ${result.completedOver + 1} completed. Predictions evaluated.`
        );
      } catch (error) {
        console.error("Prediction evaluation failed:", error);
      }
    }

    return result;

  } finally {
    await session.endSession();
  }
}