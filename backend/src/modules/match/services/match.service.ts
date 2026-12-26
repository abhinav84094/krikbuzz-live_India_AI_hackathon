
import mongoose from "mongoose";

import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";

import {
  processBall,
  checkInningsCompletion,
  hasReachedTarget,
  MATCH_FORMAT_RULES,
  BallInput,
} from "./scoring.service.js";

import { processCommentaryInBackground } from "../../ai/services/commentary.processor.js";
import {
  broadcastBall,
  broadcastLifecycleEvent,
} from "../../realtime/websocket.server.js";
import { evaluateOverPredictions } from "../../prediction/services/evaluation.service.js";

const INNINGS_BREAK_DURATION_MS = 30 * 60 * 1000;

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

      if (
        match.lifecycleStatus === "innings_break" ||
        match.lifecycleStatus === "completed" ||
        match.lifecycleStatus === "abandoned"
      ) {
        throw new Error("The current innings is not accepting deliveries");
      }

      // Maintain one global sequence across both innings.
      const lastBall = await Ball.findOne({ matchId })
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

      // Update the main match score.
      match.totalRuns = scoreResult.score.totalRuns;
      match.wickets = scoreResult.score.wickets;
      match.legalBalls = scoreResult.score.legalBalls;

      const now = new Date();

      // IMPORTANT: Synchronize inningsHistory after EVERY delivery.
      // This keeps the innings scorecard consistent with the main scoreboard.
      let currentHistory = match.inningsHistory.find(
        (item) => item.inningsNumber === match.innings
      );

      if (!currentHistory) {
        currentHistory = {
          inningsNumber: match.innings,
          battingTeam: match.battingTeam,
          bowlingTeam: match.bowlingTeam,
          totalRuns: 0,
          wickets: 0,
          legalBalls: 0,
          status: "live",
          startedAt: now,
          declared: false,
        };

        match.inningsHistory.push(currentHistory);
      }

      currentHistory.totalRuns = match.totalRuns;
      currentHistory.wickets = match.wickets;
      currentHistory.legalBalls = match.legalBalls;
      currentHistory.status = "live";

      if (!currentHistory.startedAt) {
        currentHistory.startedAt = match.actualStartAt || now;
      }

      const inningsCompletion = checkInningsCompletion({
        format: match.format,
        score: scoreResult.score,
      });

      // Only the second innings can complete a T20/ODI chase.
      const targetReached =
        match.innings === 2 &&
        match.target !== undefined &&
        hasReachedTarget(scoreResult.score.totalRuns, match.target);

      let lifecycleEvent: any = null;

      // Successful chase: complete immediately.
      if (targetReached) {
        const wicketsRemaining = Math.max(0, 10 - match.wickets);

        match.status = "completed";
        match.lifecycleStatus = "completed";
        match.completedAt = now;
        match.winner = match.battingTeam;
        match.result = `${match.battingTeam} won by ${wicketsRemaining} wickets`;

        currentHistory.status = "completed";
        currentHistory.completedAt = now;

        lifecycleEvent = {
          type: "match_completed",
          matchId,
          innings: match.innings,
          reason: "target_reached",
          winner: match.winner,
          result: match.result,
        };
      } else if (inningsCompletion.isComplete) {
        // Preserve the final score of the completed innings.
        currentHistory.totalRuns = match.totalRuns;
        currentHistory.wickets = match.wickets;
        currentHistory.legalBalls = match.legalBalls;
        currentHistory.status = "completed";
        currentHistory.completedAt = now;

        const maximumInnings = MATCH_FORMAT_RULES[match.format].maxInnings;

        if (match.innings >= maximumInnings) {
          // Second innings finished without reaching the target.
          const firstInnings = match.inningsHistory.find(
            (item) => item.inningsNumber === 1
          );

          const firstInningsRuns = firstInnings?.totalRuns ?? 0;
          const secondInningsRuns = match.totalRuns;

          match.status = "completed";
          match.lifecycleStatus = "completed";
          match.completedAt = now;

          if (secondInningsRuns === firstInningsRuns) {
            match.winner = undefined;
            match.result = "Match tied";
          } else {
            const runsMargin = firstInningsRuns - secondInningsRuns;
            match.winner = firstInnings?.battingTeam ?? undefined;
            match.result = `${match.winner} won by ${runsMargin} runs`;
          }

          lifecycleEvent = {
            type: "match_completed",
            matchId,
            innings: match.innings,
            reason: inningsCompletion.reason,
            winner: match.winner,
            result: match.result,
          };
        } else {
          // First innings finished: set target and begin the break.
          const breakEndsAt = new Date(
            now.getTime() + INNINGS_BREAK_DURATION_MS
          );

          match.target = match.totalRuns + 1;
          match.lifecycleStatus = "innings_break";
          match.inningsBreakEndsAt = breakEndsAt;

          lifecycleEvent = {
            type: "innings_completed",
            matchId,
            innings: match.innings,
            reason: inningsCompletion.reason,
            score: {
              totalRuns: match.totalRuns,
              wickets: match.wickets,
              legalBalls: match.legalBalls,
            },
            target: match.target,
            nextInnings: match.innings + 1,
            breakEndsAt,
          };
        }
      }

      await match.save({ session });

      result = {
        ball,
        score: scoreResult.score,
        runRate: scoreResult.runRate,
        completedOver,
        inningsCompletion,
        targetReached,
        lifecycleEvent,
      };
    });

    if (!result) {
      throw new Error("Ball processing failed");
    }

    // Broadcast the committed ball first.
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

    // Commentary must never block the live feed.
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

    // Evaluate predictions after an over is completed.
    if (
      result.completedOver !== null &&
      result.completedOver !== undefined
    ) {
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
      } catch (error) {
        console.error("Prediction evaluation failed:", error);
      }
    }

    if (result.lifecycleEvent) {
      broadcastLifecycleEvent(result.lifecycleEvent);

      console.log(
        `[${matchId}] Lifecycle event:`,
        result.lifecycleEvent
      );
    }

    return result;
  } finally {
    await session.endSession();
  }
}
