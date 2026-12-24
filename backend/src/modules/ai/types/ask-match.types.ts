export interface AskMatchInput {
  matchId: string;
  question: string;
}

export interface MatchContext {
  matchId: string;
  title: string;
  status: string;
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  recentBalls: Array<{
    seq: number;
    overNumber: number;
    ballInOver: number;
    totalRuns: number;
    isWicket: boolean;
    isLegalDelivery: boolean;
  }>;
}