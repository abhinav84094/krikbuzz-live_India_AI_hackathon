import { Request, Response, NextFunction } from "express";
import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import {
  startBallSimulator,
  stopBallSimulator,
} from "../simulator/ball.simulator.js";

export async function getMatches(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matches = await Match.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      data: matches,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchBalls(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matchId = req.params.id;
    const since = Number(req.query.since ?? 0);

    if (!Number.isInteger(since) || since < 0) {
      res.status(400).json({
        success: false,
        message: "Invalid sequence number",
      });
      return;
    }

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since },
    }).sort({ seq: 1 });

    res.json({
      success: true,
      data: balls,
    });
  } catch (error) {
    next(error);
  }
}

export async function simulateMatch(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const matchId = String(req.params.id);

    const action = req.body?.action;

    if (!action || !["start", "stop"].includes(action)) {
    res.status(400).json({
        success: false,
        message: "Action must be start or stop",
    });
    return;
    }

    if (action === "start") {
      const result = startBallSimulator(matchId);

      res.json({
        success: true,
        ...result,
      });

      return;
    }

    const result = stopBallSimulator(matchId);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}