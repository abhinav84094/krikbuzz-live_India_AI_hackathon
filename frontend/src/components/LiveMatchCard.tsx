
"use client";

import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff, Radio, Activity } from "lucide-react";

import { connectToMatch } from "@/lib/websocket";
import { getMatchBalls } from "@/lib/match-api";

import PredictionPanel from "@/components/PredictionPanel";
import Leaderboard from "@/components/Leaderboard";
import ChatPanel from "@/components/ChatPanel";

import type {
  BallEvent,
  HistoricalBall,
  MatchSocketEvent,
} from "@/types/ball";

import type { Match } from "@/types/match";
import type { ChatMessage } from "@/types/chat";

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

  const [incomingChatMessage, setIncomingChatMessage] =
    useState<ChatMessage | null>(null);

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

            // AI commentary
            if (event.type === "commentary") {
              setCommentary(event.text);
              setCommentarySequence(event.seq);
              return;
            }

            // Fan chat
            if (event.type === "chat") {
              const incoming = event.message as ChatMessage;

              if (
                incoming &&
                typeof incoming._id === "string" &&
                typeof incoming.message === "string"
              ) {
                setIncomingChatMessage(incoming);
              }

              return;
            }

            // Live ball events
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

  const nextOverNumber =
    Math.floor(match.legalBalls / 6) + 1;

  function getBallStyle(ball: HistoricalBall) {
    if (ball.isWicket) return "bg-red-500 text-white";
    if (ball.totalRuns === 4) return "bg-blue-500 text-white";
    if (ball.totalRuns === 6) return "bg-purple-500 text-white";

    return "bg-slate-800 text-white";
  }

  function getBallLabel(ball: HistoricalBall) {
    if (ball.isWicket) return "W";
    if (ball.totalRuns === 4) return "4";
    if (ball.totalRuns === 6) return "6";

    return String(ball.totalRuns);
  }

  return (
    <article className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-xl">

      {/* Match Header */}
      <header className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            {match.format} Cricket
          </p>

          <h2 className="mt-1 break-words text-xl font-bold sm:text-2xl">
            {match.title}
          </h2>
        </div>

        <div
          className={`flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${
            connection === "connected"
              ? "bg-green-500/10 text-green-400"
              : connection === "connecting"
              ? "bg-yellow-500/10 text-yellow-400"
              : "bg-red-500/10 text-red-400"
          }`}
          role="status"
        >
          {connection === "connected" ? (
            <Wifi size={15} />
          ) : connection === "connecting" ? (
            <Radio size={15} />
          ) : (
            <WifiOff size={15} />
          )}

          {connection.toUpperCase()}
        </div>
      </header>

      {/* Responsive Dashboard */}
      <div className="grid min-w-0 grid-cols-1 gap-4 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.9fr)] lg:gap-6 lg:p-6">

        {/* LEFT: Match Centre */}
        <div className="min-w-0 space-y-5">

          {/* Scoreboard */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-400">
                LIVE SCOREBOARD
              </p>

              {match.status === "live" && (
                <span className="flex items-center gap-2 text-xs font-bold text-red-400">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                  LIVE
                </span>
              )}
            </div>

            <p className="mt-5 text-base font-semibold text-slate-300 sm:text-lg">
              {match.battingTeam}
            </p>

            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <span className="text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
                {match.totalRuns}/{match.wickets}
              </span>

              <span className="text-sm text-slate-400 sm:text-base">
                {overs}.{balls} Overs
              </span>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-5">
              <div className="rounded-xl bg-slate-900 p-3 sm:p-4">
                <p className="text-xs text-slate-400">
                  RUN RATE
                </p>

                <p className="mt-1 text-2xl font-bold sm:text-3xl">
                  {currentRunRate.toFixed(2)}
                </p>
              </div>

              <div className="min-w-0 rounded-xl bg-slate-900 p-3 sm:p-4">
                <p className="text-xs text-slate-400">
                  BOWLING
                </p>

                <p className="mt-1 break-words text-base font-bold sm:text-xl">
                  {match.bowlingTeam}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Innings {match.innings}
            </p>
          </section>

          {/* Recent Balls */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <Activity size={17} className="text-blue-400" />
                RECENT BALLS
              </h3>

              <span className="text-xs text-slate-500">
                Latest 12 deliveries
              </span>
            </div>

            {loadingBalls ? (
              <p className="text-sm text-slate-400">
                Loading ball history...
              </p>
            ) : ballsError ? (
              <p className="text-sm text-red-400" role="alert">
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
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold sm:h-11 sm:w-11 ${getBallStyle(ball)}`}
                    title={`Over ${ball.overNumber + 1}, ball ${ball.ballInOver}`}
                    aria-label={`Over ${ball.overNumber + 1}, ball ${ball.ballInOver}: ${getBallLabel(ball)}`}
                  >
                    {getBallLabel(ball)}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* AI Commentary */}
          <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xl">✨</span>

              <h3 className="text-sm font-bold">
                AI MATCH COMMENTARY
              </h3>
            </div>

            {commentary ? (
              <>
                <p className="text-sm leading-7 text-slate-200 sm:text-base">
                  {commentary}
                </p>

                <p className="mt-3 text-xs text-slate-500">
                  Commentary for delivery #{commentarySequence}
                </p>
              </>
            ) : (
              <p className="text-sm leading-6 text-slate-400">
                Waiting for AI commentary...
              </p>
            )}
          </section>
        </div>

        {/* RIGHT: Fan Zone */}
        <aside className="min-w-0 space-y-4">

          {/* Predictions */}
          {match.status === "live" && (
            <section className="min-w-0">
              <PredictionPanel
                key={`${match.matchId}-${match.innings}-${nextOverNumber}`}
                matchId={match.matchId}
                innings={match.innings}
                overNumber={nextOverNumber}
              />
            </section>
          )}

          {/* Leaderboard */}
          {match.status === "live" && (
            <section className="min-w-0">
              <Leaderboard matchId={match.matchId} />
            </section>
          )}

          {/* Fan Chat */}
          <section className="min-w-0">
            <ChatPanel
              matchId={match.matchId}
              incomingMessage={incomingChatMessage}
            />
          </section>
        </aside>
      </div>
    </article>
  );
}
