import { api } from "./api";
import type { Match, MatchesResponse } from "@/types/match";

export async function getMatches(): Promise<Match[]> {
  const response = await api.get<MatchesResponse>("/api/matches");

  return response.data.data;
}