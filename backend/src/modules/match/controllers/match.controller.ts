
import { Request, Response, NextFunction } from "express";

import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";

import { stopBallSimulator } from "../simulator/ball.simulator.js";
import { startMatchNow } from "../services/match-lifecycle.scheduler.js";
import { getInitialInningsHistory } from "../services/match-lifecycle.service.js";

export async function createMatch(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const {
      matchId,
      title,
      format,
      battingTeam,
      bowlingTeam,
      scheduledStartAt,
    } = req.body;

    if (
      !matchId ||
      !title ||
      !format ||
      !battingTeam ||
      !bowlingTeam
    ) {
      res.status(400).json({
        success: false,
        message:
          "matchId, title, format, battingTeam and bowlingTeam are required",
      });
      return;
    }

    if (
      typeof matchId !== "string" ||
      typeof title !== "string" ||
      typeof battingTeam !== "string" ||
      typeof bowlingTeam !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Match fields must be valid strings",
      });
      return;
    }

    const normalizedMatchId = matchId.trim();
    const normalizedTitle = title.trim();
    const normalizedBattingTeam = battingTeam.trim();
    const normalizedBowlingTeam = bowlingTeam.trim();

    if (
      !normalizedMatchId ||
      !normalizedTitle ||
      !normalizedBattingTeam ||
      !normalizedBowlingTeam
    ) {
      res.status(400).json({
        success: false,
        message: "Match fields cannot be empty",
      });
      return;
    }

    // Only T20 and ODI are supported in this release.
    if (!["T20", "ODI"].includes(format)) {
      res.status(400).json({
        success: false,
        message: "Only T20 and ODI formats are currently supported",
      });
      return;
    }

    if (
      normalizedBattingTeam.toLowerCase() ===
      normalizedBowlingTeam.toLowerCase()
    ) {
      res.status(400).json({
        success: false,
        message: "Batting and bowling teams must be different",
      });
      return;
    }

    let parsedStartAt: Date | undefined;

    if (scheduledStartAt !== undefined && scheduledStartAt !== null && scheduledStartAt !== "") {
      parsedStartAt = new Date(scheduledStartAt);

      if (Number.isNaN(parsedStartAt.getTime())) {
        res.status(400).json({
          success: false,
          message: "Invalid scheduledStartAt date",
        });
        return;
      }

      if (parsedStartAt.getTime() <= Date.now()) {
        res.status(400).json({
          success: false,
          message: "Scheduled start time must be in the future",
        });
        return;
      }
    }

    const existingMatch = await Match.findOne({
      matchId: normalizedMatchId,
    });

    if (existingMatch) {
      res.status(409).json({
        success: false,
        message: "A match with this ID already exists",
      });
      return;
    }

    const inningsHistory = getInitialInningsHistory(
      normalizedBattingTeam,
      normalizedBowlingTeam
    );

    const match = await Match.create({
      matchId: normalizedMatchId,
      title: normalizedTitle,
      format,
      status: "upcoming",
      lifecycleStatus: "scheduled",
      innings: 1,
      battingTeam: normalizedBattingTeam,
      bowlingTeam: normalizedBowlingTeam,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      inningsHistory,
      scheduledStartAt: parsedStartAt,
      emergencyStopped: false,
    });

    res.status(201).json({
      success: true,
      message: "Match created successfully",
      data: match,
    });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({
        success: false,
        message: "A match with this ID already exists",
      });
      return;
    }

    next(error);
  }
}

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

    if (!["start", "stop"].includes(action)) {
      res.status(400).json({
        success: false,
        message: "Action must be start or stop",
      });
      return;
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    if (action === "start") {
      const result = await startMatchNow(matchId);

      res.json({
        success: true,
        ...result,
      });
      return;
    }

    if (match.status !== "live") {
      res.status(400).json({
        success: false,
        message: "Only a live match can be emergency stopped",
      });
      return;
    }

    if (
      match.lifecycleStatus === "completed" ||
      match.lifecycleStatus === "abandoned"
    ) {
      res.status(400).json({
        success: false,
        message: "This match is no longer active",
      });
      return;
    }

    match.emergencyStopped = true;
    await match.save();

    stopBallSimulator(matchId);

    res.json({
      success: true,
      message: "Match simulator emergency stopped",
      matchId,
      status: match.status,
      lifecycleStatus: match.lifecycleStatus,
      emergencyStopped: true,
    });
  } catch (error) {
    next(error);
  }
}
