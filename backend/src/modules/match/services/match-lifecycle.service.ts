
import {
  IMatch,
  MatchFormat,
} from "../models/match.model.js";

import {
  getMatchFormatRules,
  INNINGS_BREAK_DURATION_MS,
} from "./match-lifecycle.config.js";

type InningsStatus = "pending" | "live" | "completed";

export function getInitialInningsHistory(
  battingTeam: string,
  bowlingTeam: string
): any[] {
  return [
    {
      inningsNumber: 1,
      battingTeam,
      bowlingTeam,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      status: "pending" as InningsStatus,
      declared: false,
    },
    {
      inningsNumber: 2,
      battingTeam: bowlingTeam,
      bowlingTeam: battingTeam,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      status: "pending" as InningsStatus,
      declared: false,
    },
  ];
}

export function getScheduledInningsBreakEnd(
  completedAt: Date
): Date {
  return new Date(
    completedAt.getTime() + INNINGS_BREAK_DURATION_MS
  );
}

export function getMaximumInnings(
  format: MatchFormat
): number {
  return getMatchFormatRules(format).maxInnings;
}

export async function initializeLegacyMatchLifecycle(
  match: IMatch
) {
  let changed = false;
  const currentInnings = match.innings || 1;

  if (!match.inningsHistory || match.inningsHistory.length === 0) {
    const history = getInitialInningsHistory(
      match.battingTeam,
      match.bowlingTeam
    );

    const currentEntry = history.find(
      (item) => item.inningsNumber === currentInnings
    );

    if (currentEntry) {
      currentEntry.totalRuns = match.totalRuns;
      currentEntry.wickets = match.wickets;
      currentEntry.legalBalls = match.legalBalls;

      if (match.status === "live") {
        currentEntry.status = "live";
        currentEntry.startedAt =
          match.actualStartAt || new Date();
      } else if (match.status === "completed") {
        currentEntry.status = "completed";
        currentEntry.completedAt =
          match.completedAt || new Date();
      }
    }

    match.inningsHistory = history;
    changed = true;
  }

  const lifecycleMatch = match as IMatch & {
    lifecycleStatus?: IMatch["lifecycleStatus"];
    emergencyStopped?: boolean;
  };

  if (!lifecycleMatch.lifecycleStatus) {
    if (match.status === "completed") {
      match.lifecycleStatus = "completed";
    } else if (match.status === "live") {
      if (match.inningsBreakEndsAt) {
        match.lifecycleStatus = "innings_break";
      } else if (currentInnings === 2) {
        match.lifecycleStatus = "innings_2";
      } else {
        match.lifecycleStatus = "innings_1";
      }
    } else {
      match.lifecycleStatus = "scheduled";
    }

    changed = true;
  }

  if (lifecycleMatch.emergencyStopped === undefined) {
    lifecycleMatch.emergencyStopped = false;
    changed = true;
  }

  if (changed) {
    await match.save();

    console.log(
      `[${match.matchId}] Legacy lifecycle initialized:`,
      match.lifecycleStatus
    );
  }

  return match;
}
