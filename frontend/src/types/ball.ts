
export interface BallExtras {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
}

export interface HistoricalBall {
  _id: string;
  matchId: string;
  innings: number;
  seq: number;
  overNumber: number;
  ballInOver: number;
  batsmanRuns: number;
  totalRuns: number;
  isWicket: boolean;
  isLegalDelivery: boolean;
  extras: BallExtras;
  createdAt: string;
  updatedAt: string;
}

export interface BallsResponse {
  success: boolean;
  data: HistoricalBall[];
}

export interface BallEvent {
  type: "ball";
  matchId: string;
  seq: number;
  innings: number;
  overNumber: number;
  ballInOver: number;
  batsmanRuns: number;
  extras: number | BallExtras;
  totalRuns: number;
  isWicket: boolean;
  isLegalDelivery: boolean;

  score: {
    totalRuns: number;
    wickets: number;
    legalBalls: number;
  };

  runRate: number;
}

export interface CommentaryEvent {
  type: "commentary";
  matchId: string;
  innings: number;
  seq: number;
  text: string;
}

export interface ChatEvent {
  type: "chat";
  matchId: string;
  data: {
    _id: string;
    matchId?: string;
    userId:
      | string
      | {
          _id?: string;
          name?: string;
        };
    name?: string;
    message: string;
    createdAt: string;
  };
}

export interface MatchLifecycleEvent {
  type:
    | "match_started"
    | "innings_started"
    | "innings_completed"
    | "match_completed";

  matchId: string;
  innings: number;
  reason?: string;
  [key: string]: unknown;
}

export type MatchSocketEvent =
  | BallEvent
  | CommentaryEvent
  | ChatEvent
  | MatchLifecycleEvent;
