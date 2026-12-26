import mongoose, { Schema, Document } from "mongoose";

export interface IBall extends Document {
  matchId: string;
  innings: number;
  seq: number;

  overNumber: number;
  ballInOver: number;

  batsmanRuns: number;

  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalty: number;
  };

  totalRuns: number;

  isWicket: boolean;
  wicketType?: string;

  isLegalDelivery: boolean;

  createdAt: Date;
}

const ballSchema = new Schema<IBall>(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    innings: {
      type: Number,
      required: true,
    },

    seq: {
      type: Number,
      required: true,
    },

    overNumber: {
      type: Number,
      required: true,
    },

    ballInOver: {
      type: Number,
      required: true,
    },

    batsmanRuns: {
      type: Number,
      default: 0,
    },

    extras: {
      wides: { type: Number, default: 0 },
      noBalls: { type: Number, default: 0 },
      byes: { type: Number, default: 0 },
      legByes: { type: Number, default: 0 },
      penalty: { type: Number, default: 0 },
    },

    totalRuns: {
      type: Number,
      required: true,
    },

    isWicket: {
      type: Boolean,
      default: false,
    },

    wicketType: {
      type: String,
    },

    isLegalDelivery: {
      type: Boolean,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Every sequence number must be unique within an innings of a match.
ballSchema.index(
  { matchId: 1, innings: 1, seq: 1 },
  { unique: true },
);

ballSchema.index({
  matchId: 1,
  innings: 1,
  seq: 1,
});

export const Ball = mongoose.model<IBall>("Ball", ballSchema);