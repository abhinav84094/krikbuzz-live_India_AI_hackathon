
import { Match } from "../models/match.model.js";

import type {
  IMatch,
  MatchFormat,
} from "../models/match.model.js";

import {
  startBallSimulator,
  isSimulatorRunning,
} from "../simulator/ball.simulator.js";

import {
  getInitialInningsHistory,
  initializeLegacyMatchLifecycle,
} from "./match-lifecycle.service.js";

import {
  broadcastLifecycleEvent,
} from "../../realtime/websocket.server.js";

const CHECK_INTERVAL_MS = 5000;

const SUPPORTED_FORMATS: MatchFormat[] = ["T20", "ODI"];

let schedulerTimer: NodeJS.Timeout | null = null;
let isTickRunning = false;

async function startFirstInnings(
  matchId: string,
  forceStart = false
): Promise<boolean> {
  const match = await Match.findOne({
    matchId,
    status: "upcoming",
    emergencyStopped: { $ne: true },
  });

  if (!match) return false;

  if (!SUPPORTED_FORMATS.includes(match.format)) {
    console.warn(
      `[${matchId}] Unsupported format: ${match.format}`
    );
    return false;
  }

  const now = new Date();

  if (
    !forceStart &&
    match.scheduledStartAt &&
    match.scheduledStartAt.getTime() > now.getTime()
  ) {
    return false;
  }

  const history = getInitialInningsHistory(
    match.battingTeam,
    match.bowlingTeam
  );

  history[0].status = "live";
  history[0].startedAt = now;

  const query: any = {
    _id: match._id,
    status: "upcoming",
    emergencyStopped: { $ne: true },
  };

  if (!forceStart) {
    query.$or = [
      { scheduledStartAt: { $exists: false } },
      { scheduledStartAt: null },
      { scheduledStartAt: { $lte: now } },
    ];
  }

  const updatedMatch = await Match.findOneAndUpdate(
    query,
    {
      $set: {
        status: "live",
        lifecycleStatus: "innings_1",
        innings: 1,
        actualStartAt: now,
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
        inningsHistory: history,
      },
      $unset: {
        scheduledStartAt: 1,
        inningsBreakEndsAt: 1,
      },
    },
    { new: true }
  );

  if (!updatedMatch) return false;

  broadcastLifecycleEvent({
    type: "match_started",
    matchId,
    innings: 1,
    reason: "Match started",
  });

  if (!isSimulatorRunning(matchId)) {
    startBallSimulator(matchId);
  }

  console.log(`[${matchId}] First innings started`);

  return true;
}

