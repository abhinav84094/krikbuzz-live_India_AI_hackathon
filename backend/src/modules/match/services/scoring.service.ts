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

export function processBall(
  ball: BallInput,
  currentScore: ScoreState
): BallResult {

  const {
    batsmanRuns,
    extras,
    isWicket,
  } = ball;

  // Calculate extras
  const totalExtras =
    extras.wides +
    extras.noBalls +
    extras.byes +
    extras.legByes +
    extras.penalty;

  // Total runs scored on this delivery
  const totalRuns = batsmanRuns + totalExtras;

  // Wide and no-ball are illegal deliveries
  const isLegalDelivery =
    extras.wides === 0 &&
    extras.noBalls === 0;

  // Calculate updated legal balls
  const legalBalls =
    currentScore.legalBalls +
    (isLegalDelivery ? 1 : 0);

  // Calculate updated score
  const updatedRuns =
    currentScore.totalRuns + totalRuns;

  const updatedWickets =
    currentScore.wickets + (isWicket ? 1 : 0);

  // Calculate overs
  const overNumber = Math.floor(legalBalls / 6);

  const ballInOver = legalBalls % 6;

  // Calculate run rate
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