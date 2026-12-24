"use client";

import { useEffect, useRef, useState } from "react";
import { connectToMatch } from "@/lib/websocket";
import type { BallEvent } from "@/types/ball";
import type { Match } from "@/types/match";

interface Props {
  initialMatch: Match;
}

export default function LiveMatchCard({ initialMatch }: Props) {
  const [match, setMatch] = useState(initialMatch);
  const [runRate, setRunRate] = useState(0);

  const [connection, setConnection] = useState<
    "connecting" | "connected" | "disconnected"
  >("connecting");

  const lastSequence = useRef(0);

  useEffect(() => {
    if (initialMatch.status !== "live") return;

    const connection = connectToMatch({
      matchId: initialMatch.matchId,

      getLastSequence: () => lastSequence.current,

      onConnectionChange: setConnection,

      onMessage: (event) => {
        if (
          event.type !== "ball" ||
          event.matchId !== initialMatch.matchId
        ) {
          return;
        }

        const ball = event as BallEvent;

        if (!ball.score || typeof ball.seq !== "number") {
          console.warn("Invalid ball event:", event);
          return;
        }

        // Ignore duplicate or old events.
        if (ball.seq <= lastSequence.current) {
          return;
        }

        lastSequence.current = ball.seq;

        setMatch((current) => ({
          ...current,
          totalRuns: ball.score.totalRuns,
          wickets: ball.score.wickets,
          legalBalls: ball.score.legalBalls,
        }));

        setRunRate(ball.runRate);
      },
    });

    return () => {
      connection.disconnect();
    };
  }, [initialMatch.matchId, initialMatch.status]);

  const overs = Math.floor(match.legalBalls / 6);
  const balls = match.legalBalls % 6;

  const currentRunRate =
    runRate ||
    (match.legalBalls > 0
      ? (match.totalRuns / match.legalBalls) * 6
      : 0);

  return (
    <div className="max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white">

      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">
            {match.format} Cricket
          </p>

          <h2 className="text-xl font-bold">
            {match.title}
          </h2>
        </div>

        <span
          className={`text-xs font-bold ${
            connection === "connected"
              ? "text-green-400"
              : connection === "connecting"
              ? "text-yellow-400"
              : "text-red-400"
          }`}
        >
          ● {connection.toUpperCase()}
        </span>
      </div>

      <p className="text-lg font-semibold">
        {match.battingTeam}
      </p>

      <div className="my-3 flex items-baseline gap-3">
        <span className="text-5xl font-bold tracking-tight">
          {match.totalRuns}/{match.wickets}
        </span>

        <span className="text-slate-400">
          {overs}.{balls} Overs
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">

        <div>
          <p className="text-xs text-slate-400">Run Rate</p>
          <p className="text-xl font-semibold">
            {currentRunRate.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">Bowling</p>
          <p className="text-xl font-semibold">
            {match.bowlingTeam}
          </p>
        </div>

      </div>
    </div>
  );
}