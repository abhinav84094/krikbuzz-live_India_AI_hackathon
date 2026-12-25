
"use client";

import { useCallback, useEffect, useState } from "react";
import { getLeaderboard } from "@/lib/prediction-api";
import type { LeaderboardEntry } from "@/types/prediction";

interface LeaderboardProps {
  matchId: string;
}

export default function Leaderboard({ matchId }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    try {
      const data = await getLeaderboard(matchId);

      setEntries(data);
      setError("");
    } catch (err) {
      console.error("Leaderboard fetch failed:", err);
      setError("Unable to load leaderboard.");
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 5000);

    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  return (
    <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-5 text-white">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold">🏆 Fan Leaderboard</h3>
          <p className="mt-1 text-xs text-slate-400">
            Top fans ranked by prediction points
          </p>
        </div>

        <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
          LIVE
        </span>
      </div>

      {loading ? (
        <p className="py-5 text-center text-sm text-slate-400">
          Loading leaderboard...
        </p>
      ) : error ? (
        <div className="py-4 text-center">
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>

          <button
            onClick={fetchLeaderboard}
            className="mt-3 text-sm font-semibold text-blue-400 hover:text-blue-300"
          >
            Try again
          </button>
        </div>
      ) : entries.length === 0 ? (
        <p className="py-5 text-center text-sm text-slate-400">
          No predictions yet. Be the first to participate!
        </p>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.userId}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold">
                  {entry.rank <= 3
                    ? ["🥇", "🥈", "🥉"][entry.rank - 1]
                    : `#${entry.rank}`}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {entry.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {entry.correctPredictions} correct /{" "}
                    {entry.predictionsCount} predictions
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-lg font-bold text-yellow-400">
                  {entry.totalPoints}
                </p>

                <p className="text-xs text-slate-500">
                  points
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="mt-4 text-center text-xs text-slate-500">
        Updates every 5 seconds
      </p>
    </section>
  );
}
