import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { answerMatchQuestion } from "../services/ask-match.service.js";

const askMatchSchema = z.object({
  question: z.string().trim().min(3).max(500),
});

export async function askMatch(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const parsed = askMatchSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid question.",
        errors: parsed.error.flatten(),
      });
    }

    const matchId = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;

    const result = await answerMatchQuestion(
      matchId,
      parsed.data.question
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}