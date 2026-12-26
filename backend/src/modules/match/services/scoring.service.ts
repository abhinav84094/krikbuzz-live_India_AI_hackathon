
export type MatchFormat = "T20" | "ODI" | "TEST";

export interface BallInput {
  batsmanRuns: number;

  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalty: number;
  };

  isWicket: boolean;
  wicketType?: string;
}

export interface ScoreState {
  totalRuns: number;
  wickets: number;
  legalBalls: number;
}

export interface BallResult {
  totalRuns: number;
  isLegalDelivery: boolean;
  overNumber: number;
  ballInOver: number;
  runRate: number;
  score: ScoreState;
}

export interface InningsRules {
  maxOvers: number | null;
  maxWickets: number;
  maxInnings: number;
}

export interface InningsCompletionInput {
  format: MatchFormat;
  score: ScoreState;
  declared?: boolean;
}

export interface InningsCompletionResult {
  isComplete: boolean;
  reason: "all_out" | "overs_completed" | "declared" | null;
}

export const MATCH_FORMAT_RULES: Record<MatchFormat, InningsRules> = {
  T20: {
    maxOvers: 20,
    maxWickets: 10,
    maxInnings: 2,
  },
  ODI: {
    maxOvers: 50,
    maxWickets: 10,
    maxInnings: 2,
  },
  TEST: {
    maxOvers: null,
    maxWickets: 10,
    maxInnings: 4,
  },
};

export function processBall(
  ball: BallInput,
  currentScore: ScoreState
): BallResult {
  const {
    batsmanRuns,
    extras,
    isWicket,
  } = ball;

  const totalExtras =
    extras.wides +
    extras.noBalls +
    extras.byes +
    extras.legByes +
    extras.penalty;

  const totalRuns = batsmanRuns + totalExtras;

  // Wides and no-balls do not count as legal deliveries.
  const isLegalDelivery =
    extras.wides === 0 &&
    extras.noBalls === 0;

  const legalBalls =
    currentScore.legalBalls +
    (isLegalDelivery ? 1 : 0);

  const updatedRuns =
    currentScore.totalRuns + totalRuns;

  const updatedWickets =
    currentScore.wickets + (isWicket ? 1 : 0);

  const overNumber = Math.floor(legalBalls / 6);
  const ballInOver = legalBalls % 6;

  const runRate =
    legalBalls > 0
      ? Number(
          (updatedRuns / (legalBalls / 6)).toFixed(2)
        )
      : 0;

  return {
    totalRuns,
    isLegalDelivery,
    overNumber,
    ballInOver,
    runRate,
    score: {
      totalRuns: updatedRuns,
      wickets: updatedWickets,
      legalBalls,
    },
  };
}

/**
 * Returns the maximum legal balls allowed in an innings.
 * Test matches have no fixed over limit.
 */
export function getMaximumLegalBalls(
  format: MatchFormat
): number | null {
  const maxOvers = MATCH_FORMAT_RULES[format].maxOvers;

  return maxOvers === null ? null : maxOvers * 6;
}

/**
 * Determines whether an innings has ended.
 */
export function checkInningsCompletion(
  input: InningsCompletionInput
): InningsCompletionResult {
  const { format, score, declared = false } = input;

  const rules = MATCH_FORMAT_RULES[format];

  if (score.wickets >= rules.maxWickets) {
    return {
      isComplete: true,
      reason: "all_out",
    };
  }

  if (declared && format === "TEST") {
    return {
      isComplete: true,
      reason: "declared",
    };
  }

  const maximumBalls = getMaximumLegalBalls(format);

  if (
    maximumBalls !== null &&
    score.legalBalls >= maximumBalls
  ) {
    return {
      isComplete: true,
      reason: "overs_completed",
    };
  }

  return {
    isComplete: false,
    reason: null,
  };
}

/**
 * Checks whether the batting team has reached the target.
 * Target represents the total runs required to win.
 */
export function hasReachedTarget(
  totalRuns: number,
  target?: number
): boolean {
  if (target === undefined) {
    return false;
  }

  return totalRuns >= target;
}
