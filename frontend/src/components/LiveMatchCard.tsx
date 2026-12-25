
"use client";

import { useEffect, useRef, useState } from "react";

import { connectToMatch } from "@/lib/websocket";
import { getMatchBalls } from "@/lib/match-api";

import PredictionPanel from "@/components/PredictionPanel";

import type {
  BallEvent,
  HistoricalBall,
  MatchSocketEvent,
} from "@/types/ball";

import Leaderboard from "@/components/Leaderboard";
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

  const [recentBalls, setRecentBalls] = useState<HistoricalBall[]>([]);

  const [commentary, setCommentary] = useState<string | null>(null);
  const [commentarySequence, setCommentarySequence] = useState<number | null>(null);

  const [loadingBalls, setLoadingBalls] = useState(true);
  const [ballsError, setBallsError] = useState(false);

  const lastSequence = useRef(0);

  useEffect(() => {
    let cancelled = false;

    let socketConnection:
      | ReturnType<typeof connectToMatch>
      | null = null;

    async function initializeMatch() {
      try {
        setLoadingBalls(true);
        setBallsError(false);

        const balls = await getMatchBalls(
          initialMatch.matchId,
          0
        );

        if (cancelled) return;

        const sortedBalls = [...balls].sort(
          (a, b) => a.seq - b.seq
        );

        const latestSequence =
          sortedBalls.length > 0
            ? sortedBalls[sortedBalls.length - 1].seq
            : 0;

        lastSequence.current = latestSequence;

        setRecentBalls(sortedBalls.slice(-12));
        setLoadingBalls(false);

        if (initialMatch.status !== "live") return;

        socketConnection = connectToMatch({
          matchId: initialMatch.matchId,

          getLastSequence: () => lastSequence.current,

          onConnectionChange: (status) => {
            if (!cancelled) {
              setConnection(status);
            }
          },

          onMessage: (event: MatchSocketEvent) => {
            if (
              cancelled ||
              event.matchId !== initialMatch.matchId
            ) {
              return;
            }

            // Handle AI commentary events.
            if (event.type === "commentary") {
              setCommentary(event.text);
              setCommentarySequence(event.seq);
              return;
            }

            // Handle live ball events.
            if (event.type !== "ball") return;

            const ball = event as BallEvent;

            if (
              !ball.score ||
              typeof ball.seq !== "number"
            ) {
              console.warn("Invalid ball event:", event);
              return;
            }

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

            const historicalBall: HistoricalBall = {
              _id: `${ball.innings}-${ball.seq}`,
              matchId: ball.matchId,
              innings: ball.innings,
              seq: ball.seq,
              overNumber: ball.overNumber,
              ballInOver: ball.ballInOver,
              batsmanRuns: ball.batsmanRuns,
              totalRuns: ball.totalRuns,
              isWicket: ball.isWicket,
              isLegalDelivery: ball.isLegalDelivery,
              extras:
                typeof ball.extras === "object"
                  ? ball.extras
                  : {
                      wides: 0,
                      noBalls: 0,
                      byes: 0,
                      legByes: 0,
                      penalty: 0,
                    },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };

            setRecentBalls((current) =>
              [...current, historicalBall].slice(-12)
            );
          },
        });
      } catch (error) {
        console.error("Failed to initialize match:", error);

        if (!cancelled) {
          setLoadingBalls(false);
          setBallsError(true);
        }
      }
    }

    initializeMatch();

    return () => {
      cancelled = true;
      socketConnection?.disconnect();
    };
  }, [initialMatch.matchId, initialMatch.status]);

  const overs = Math.floor(match.legalBalls / 6);
  const balls = match.legalBalls % 6;

  const currentRunRate =
    runRate ||
    (match.legalBalls > 0
      ? (match.totalRuns / match.legalBalls) * 6
      : 0);

  // Human-readable next over number.
  const nextOverNumber = Math.floor(match.legalBalls / 6) + 1;

  function getBallStyle(ball: HistoricalBall) {
    if (ball.isWicket) {
      return "bg-red-500 text-white";
    }

    if (ball.totalRuns === 4) {
      return "bg-blue-500 text-white";
    }

    if (ball.totalRuns === 6) {
      return "bg-purple-500 text-white";
    }

    return "bg-slate-800 text-white";
  }

  function getBallLabel(ball: HistoricalBall) {
    if (ball.isWicket) return "W";
    if (ball.totalRuns === 4) return "4";
    if (ball.totalRuns === 6) return "6";

    return String(ball.totalRuns);
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 text-white shadow-xl">

      {/* Match Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">
            {match.format} Cricket
          </p>

          <h2 className="mt-1 text-xl font-bold">
            {match.title}
          </h2>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            connection === "connected"
              ? "bg-green-500/10 text-green-400"
              : connection === "connecting"
              ? "bg-yellow-500/10 text-yellow-400"
              : "bg-red-500/10 text-red-400"
          }`}
        >
          ● {connection.toUpperCase()}
        </span>
      </div>

      {/* Scoreboard */}
      <div>
        <p className="text-lg font-semibold">
          {match.battingTeam}
        </p>

        <div className="my-3 flex flex-wrap items-baseline gap-3">
          <span className="text-5xl font-bold tracking-tight">
            {match.totalRuns}/{match.wickets}
          </span>

          <span className="text-slate-400">
            {overs}.{balls} Overs
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Innings {match.innings}
        </p>
      </div>

      {/* Match Statistics */}
      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800 pt-5">
        <div>
          <p className="text-xs text-slate-400">
            Run Rate
          </p>

          <p className="mt-1 text-2xl font-semibold">
            {currentRunRate.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">
            Bowling
          </p>

          <p className="mt-1 text-xl font-semibold">
            {match.bowlingTeam}
          </p>
        </div>
      </div>

      {/* Recent Balls */}
      <div className="mt-6 border-t border-slate-800 pt-5">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-400">
            RECENT BALLS
          </p>

          <span className="text-xs text-slate-500">
            Latest 12 deliveries
          </span>
        </div>

        {loadingBalls ? (
          <p className="text-sm text-slate-400">
            Loading ball history...
          </p>
        ) : ballsError ? (
          <p className="text-sm text-red-400">
            Unable to load ball history.
          </p>
        ) : recentBalls.length === 0 ? (
          <p className="text-sm text-slate-500">
            No deliveries available yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {recentBalls.map((ball) => (
              <div
                key={`${ball.innings}-${ball.seq}`}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${getBallStyle(ball)}`}
                title={`Over ${ball.overNumber + 1}, ball ${ball.ballInOver}`}
              >
                {getBallLabel(ball)}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Commentary */}
      <div className="mt-6 rounded-xl border border-slate-700 bg-slate-800/60 p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="text-lg">✨</span>

          <p className="text-sm font-bold">
            AI MATCH COMMENTARY
          </p>
        </div>

        {commentary ? (
          <>
            <p className="text-sm leading-6 text-slate-200">
              {commentary}
            </p>

            <p className="mt-3 text-xs text-slate-500">
              Commentary for delivery #{commentarySequence}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-400">
            Waiting for AI commentary...
          </p>
        )}
      </div>

      {/* Fan Predictions */}
      {match.status === "live" && (
        <PredictionPanel
            key={`${match.matchId}-${match.innings}-${nextOverNumber}`}
            matchId={match.matchId}
            innings={match.innings}
            overNumber={nextOverNumber}
        />
        )}

      {/* Fan Leaderboard */}
        {match.status === "live" && (
        <Leaderboard matchId={match.matchId} />
        )}

    </div>
  );
}
