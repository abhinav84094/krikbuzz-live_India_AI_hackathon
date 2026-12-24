
import mongoose, { Schema, Document } from "mongoose";

export interface ICommentary extends Document {
  matchId: string;
  innings: number;
  seq: number;

  text?: string;

  status: "pending" | "generated" | "failed";
  error?: string;

  createdAt: Date;
  updatedAt: Date;
}

const commentarySchema = new Schema<ICommentary>(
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

    text: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    status: {
      type: String,
      enum: ["pending", "generated", "failed"],
      default: "pending",
      required: true,
    },

    error: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// One commentary record per delivery.
commentarySchema.index(
  { matchId: 1, innings: 1, seq: 1 },
  { unique: true }
);

export const Commentary = mongoose.model<ICommentary>(
  "Commentary",
  commentarySchema
);

