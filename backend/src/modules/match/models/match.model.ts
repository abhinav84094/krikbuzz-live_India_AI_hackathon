
import mongoose, { Schema, Document } from "mongoose";

export type MatchFormat = "T20" | "ODI" | "TEST";

export type MatchStatus =
  | "upcoming"
  | "live"
  | "completed";

export type MatchLifecycleStatus =
  | "scheduled"
  | "innings_1"
  | "innings_break"
  | "innings_2"
  | "innings_3"
  | "innings_4"
  | "completed"
  | "abandoned";

export interface IInningsSummary {
  inningsNumber: number;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  status: "pending" | "live" | "completed";
  startedAt?: Date;
  completedAt?: Date;
  declared: boolean;
}

export interface IMatch extends Document {
  matchId: string;
  title: string;

  status: MatchStatus;
  lifecycleStatus: MatchLifecycleStatus;
  format: MatchFormat;

  innings: number;

  battingTeam: string;
  bowlingTeam: string;

  totalRuns: number;
  wickets: number;
  legalBalls: number;

  target?: number;

  scheduledStartAt?: Date;
  actualStartAt?: Date;
  inningsBreakEndsAt?: Date;

  inningsHistory: IInningsSummary[];

  currentDay: number;
  maxDays: number;

  result?: string;
  winner?: string;
  completedAt?: Date;

  emergencyStopped: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const inningsSummarySchema = new Schema<IInningsSummary>(
  {
    inningsNumber: {
      type: Number,
      required: true,
    },

    battingTeam: {
      type: String,
      required: true,
    },

    bowlingTeam: {
      type: String,
      required: true,
    },

    totalRuns: {
      type: Number,
      default: 0,
    },

    wickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },

    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "live", "completed"],
      default: "pending",
    },

    startedAt: Date,

    completedAt: Date,

    declared: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: false,
  }
);

const matchSchema = new Schema<IMatch>(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
      index: true,
    },

    lifecycleStatus: {
      type: String,
      enum: [
        "scheduled",
        "innings_1",
        "innings_break",
        "innings_2",
        "innings_3",
        "innings_4",
        "completed",
        "abandoned",
      ],
      default: "scheduled",
      index: true,
    },

    format: {
      type: String,
      enum: ["T20", "ODI", "TEST"],
      required: true,
    },

    innings: {
      type: Number,
      default: 1,
      min: 1,
      max: 4,
    },

    battingTeam: {
      type: String,
      required: true,
    },

    bowlingTeam: {
      type: String,
      required: true,
    },

    totalRuns: {
      type: Number,
      default: 0,
    },

    wickets: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },

    legalBalls: {
      type: Number,
      default: 0,
      min: 0,
    },

    target: {
      type: Number,
    },

    scheduledStartAt: {
      type: Date,
      index: true,
    },

    actualStartAt: {
      type: Date,
    },

    inningsBreakEndsAt: {
      type: Date,
      index: true,
    },

    inningsHistory: {
      type: [inningsSummarySchema],
      default: [],
    },

    currentDay: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },

    maxDays: {
      type: Number,
      default: 5,
    },

    result: {
      type: String,
    },

    winner: {
      type: String,
    },

    completedAt: {
      type: Date,
    },

    emergencyStopped: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

matchSchema.index({
  status: 1,
  scheduledStartAt: 1,
});

matchSchema.index({
  lifecycleStatus: 1,
  inningsBreakEndsAt: 1,
});

export const Match = mongoose.model<IMatch>(
  "Match",
  matchSchema
);
