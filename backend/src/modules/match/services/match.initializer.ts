import { Match } from "../models/match.model.js";

export async function initializeDemoMatch() {
  const demoMatch = await Match.findOneAndUpdate(
    { matchId: "demo" },
    {
      $setOnInsert: {
        matchId: "demo",
        title: "India vs Australia - Demo Match",
        status: "live",
        format: "T20",
        innings: 1,
        battingTeam: "India",
        bowlingTeam: "Australia",
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
    }
  );

  console.log("Demo match initialized:", demoMatch.matchId);

  return demoMatch;
}