export interface BallEvent {
  type: "ball";
  matchId: string;
  seq: number;
  innings: number;
  overNumber: number;
  ballInOver: number;
  batsmanRuns: number;
  extras: number;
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
  message: unknown;
}

export type MatchSocketEvent =
  | BallEvent
  | CommentaryEvent
  | ChatEvent;