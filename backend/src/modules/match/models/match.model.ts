import mongoose, { Schema, Document } from "mongoose";

export interface IMatch extends Document {
  matchId: string;
  title: string;
  status: "upcoming" | "live" | "completed";
  format: "T20" | "ODI" | "TEST";
  innings: number;

  battingTeam: string;
  bowlingTeam: string;

  totalRuns: number;
  wickets: number;
  legalBalls: number;

  target?: number;
  createdAt: Date;
  updatedAt: Date;
}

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
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },

    format: {
      type: String,
      enum: ["T20", "ODI", "TEST"],
      default: "T20",
    },

    innings: {
      type: Number,
      default: 1,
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
    },

    legalBalls: {
      type: Number,
      default: 0,
    },

    target: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

export const Match = mongoose.model<IMatch>("Match", matchSchema);