
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createPrediction } from "../services/prediction.service.js";

const predictionSchema = z.object({
  innings: z.number().int().min(1),
  overNumber: z.number().int().min(1),
  predictedBucket: z.enum(["0-5", "6-10", "11+"]),
});

export async function submitPrediction(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = predictionSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid prediction data",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const matchId = String(req.params.id);

    const prediction = await createPrediction(userId, {
      matchId,
      ...parsed.data,
    });

    res.status(201).json({
      success: true,
      message: "Prediction submitted successfully",
      data: prediction,
    });
  } catch (error) {
    next(error);
  }
}
