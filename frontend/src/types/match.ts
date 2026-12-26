
export type MatchFormat = "T20" | "ODI" | "TEST";

export type MatchStatus =
  | "upcoming"
  | "live"
  | "completed"
  | "abandoned";

export type MatchLifecycleStatus =
  | "scheduled"
  | "innings_1"
  | "innings_break"
  | "innings_2"
  | "innings_3"
  | "innings_4"
  | "completed"
  | "abandoned";

export interface InningsHistory {
  inningsNumber: number;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  status: "pending" | "live" | "completed";
  startedAt?: string;
  completedAt?: string;
}

export interface Match {
  _id: string;
  matchId: string;
  title: string;
  format: MatchFormat;
  status: MatchStatus;
  lifecycleStatus?: MatchLifecycleStatus;

  innings: number;
  battingTeam: string;
  bowlingTeam: string;

  totalRuns: number;
  wickets: number;
  legalBalls: number;

  target?: number;
  scheduledStartAt?: string;
  actualStartAt?: string;
  inningsBreakEndsAt?: string;

  inningsHistory?: InningsHistory[];

  result?: string;
  winner?: string;
  completedAt?: string;
  emergencyStopped?: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface MatchesResponse {
  success: boolean;
  data: Match[];
}
