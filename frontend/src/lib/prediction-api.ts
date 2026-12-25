import { api } from "./api";

import type {
  PredictionBucket,
  PredictionResponse,
  LeaderboardResponse,
} from "@/types/prediction";

export async function submitPrediction(
  matchId: string,
  innings: number,
  overNumber: number,
  predictedBucket: PredictionBucket
) {
  const response = await api.post<PredictionResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/predictions`,
    {
      innings,
      overNumber,
      predictedBucket,
    }
  );

  return response.data;
}

export async function getLeaderboard(matchId: string) {
  const response = await api.get<LeaderboardResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
  );

  return response.data.data;
}