async function startSecondInnings(
  matchId: string
): Promise<boolean> {
  const match = await Match.findOne({
    matchId,
    status: "live",
    lifecycleStatus: "innings_break",
    emergencyStopped: { $ne: true },
  });

  if (
    !match ||
    !match.inningsBreakEndsAt ||
    match.inningsBreakEndsAt.getTime() > Date.now()
  ) {
    return false;
  }

  if (!SUPPORTED_FORMATS.includes(match.format)) {
    return false;
  }

  const firstInnings = match.inningsHistory?.find(
    (item) => item.inningsNumber === 1
  );

  if (!firstInnings) {
    console.error(
      `[${matchId}] First innings history missing`
    );
    return false;
  }

  const previousBattingTeam = match.battingTeam;
  const nextBattingTeam = match.bowlingTeam;
  const now = new Date();

  const history: any[] = (
    match.inningsHistory || []
  ).map((item) => ({
    inningsNumber: item.inningsNumber,
    battingTeam: item.battingTeam,
    bowlingTeam: item.bowlingTeam,
    totalRuns: item.totalRuns,
    wickets: item.wickets,
    legalBalls: item.legalBalls,
    status: item.status,
    declared: item.declared,
    startedAt: item.startedAt,
    completedAt: item.completedAt,
  }));

  const secondInnings = history.find(
    (item) => item.inningsNumber === 2
  );

  if (secondInnings) {
    secondInnings.status = "live";
    secondInnings.startedAt = now;
  } else {
    history.push({
      inningsNumber: 2,
      battingTeam: nextBattingTeam,
      bowlingTeam: previousBattingTeam,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      status: "live",
      startedAt: now,
      declared: false,
    });
  }

  const updatedMatch = await Match.findOneAndUpdate(
    {
      _id: match._id,
      status: "live",
      lifecycleStatus: "innings_break",
      inningsBreakEndsAt: { $lte: now },
      emergencyStopped: { $ne: true },
    },
    {
      $set: {
        battingTeam: nextBattingTeam,
        bowlingTeam: previousBattingTeam,
        innings: 2,
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
        target: firstInnings.totalRuns + 1,
        lifecycleStatus: "innings_2",
        inningsHistory: history,
      },
      $unset: {
        inningsBreakEndsAt: 1,
      },
    },
    { new: true }
  );

  if (!updatedMatch) return false;

  broadcastLifecycleEvent({
    type: "innings_started",
    matchId,
    innings: 2,
    reason: "Second innings started",
  });

  console.log(
    `[${matchId}] Second innings started. Target: ${
      firstInnings.totalRuns + 1
    }`
  );

  if (!isSimulatorRunning(matchId)) {
    startBallSimulator(matchId);
  }

  return true;
}

async function schedulerTick(): Promise<void> {
  if (isTickRunning) return;

  isTickRunning = true;

  try {
    const now = new Date();

    const scheduledMatches = await Match.find({
      status: "upcoming",
      format: { $in: SUPPORTED_FORMATS },
      emergencyStopped: { $ne: true },
      $or: [
        { scheduledStartAt: { $exists: false } },
        { scheduledStartAt: null },
        { scheduledStartAt: { $lte: now } },
      ],
    } as any);

    for (const match of scheduledMatches) {
      await startFirstInnings(match.matchId);
    }

    const breakMatches = await Match.find({
      status: "live",
      lifecycleStatus: "innings_break",
      inningsBreakEndsAt: { $lte: now },
      format: { $in: SUPPORTED_FORMATS },
      emergencyStopped: { $ne: true },
    } as any);

    for (const match of breakMatches) {
      await startSecondInnings(match.matchId);
    }

    const activeMatches = await Match.find({
      status: "live",
      lifecycleStatus: {
        $in: ["innings_1", "innings_2"],
      },
      format: { $in: SUPPORTED_FORMATS },
      emergencyStopped: { $ne: true },
    } as any);

    for (const match of activeMatches) {
      if (!isSimulatorRunning(match.matchId)) {
        startBallSimulator(match.matchId);
      }
    }
  } catch (error) {
    console.error("Lifecycle scheduler error:", error);
  } finally {
    isTickRunning = false;
  }
}

export async function startMatchNow(matchId: string) {
  const match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error("Match not found");
  }

  if (!SUPPORTED_FORMATS.includes(match.format)) {
    throw new Error(
      "Only T20 and ODI matches are supported currently"
    );
  }

  if (match.status !== "upcoming") {
    throw new Error(
      "Only upcoming matches can be started"
    );
  }

  const started = await startFirstInnings(
    matchId,
    true
  );

  if (!started) {
    throw new Error("Unable to start match");
  }

  return {
    message: "Match started",
    matchId,
  };
}

export async function startMatchLifecycleScheduler(): Promise<void> {
  if (schedulerTimer) return;

  const matches = await Match.find({
    format: { $in: SUPPORTED_FORMATS },
  } as any);

  for (const match of matches) {
    await initializeLegacyMatchLifecycle(
      match as unknown as IMatch
    );
  }

  await schedulerTick();

  schedulerTimer = setInterval(() => {
    void schedulerTick();
  }, CHECK_INTERVAL_MS);

  console.log("Match lifecycle scheduler started");
}
