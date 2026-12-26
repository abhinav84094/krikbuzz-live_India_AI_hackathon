
import { processMatchBall } from "../services/match.service.js";
import { BallInput } from "../services/scoring.service.js";

const DEFAULT_MATCH_ID = "demo";
const INTERVAL_MS = 30000;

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

  if (random < 0.05) {
    extras.wides = 1;

    return {
      batsmanRuns: 0,
      extras,
      isWicket: false,
    };
  }

  if (random < 0.09) {
    extras.noBalls = 1;

    return {
      batsmanRuns: Math.random() < 0.3 ? 4 : 0,
      extras,
      isWicket: false,
    };
  }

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

export function isSimulatorRunning(matchId: string): boolean {
  return activeSimulators.has(matchId);
}

export function startBallSimulator(matchId = DEFAULT_MATCH_ID) {
  if (activeSimulators.has(matchId)) {
    throw new Error("Simulator is already running");
  }

  let stopped = false;

  const runNextBall = async () => {
    if (stopped) return;

    try {
      const result = await processMatchBall(
        matchId,
        generateRandomBall()
      );

      console.log(
        `[${matchId}] Innings ${result.ball.innings} | ` +
        `Seq ${result.ball.seq} | ` +
        `${result.score.totalRuns}/${result.score.wickets}`
      );

      if (
        result.lifecycleEvent?.type === "innings_completed" ||
        result.lifecycleEvent?.type === "match_completed"
      ) {
        stopBallSimulator(matchId);
        return;
      }

      if (!stopped) {
        const timeout = setTimeout(runNextBall, INTERVAL_MS);
        activeSimulators.set(matchId, timeout);
      }
    } catch (error) {
      console.error(`[${matchId}] Simulator error:`, error);
      stopBallSimulator(matchId);
    }
  };

  const initialTimeout = setTimeout(runNextBall, INTERVAL_MS);

  activeSimulators.set(matchId, initialTimeout);

  return {
    message: "Ball simulator started",
    matchId,
  };
}

export function stopBallSimulator(matchId = DEFAULT_MATCH_ID) {
  const timeout = activeSimulators.get(matchId);

  if (timeout) {
    clearTimeout(timeout);
    activeSimulators.delete(matchId);
  }

  return {
    message: "Ball simulator stopped",
    matchId,
  };
}
