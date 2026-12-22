
import mongoose, { Schema, Document } from "mongoose";
import {
  PREDICTION_BUCKETS,
  PredictionBucket,
} from "../types/prediction.types.js";

export interface IPrediction extends Document {
  userId: mongoose.Types.ObjectId;
  matchId: string;
  innings: number;
  overNumber: number;
  predictedBucket: PredictionBucket;
  actualBucket?: PredictionBucket;
  points: number;
  isEvaluated: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const predictionSchema = new Schema<IPrediction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    matchId: {
      type: String,
      required: true,
      index: true,
    },

    innings: {
      type: Number,
      required: true,
      min: 1,
    },

    overNumber: {
      type: Number,
      required: true,
      min: 0,
    },

    predictedBucket: {
      type: String,
      enum: PREDICTION_BUCKETS,
      required: true,
    },

    actualBucket: {
      type: String,
      enum: PREDICTION_BUCKETS,
    },

    points: {
      type: Number,
      default: 0,
      min: 0,
    },

    isEvaluated: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// One prediction per user per match, innings and over.
predictionSchema.index(
  {
    userId: 1,
    matchId: 1,
    innings: 1,
    overNumber: 1,
  },
  {
    unique: true,
  }
);

export const Prediction = mongoose.model<IPrediction>(
  "Prediction",
  predictionSchema
);
