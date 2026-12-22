
import mongoose from "mongoose";
import { Match } from "../../match/models/match.model.js";
import { Prediction } from "../models/prediction.model.js";
import { CreatePredictionInput } from "../types/prediction.types.js";

export async function createPrediction(
  userId: string,
  input: CreatePredictionInput
) {
  const { matchId, innings, overNumber, predictedBucket } = input;

  // 1. Validate user ID
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  // 2. Find match
  const match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error("Match not found");
  }

  if (match.status !== "live") {
    throw new Error("Predictions are only allowed during live matches");
  }

  if (match.innings !== innings) {
    throw new Error("Invalid innings");
  }

  // 3. Check whether the requested over has already started
  const currentOver = Math.floor(match.legalBalls / 6);

  if (overNumber <= currentOver) {
    throw new Error("Prediction is locked because this over has started");
  }

  if (overNumber !== currentOver + 1) {
    throw new Error("You can only predict the next over");
  }

  // 4. Create prediction
  try {
    const prediction = await Prediction.create({
      userId,
      matchId,
      innings,
      overNumber,
      predictedBucket,
    });

    return prediction;
  } catch (error: any) {
    // MongoDB duplicate key error
    if (error.code === 11000) {
      throw new Error("You have already predicted for this over");
    }

    throw error;
  }
}
