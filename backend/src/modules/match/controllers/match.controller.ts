
import { Request, Response, NextFunction } from "express";
import { Match } from "../models/match.model.js";
import { Ball } from "../models/ball.model.js";
import {
  startBallSimulator,
  stopBallSimulator,
} from "../simulator/ball.simulator.js";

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
    } = req.body;

    // Required field validation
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

    // Validate field types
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

    // Normalize input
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

    // Validate match format
    const allowedFormats = ["T20", "ODI", "TEST"];

    if (!allowedFormats.includes(format)) {
      res.status(400).json({
        success: false,
        message: "Format must be T20, ODI or TEST",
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

    // Check duplicate match ID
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

    // Create match with safe initial values
    const match = await Match.create({
      matchId: normalizedMatchId,
      title: normalizedTitle,
      format,
      status: "upcoming",
      innings: 1,
      battingTeam: normalizedBattingTeam,
      bowlingTeam: normalizedBowlingTeam,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
    });

    res.status(201).json({
      success: true,
      message: "Match created successfully",
      data: match,
    });
  } catch (error: any) {
    // Handle duplicate-key race condition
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

    if (!action || !["start", "stop"].includes(action)) {
      res.status(400).json({
        success: false,
        message: "Action must be start or stop",
      });
      return;
    }

    const result =
      action === "start"
        ? startBallSimulator(matchId)
        : stopBallSimulator(matchId);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
