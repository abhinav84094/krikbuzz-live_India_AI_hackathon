
import { api } from "./api";
import type { Match, MatchesResponse } from "@/types/match";
import type { HistoricalBall, BallsResponse } from "@/types/ball";

export async function getMatches(): Promise<Match[]> {
  const response = await api.get<MatchesResponse>("/api/matches");

  return response.data.data;
}

export async function getMatchBalls(
  matchId: string,
  since: number = 0
): Promise<HistoricalBall[]> {
  const response = await api.get<BallsResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/balls`,
    {
      params: { since },
    }
  );

  if (!response.data.success) {
    throw new Error("Failed to fetch match balls");
  }

  return response.data.data;
}
