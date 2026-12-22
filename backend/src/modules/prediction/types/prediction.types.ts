
export const PREDICTION_BUCKETS = [
  "0-5",
  "6-10",
  "11+",
] as const;

export type PredictionBucket =
  (typeof PREDICTION_BUCKETS)[number];

export interface CreatePredictionInput {
  matchId: string;
  innings: number;
  overNumber: number;
  predictedBucket: PredictionBucket;
}

export interface PredictionResult {
  userId: string;
  matchId: string;
  innings: number;
  overNumber: number;
  predictedBucket: PredictionBucket;
  points: number;
  isCorrect: boolean | null;
}
