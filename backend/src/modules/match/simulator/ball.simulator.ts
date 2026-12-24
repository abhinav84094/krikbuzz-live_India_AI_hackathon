import { processMatchBall } from "../services/match.service.js";
import { BallInput } from "../services/scoring.service.js";

const MATCH_ID = "demo";
const INTERVAL = 20000;

const activeSimulators = new Map<string, NodeJS.Timeout>();

function generateRandomBall(): BallInput {
  const random = Math.random();

  const extras = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalty: 0,
  };

  // Wide delivery
  if (random < 0.05) {
    extras.wides = 1;

    return {
      batsmanRuns: 0,
      extras,
      isWicket: false,
    };
  }

  // No-ball delivery
  if (random < 0.09) {
    extras.noBalls = 1;

    return {
      batsmanRuns: Math.random() < 0.3 ? 4 : 0,
      extras,
      isWicket: false,
    };
  }

  // Normal delivery
  const outcomes = [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 6];

  const batsmanRuns =
    outcomes[Math.floor(Math.random() * outcomes.length)];

  const isWicket = Math.random() < 0.04;

  return {
    batsmanRuns,
    extras,
    isWicket,
    wicketType: isWicket ? "bowled" : undefined,
  };
}

export function startBallSimulator(matchId = MATCH_ID) {
  if (activeSimulators.has(matchId)) {
    throw new Error("Simulator is already running");
  }

  const interval = setInterval(async () => {
    try {
      const ball = generateRandomBall();

      const result = await processMatchBall(matchId, ball);

      console.log(
        `[${matchId}] ${result.ball.seq} | Score: ${result.score.totalRuns}/${result.score.wickets}`
      );
    } catch (error) {
      console.error("Simulator error:", error);

      stopBallSimulator(matchId);
    }
  }, INTERVAL);

  activeSimulators.set(matchId, interval);

  return {
    message: "Ball simulator started",
    matchId,
  };
}

export function stopBallSimulator(matchId = MATCH_ID) {
  const interval = activeSimulators.get(matchId);

  if (!interval) {
    return {
      message: "Simulator is not running",
    };
  }

  clearInterval(interval);
  activeSimulators.delete(matchId);

  return {
    message: "Ball simulator stopped",
    matchId,
  };
}                                       