
import { Match } from "../../match/models/match.model.js";
import { Ball } from "../../match/models/ball.model.js";
import type { MatchContext } from "../types/ask-match.types.js";

// Retrieve match data from MongoDB
export async function getMatchContext(
  matchId: string
): Promise<MatchContext | null> {
  const match = await Match.findOne({ matchId }).lean();

  if (!match) {
    return null;
  }

  const recentBalls = await Ball.find({
    matchId,
    innings: match.innings,
  })
    .sort({ seq: -1 })
    .limit(12)
    .select(
      "seq overNumber ballInOver totalRuns isWicket isLegalDelivery"
    )
    .lean();

  const runRate =
    match.legalBalls > 0
      ? Number(
          ((match.totalRuns / match.legalBalls) * 6).toFixed(2)
        )
      : 0;

  return {
    matchId: match.matchId,
    title: match.title,
    status: match.status,
    innings: match.innings,
    battingTeam: match.battingTeam,
    bowlingTeam: match.bowlingTeam,
    totalRuns: match.totalRuns,
    wickets: match.wickets,
    legalBalls: match.legalBalls,
    runRate,
    recentBalls: recentBalls.reverse().map((ball) => ({
      seq: ball.seq,
      overNumber: ball.overNumber,
      ballInOver: ball.ballInOver,
      totalRuns: ball.totalRuns,
      isWicket: ball.isWicket,
      isLegalDelivery: ball.isLegalDelivery,
    })),
  };
}

// Answer questions using stored match data only
export async function answerMatchQuestion(
  matchId: string,
  question: string
): Promise<{ answer: string; supported: boolean }> {
  const context = await getMatchContext(matchId);

  if (!context) {
    return {
      answer: "Match not found.",
      supported: false,
    };
  }

  const q = question.toLowerCase().trim();

  console.log("ASK QUESTION:", q);

  // 1. Most recent over runs - MUST COME BEFORE GENERIC OVER CHECK
  if (
    q.includes("last over") ||
    q.includes("recent over")
  ) {
    console.log("LAST OVER CONDITION MATCHED");

    const latestBall = await Ball.findOne({
      matchId,
      innings: context.innings,
    })
      .sort({ seq: -1 })
      .select("overNumber")
      .lean();

    if (!latestBall) {
      return {
        answer: "No deliveries have been recorded yet.",
        supported: true,
      };
    }

    const overBalls = await Ball.find({
      matchId,
      innings: context.innings,
      overNumber: latestBall.overNumber,
    }).lean();

    const runs = overBalls.reduce(
      (total, ball) => total + ball.totalRuns,
      0
    );

    return {
      answer: `The most recent over (${latestBall.overNumber + 1}) has ${runs} run(s) so far.`,
      supported: true,
    };
  }

  // 2. Current score
  if (
    q.includes("current score") ||
    q.includes("team score") ||
    q.includes("scorecard") ||
    q.includes("what is the score")
  ) {
    return {
      answer: `${context.battingTeam} are ${context.totalRuns}/${context.wickets} in innings ${context.innings}.`,
      supported: true,
    };
  }

  // 3. Wickets
  if (q.includes("wicket")) {
    return {
      answer: `${context.battingTeam} have lost ${context.wickets} wicket(s).`,
      supported: true,
    };
  }

  // 4. Run rate
  if (
    q.includes("run rate") ||
    q.includes("runrate")
  ) {
    return {
      answer: `The current run rate is ${context.runRate.toFixed(2)} runs per over.`,
      supported: true,
    };
  }

  // 5. Overs and balls
  if (
    q.includes("over") ||
    q.includes("ball")
  ) {
    const completedOvers = Math.floor(context.legalBalls / 6);
    const remainingBalls = context.legalBalls % 6;

    return {
      answer: `${completedOvers}.${remainingBalls} overs have been bowled.`,
      supported: true,
    };
  }

  // 6. Unsupported questions
  return {
    answer:
      "Sorry, I cannot answer that question using the available match data.",
    supported: false,
  };
}
