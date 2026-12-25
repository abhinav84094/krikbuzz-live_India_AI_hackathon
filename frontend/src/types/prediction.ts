export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface Prediction {
  _id: string;
  userId: string;
  matchId: string;
  innings: number;
  overNumber: number;
  predictedBucket: PredictionBucket;
  points?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PredictionResponse {
  success: boolean;
  message: string;
  data: Prediction;
}

export interface LeaderboardEntry {
  rank: number;
  totalPoints: number;
  predictionsCount: number;
  correctPredictions: number;
  userId: string;
  name: string;
}

export interface LeaderboardResponse {
  success: boolean;
  count: number;
  data: LeaderboardEntry[];
}