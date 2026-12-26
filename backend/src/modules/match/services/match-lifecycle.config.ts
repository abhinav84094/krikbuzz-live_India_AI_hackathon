
import type { MatchFormat } from "../models/match.model.js";

export const INNINGS_BREAK_DURATION_MS =
  30 * 60 * 1000;

export const TEST_MATCH_MAX_DAYS = 5;

export interface MatchFormatRules {
  maxOversPerInnings: number | null;
  maxInnings: number;
  maxWickets: number;
  maxDays: number;
}

export const MATCH_FORMAT_RULES: Record<
  MatchFormat,
  MatchFormatRules
> = {
  T20: {
    maxOversPerInnings: 20,
    maxInnings: 2,
    maxWickets: 10,
    maxDays: 1,
  },

  ODI: {
    maxOversPerInnings: 50,
    maxInnings: 2,
    maxWickets: 10,
    maxDays: 1,
  },

  TEST: {
    maxOversPerInnings: null,
    maxInnings: 4,
    maxWickets: 10,
    maxDays: TEST_MATCH_MAX_DAYS,
  },
};

export function getMatchFormatRules(
  format: MatchFormat
): MatchFormatRules {
  return MATCH_FORMAT_RULES[format];
}
