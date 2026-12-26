
"use client";

import type { Match } from "@/types/match";

interface Props {
  match: Match;
}

function formatOvers(legalBalls: number) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function getInningsLabel(status: string) {
  switch (status) {
    case "live":
      return "LIVE";
    case "completed":
      return "COMPLETED";
    default:
      return "UPCOMING";
  }
}

export default function InningsScorecard({ match }: Props) {
  const inningsHistory = match.inningsHistory ?? [];

  if (inningsHistory.length === 0) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-white">
        <h3 className="text-lg font-bold">Innings Scorecard</h3>
        <p className="mt-3 text-sm text-slate-400">
          Innings scorecard will appear when match data becomes available.
        </p>
      </section>
    );
  }

  const firstInnings = inningsHistory.find(
    (innings) => innings.inningsNumber === 1
  );

  const secondInnings = inningsHistory.find(
    (innings) => innings.inningsNumber === 2
  );

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-white sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">Innings Scorecard</h3>
          <p className="mt-1 text-xs text-slate-400">
            {match.format} · Innings summary
          </p>
        </div>

        {match.lifecycleStatus === "innings_break" && (
          <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-400">
            Innings Break
          </span>
        )}
      </div>

      <div className="space-y-3">
        {[firstInnings, secondInnings].map((innings, index) => {
          if (!innings) return null;

          const isCurrent =
            innings.inningsNumber === match.innings &&
            match.status === "live";

          return (
            <div
              key={innings.inningsNumber}
              className={`rounded-xl border p-4 ${
                isCurrent
                  ? "border-blue-500/50 bg-blue-500/5"
                  : "border-slate-800 bg-slate-950/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {index === 0 ? "1st Innings" : "2nd Innings"}
                  </p>

                  <h4 className="mt-1 font-bold">
                    {innings.battingTeam}
                  </h4>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    isCurrent
                      ? "bg-green-500/10 text-green-400"
                      : innings.status === "completed"
                      ? "bg-slate-700 text-slate-300"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {isCurrent ? "LIVE" : getInningsLabel(innings.status)}
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-extrabold tabular-nums">
                    {innings.totalRuns}/{innings.wickets}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Overs: {formatOvers(innings.legalBalls)}
                  </p>
                </div>

                <div className="text-right text-xs text-slate-500">
                  <p>Bowling</p>
                  <p className="mt-1 font-semibold text-slate-300">
                    {innings.bowlingTeam}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {match.target !== undefined &&
        match.target !== null &&
        match.innings === 2 &&
        match.status === "live" && (
          <div className="mt-4 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              Target
            </p>

            <p className="mt-1 text-2xl font-bold">
              {match.target} runs
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {Math.max(0, match.target - match.totalRuns)} runs required
            </p>
          </div>
        )}

      {match.result && (
        <div className="mt-4 rounded-xl border border-green-500/30 bg-green-500/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-green-400">
            Match Result
          </p>
          <p className="mt-1 font-bold text-white">
            {match.result}
          </p>
        </div>
      )}
    </section>
  );
}
