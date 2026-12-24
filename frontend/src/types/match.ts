export interface Match {
  _id: string;
  matchId: string;
  title: string;
  format: "T20" | "ODI" | "TEST";
  status: "upcoming" | "live" | "completed";
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  createdAt: string;
  updatedAt: string;
}

export interface MatchesResponse {
  success: boolean;
  data: Match[];
}