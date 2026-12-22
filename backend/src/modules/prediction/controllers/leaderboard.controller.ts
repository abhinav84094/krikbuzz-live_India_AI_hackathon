
import type { Request, Response, NextFunction } from "express";
import { getMatchLeaderboard } from "../services/leaderboard.service.js";

export async function getLeaderboard(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matchId = String(req.params.id);

    const leaderboard = await getMatchLeaderboard(matchId);

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      data: leaderboard,
    });
  } catch (error) {
    next(error);
  }
}
